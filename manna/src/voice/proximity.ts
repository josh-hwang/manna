/**
 * 근접 보이스챗 — WebRTC P2P + Supabase Realtime 시그널링.
 * 가까이 가면 소리가 커지고, 멀어지면 작아진다 (로블록스 스타일).
 * 별도 서버 불필요 — Supabase Broadcast로 offer/answer/ICE를 교환한다.
 */
import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import { useProfile } from '../state/profile'
import { usePlayer } from '../state/player'
import { usePeers } from '../net/presence'
import { isPreview } from '../state/previewData'

const ICE_SERVERS = [{ urls: 'stun:stun.l.google.com:19302' }]
const MAX_VOICE_DISTANCE = 3 // 미터 (두 걸음 거리)
const CHANNEL_NAME = 'voice-signal'

interface PeerVoice {
  pc: RTCPeerConnection
  audio: HTMLAudioElement
}

interface VoiceState {
  enabled: boolean
  muted: boolean
  speaking: boolean
  /** 마이크 입력 레벨 0~100 */
  level: number
  _error: 'denied' | 'no-mic' | 'no-support' | 'unknown' | null
  peers: Map<string, PeerVoice>
  audioCtx: AudioContext | null
  localStream: MediaStream | null
  toggle(): Promise<void>
  toggleMute(): void
  updateVolume(peerId: string, distance: number): void
  cleanup(): void
}

export const useVoice = create<VoiceState>((set, get) => ({
  enabled: false,
  muted: false,
  speaking: false,
  level: 0,
  _error: null,
  peers: new Map(),
  audioCtx: null,
  localStream: null,

  async toggle() {
    const s = get()
    if (s.enabled) {
      get().cleanup()
      set({ enabled: false })
      return
    }

    // 마이크 지원 확인
    if (!navigator.mediaDevices?.getUserMedia) {
      set({ _error: 'no-support' })
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      })
      const audioCtx = new AudioContext()
      if (audioCtx.state === 'suspended') await audioCtx.resume()
      set({ enabled: true, localStream: stream, audioCtx, _error: null })
      // 마이크 입력 레벨 감지 (말하는 중 표시)
      startSpeakingDetection(stream, audioCtx)
      startProximityLoop()
      if (!isPreview(import.meta.env)) startSignaling(stream, audioCtx)
    } catch (e: any) {
      const name = e?.name ?? ''
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        set({ _error: 'denied' })
      } else if (name === 'NotFoundError') {
        set({ _error: 'no-mic' })
      } else {
        set({ _error: 'unknown' })
      }
      console.warn('[voice] mic error:', name, e)
    }
  },

  toggleMute() {
    const s = get()
    if (!s.localStream) return
    const muted = !s.muted
    s.localStream.getAudioTracks().forEach((t) => { t.enabled = !muted })
    set({ muted })
  },

  updateVolume(peerId: string, distance: number) {
    const peer = get().peers.get(peerId)
    if (!peer) return
    let vol = 1.0
    if (distance > 0.5) {
      vol = Math.max(0, 1 - distance / MAX_VOICE_DISTANCE)
      vol = vol * vol
    }
    peer.audio.volume = vol
  },

  cleanup() {
    const s = get()
    s.localStream?.getTracks().forEach((t) => t.stop())
    s.peers.forEach((p) => { p.pc.close(); p.audio.srcObject = null })
    s.audioCtx?.close()
    cleanupSignaling()
    stopProximityLoop()
    stopSpeakingDetection()
    set({ localStream: null, audioCtx: null, peers: new Map(), muted: false, speaking: false, level: 0 })
  },
}))

// ===== 근접 볼륨 업데이트 루프 =====
let proximityInterval: ReturnType<typeof setInterval> | null = null

function startProximityLoop() {
  proximityInterval = setInterval(() => {
    const state = useVoice.getState()
    if (!state.enabled || state.peers.size === 0) return

    const myPos = usePlayer.getState().pos
    if (!myPos) return

    const peers = usePeers.getState().peers

    state.peers.forEach((_pv, peerId) => {
      const peerData = Object.values(peers).find((p: any) => p.id === peerId) as { pos: [number, number] } | undefined
      if (!peerData) return
      const dx = myPos[0] - peerData.pos[0]
      const dz = myPos[1] - peerData.pos[1]
      const distance = Math.sqrt(dx * dx + dz * dz)
      state.updateVolume(peerId, distance)
    })
  }, 200)
}

function stopProximityLoop() {
  if (proximityInterval) { clearInterval(proximityInterval); proximityInterval = null }
}

// ===== 마이크 입력 레벨 감지 =====
let speakingInterval: ReturnType<typeof setInterval> | null = null

function startSpeakingDetection(stream: MediaStream, audioCtx: AudioContext) {
  const analyser = audioCtx.createAnalyser()
  analyser.fftSize = 256
  const source = audioCtx.createMediaStreamSource(stream)
  source.connect(analyser)
  const data = new Uint8Array(analyser.frequencyBinCount)

  speakingInterval = setInterval(() => {
    if (!useVoice.getState().enabled) { stopSpeakingDetection(); return }
    analyser.getByteFrequencyData(data)
    let sum = 0
    for (let i = 0; i < data.length; i++) sum += data[i]
    const avg = sum / data.length
    const level = Math.min(100, Math.round(avg * 100 / 80))
    const speaking = avg > 15 && !useVoice.getState().muted
    useVoice.setState({ speaking, level })
  }, 100)
}

function stopSpeakingDetection() {
  if (speakingInterval) { clearInterval(speakingInterval); speakingInterval = null }
  useVoice.setState({ speaking: false })
}

// ===== Supabase Realtime 시그널링 =====
let signalChannel: ReturnType<typeof supabase.channel> | null = null

function myId() {
  return useProfile.getState().profile?.id ?? ''
}

function startSignaling(stream: MediaStream, audioCtx: AudioContext) {
  const ch = supabase.channel(CHANNEL_NAME)
  signalChannel = ch

  ch.on('broadcast', { event: 'voice-signal' }, ({ payload }) => {
    if (!payload) return
    // __all__은 모두에게, 아니면 나에게 온 것만
    if (payload.to !== '__all__' && payload.to !== myId()) return
    if (payload.from === myId()) return
    handleSignal(payload, stream, audioCtx)
  })

  ch.subscribe((status: string) => {
    if (status === 'SUBSCRIBED') {
      // 접속 중인 다른 사람들에게 보이스 준비됐다고 알림
      ch.send({
        type: 'broadcast',
        event: 'voice-signal',
        payload: { from: myId(), type: 'voice-ready', to: '__all__' },
      })
    }
  })
}

function cleanupSignaling() {
  if (signalChannel) {
    void signalChannel.unsubscribe()
    void supabase.removeChannel(signalChannel)
    signalChannel = null
  }
}

function sendSignal(to: string, data: any) {
  signalChannel?.send({
    type: 'broadcast',
    event: 'voice-signal',
    payload: { ...data, from: myId(), to },
  })
}

async function handleSignal(
  payload: any,
  localStream: MediaStream,
  audioCtx: AudioContext,
) {
  const { from, type } = payload
  if (from === myId()) return

  const state = useVoice.getState()

  if (type === 'voice-ready') {
    console.log('[voice] peer ready:', from)
    if (!state.peers.has(from)) {
      await createPeer(from, true, localStream, audioCtx)
    }
    return
  }

  if (type === 'offer') {
    console.log('[voice] got offer from:', from)
    if (!state.peers.has(from)) {
      await createPeer(from, false, localStream, audioCtx)
    }
    const peer = useVoice.getState().peers.get(from)
    if (!peer) return
    await peer.pc.setRemoteDescription(new RTCSessionDescription(payload.sdp))
    const answer = await peer.pc.createAnswer()
    await peer.pc.setLocalDescription(answer)
    sendSignal(from, { type: 'answer', sdp: answer })
    return
  }

  if (type === 'answer') {
    const peer = state.peers.get(from)
    if (peer) await peer.pc.setRemoteDescription(new RTCSessionDescription(payload.sdp))
    return
  }

  if (type === 'ice') {
    const peer = state.peers.get(from)
    if (peer && payload.candidate) {
      await peer.pc.addIceCandidate(new RTCIceCandidate(payload.candidate))
    }
  }
}

async function createPeer(
  peerId: string,
  initiator: boolean,
  localStream: MediaStream,
  _audioCtx: AudioContext,
) {
  const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS })
  const audio = new Audio()
  audio.autoplay = true
  ;(audio as any).playsInline = true

  localStream.getTracks().forEach((t) => pc.addTrack(t, localStream))

  pc.ontrack = (e) => {
    console.log('[voice] received audio track from peer:', peerId)
    audio.srcObject = e.streams[0]
    audio.play().then(() => {
      console.log('[voice] audio playing for peer:', peerId)
    }).catch((err) => {
      console.warn('[voice] audio play blocked, retrying on next gesture:', err)
      // 모바일 자동재생 차단 시 → 화면 터치하면 재생
      const resume = () => {
        audio.play().catch(() => {})
        document.removeEventListener('touchstart', resume)
        document.removeEventListener('click', resume)
      }
      document.addEventListener('touchstart', resume, { once: true })
      document.addEventListener('click', resume, { once: true })
    })
  }

  pc.onicecandidate = (e) => {
    if (e.candidate) {
      sendSignal(peerId, { type: 'ice', candidate: e.candidate })
    }
  }

  pc.onconnectionstatechange = () => {
    console.log('[voice] peer', peerId, 'connection:', pc.connectionState)
    if (pc.connectionState === 'connected') {
      console.log('[voice] CONNECTED to peer:', peerId)
    }
    if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
      useVoice.getState().peers.delete(peerId)
      useVoice.setState({ peers: new Map(useVoice.getState().peers) })
    }
  }

  const peers = new Map(useVoice.getState().peers)
  peers.set(peerId, { pc, audio })
  useVoice.setState({ peers })

  if (initiator) {
    const offer = await pc.createOffer()
    await pc.setLocalDescription(offer)
    sendSignal(peerId, { type: 'offer', sdp: offer })
  }
}
