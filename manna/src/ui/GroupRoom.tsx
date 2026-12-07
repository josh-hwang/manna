/** 순모임 방 — 코드로 만나는 비공개 보이스 채팅 방 + 순간이동 */
import { useState } from 'react'
import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import { useProfile } from '../state/profile'
import { usePlayer } from '../state/player'
import { useModalClose } from './useModalClose'
import { toast } from './Toast'
import { startMentoringVoice, stopMentoringVoice } from '../mentoring/voiceCall'
import type { RoomId } from '../config/church'

let voiceOn = false

interface Member { id: string; nickname: string }

interface GroupRoomState {
  open: boolean
  inRoom: boolean
  code: string | null
  members: Member[]
  prevRoom: RoomId | null
  show(): void
  hide(): void
  create(): void
  join(code: string): void
  leave(): void
}

function genCode() {
  return String(Math.floor(1000 + Math.random() * 9000))
}

let roomChannel: ReturnType<typeof supabase.channel> | null = null

/** 순모임 전용 방 — 화평홀을 순모임 공간으로 사용 */
const GROUP_ROOM: RoomId = 'hwapyeong'

export const useGroupRoom = create<GroupRoomState>((set, _get) => ({
  open: false,
  inRoom: false,
  code: null,
  members: [],
  prevRoom: null,
  show() { set({ open: true }) },
  hide() { set({ open: false }) },

  create() {
    const code = genCode()
    const me = useProfile.getState().profile
    const prevRoom = usePlayer.getState().room
    // 순모임 방으로 순간이동
    usePlayer.getState().startAt(GROUP_ROOM)
    set({ inRoom: true, code, members: [{ id: me?.id ?? '', nickname: me?.nickname ?? '나' }], prevRoom, open: false })
    joinChannel(code, true)
    toast(`순모임 코드: ${code}`)
  },

  join(code: string) {
    const c = code.trim().toUpperCase()
    if (c.length < 4) return toast('코드를 입력해 주세요')
    const me = useProfile.getState().profile
    const prevRoom = usePlayer.getState().room
    // 순모임 방으로 순간이동
    usePlayer.getState().startAt(GROUP_ROOM)
    set({ inRoom: true, code: c, members: [{ id: me?.id ?? '', nickname: me?.nickname ?? '나' }], open: false, prevRoom })
    joinChannel(c, false)
    toast(`순모임 "${c}" 입장`)
  },

  leave() {
    if (roomChannel) {
      roomChannel.send({ type: 'broadcast', event: 'leave', payload: { id: useProfile.getState().profile?.id } })
      void supabase.removeChannel(roomChannel)
      roomChannel = null
    }
    stopMentoringVoice()
    // 원래 방으로 돌아가기
    const prev = useGroupRoom.getState().prevRoom
    if (prev) usePlayer.getState().startAt(prev)
    set({ inRoom: false, code: null, members: [], prevRoom: null })
    toast('순모임에서 나왔어요')
  },
}))

function joinChannel(code: string, _initiator: boolean) {
  if (roomChannel) { void supabase.removeChannel(roomChannel); roomChannel = null }

  const ch = supabase.channel(`group-room:${code}`, { config: { presence: { key: useProfile.getState().profile?.id ?? 'anon' } } })
  roomChannel = ch

  ch.on('presence', { event: 'sync' }, () => {
    const state = ch.presenceState<{ nickname: string }>()
    const members: Member[] = []
    for (const [key, entries] of Object.entries(state)) {
      for (const e of entries) {
        if (e.nickname) members.push({ id: key, nickname: e.nickname })
      }
    }
    useGroupRoom.setState({ members })
  })

  ch.on('broadcast', { event: 'leave' }, ({ payload }) => {
    if (payload?.id) {
      useGroupRoom.setState({ members: useGroupRoom.getState().members.filter((m) => m.id !== payload.id) })
    }
  })

  ch.subscribe((status: string) => {
    if (status === 'SUBSCRIBED') {
      ch.track({ nickname: useProfile.getState().profile?.nickname ?? '손님' })
    }
  })
}

export default function GroupRoom() {
  const { open, inRoom, code, members } = useGroupRoom()
  const hide = useGroupRoom((s) => s.hide)
  const [inputCode, setInputCode] = useState('')
  useModalClose(hide, open && !inRoom)

  const [mic, setMic] = useState(false)

  const toggleVoice = async () => {
    if (!voiceOn && code) {
      await startMentoringVoice(`group:${code}`, true)
      voiceOn = true
      setMic(true)
      toast('🎙️ 보이스 ON')
    } else {
      stopMentoringVoice()
      voiceOn = false
      setMic(false)
      toast('🎙️ 보이스 OFF')
    }
  }

  if (inRoom) {
    return (
      <div style={{
        position: 'fixed', top: 50, left: '50%', transform: 'translateX(-50%)',
        zIndex: 95, background: 'rgba(42,31,26,.92)', borderRadius: 14,
        padding: '10px 16px', color: '#fff', fontSize: 13, backdropFilter: 'blur(10px)',
        fontFamily: "'Noto Sans KR', sans-serif", textAlign: 'center',
        boxShadow: '0 6px 20px rgba(0,0,0,.3)',
      }}>
        <div style={{ fontWeight: 700, marginBottom: 4 }}>순모임 <span style={{ color: '#c8a96e', letterSpacing: 2 }}>{code}</span></div>
        <div style={{ fontSize: 12, color: '#a09080', marginBottom: 6 }}>
          {members.map((m) => m.nickname).join(' · ')} ({members.length}명)
        </div>
        <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
          <button onClick={toggleVoice} style={{
            background: mic ? 'rgba(42,140,42,.8)' : 'rgba(255,255,255,.15)', border: 'none', borderRadius: 8,
            padding: '5px 14px', color: '#fff', fontSize: 12, fontWeight: 700,
            cursor: 'pointer', fontFamily: 'inherit',
          }}>{mic ? '🎙️ 보이스 ON' : '🎙️ 보이스 켜기'}</button>
          <button onClick={() => { if (voiceOn) { stopMentoringVoice(); voiceOn = false }; useGroupRoom.getState().leave() }} style={{
            background: 'rgba(224,96,96,.8)', border: 'none', borderRadius: 8,
            padding: '5px 14px', color: '#fff', fontSize: 12, fontWeight: 700,
            cursor: 'pointer', fontFamily: 'inherit',
          }}>나가기</button>
        </div>
      </div>
    )
  }

  if (!open) return null

  return (
    <div className="modal" onPointerDown={(e) => e.target === e.currentTarget && hide()}>
      <div className="card">
        <h2>🤝 순모임</h2>
        <div className="sub">코드를 만들거나 입력해서 보이스 채팅 방에 들어가세요</div>

        <button className="btn p" style={{ width: '100%', marginBottom: 16 }} onClick={() => useGroupRoom.getState().create()}>
          새 순모임 열기 (코드 생성)
        </button>

        <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 6 }}>또는 코드로 참여</div>
        <form onSubmit={(e) => { e.preventDefault(); useGroupRoom.getState().join(inputCode) }} style={{ display: 'flex', gap: 6, flexWrap: 'nowrap' }}>
          <input
            style={{ flex: 1, minWidth: 0, border: '1px solid var(--wood-light)', borderRadius: 10, padding: '10px 14px', fontSize: 16, fontFamily: 'inherit', letterSpacing: 4, textAlign: 'center', boxSizing: 'border-box' }}
            value={inputCode}
            maxLength={4}
            placeholder="코드 입력"
            inputMode="numeric"
            onChange={(e) => setInputCode(e.target.value)}
          />
          <button className="btn p" type="submit" style={{ flexShrink: 0, padding: '10px 18px' }}>참여</button>
        </form>

        <div className="row" style={{ marginTop: 14 }}>
          <button className="btn s" onClick={hide}>닫기</button>
        </div>
      </div>
    </div>
  )
}
