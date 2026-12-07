/**
 * 1대1 양육 보이스 통화 — 양육 세션이 열리면 WebRTC P2P 음성 연결.
 * 근접 보이스와 별개로, 양육 테이블에 앉은 두 사람만 들을 수 있다.
 */
import { supabase } from '../lib/supabase'
import { useProfile } from '../state/profile'

const ICE_SERVERS = [{ urls: 'stun:stun.l.google.com:19302' }]

let pc: RTCPeerConnection | null = null
let localStream: MediaStream | null = null
let callChannel: ReturnType<typeof supabase.channel> | null = null
let remoteAudio: HTMLAudioElement | null = null

function myId() {
  return useProfile.getState().profile?.id ?? ''
}

/** 양육 세션 시작 시 보이스 통화 연결 */
export async function startMentoringVoice(sessionId: string, initiator: boolean) {
  try {
    localStream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      video: false,
    })
  } catch {
    console.warn('[mentoring-voice] mic denied')
    return
  }

  pc = new RTCPeerConnection({ iceServers: ICE_SERVERS })
  remoteAudio = new Audio()
  remoteAudio.autoplay = true
  ;(remoteAudio as any).playsInline = true

  localStream.getTracks().forEach((t) => pc!.addTrack(t, localStream!))

  pc.ontrack = (e) => {
    console.log('[mentoring-voice] got remote audio')
    remoteAudio!.srcObject = e.streams[0]
    remoteAudio!.play().catch(() => {
      const resume = () => { remoteAudio?.play().catch(() => {}); document.removeEventListener('touchstart', resume) }
      document.addEventListener('touchstart', resume, { once: true })
    })
  }

  // Supabase 시그널링
  const ch = supabase.channel(`mentoring-voice:${sessionId}`)
  callChannel = ch

  ch.on('broadcast', { event: 'voice' }, async ({ payload }) => {
    if (!payload || payload.from === myId() || !pc) return

    if (payload.type === 'offer') {
      await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp))
      const answer = await pc.createAnswer()
      await pc.setLocalDescription(answer)
      ch.send({ type: 'broadcast', event: 'voice', payload: { from: myId(), type: 'answer', sdp: answer } })
    }
    if (payload.type === 'answer') {
      await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp))
    }
    if (payload.type === 'ice' && payload.candidate) {
      await pc.addIceCandidate(new RTCIceCandidate(payload.candidate))
    }
  })

  pc.onicecandidate = (e) => {
    if (e.candidate) {
      ch.send({ type: 'broadcast', event: 'voice', payload: { from: myId(), type: 'ice', candidate: e.candidate } })
    }
  }

  pc.onconnectionstatechange = () => {
    console.log('[mentoring-voice] connection:', pc?.connectionState)
  }

  ch.subscribe(async (status: string) => {
    if (status === 'SUBSCRIBED' && initiator && pc) {
      const offer = await pc.createOffer()
      await pc.setLocalDescription(offer)
      ch.send({ type: 'broadcast', event: 'voice', payload: { from: myId(), type: 'offer', sdp: offer } })
    }
  })
}

/** 양육 세션 종료 시 보이스 정리 */
export function stopMentoringVoice() {
  localStream?.getTracks().forEach((t) => t.stop())
  localStream = null
  pc?.close()
  pc = null
  if (remoteAudio) { remoteAudio.srcObject = null; remoteAudio = null }
  if (callChannel) {
    void callChannel.unsubscribe()
    void supabase.removeChannel(callChannel)
    callChannel = null
  }
}
