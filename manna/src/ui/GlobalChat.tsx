/** 전체 채팅 — Supabase Realtime Broadcast 사용 */
import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useProfile } from '../state/profile'
import { isPreview } from '../state/previewData'

interface ChatMsg {
  id: string
  nickname: string
  text: string
  time: number
}

const MAX_MSGS = 50

const wrapper: React.CSSProperties = {
  position: 'fixed', left: 10, bottom: 60, zIndex: 90, width: 260,
  fontFamily: "'Noto Sans KR', sans-serif",
}
const toggle: React.CSSProperties = {
  background: 'rgba(42,31,26,.85)', color: '#fff', border: 'none',
  borderRadius: 10, padding: '6px 12px', fontSize: 13, fontWeight: 700,
  cursor: 'pointer', backdropFilter: 'blur(6px)', marginBottom: 6,
}
const chatBox: React.CSSProperties = {
  background: 'rgba(42,31,26,.88)', borderRadius: 14, padding: 10,
  backdropFilter: 'blur(10px)', maxHeight: 220, display: 'flex',
  flexDirection: 'column',
}
const msgList: React.CSSProperties = {
  flex: 1, overflowY: 'auto', maxHeight: 160, marginBottom: 8,
  fontSize: 13, color: '#fff', lineHeight: 1.5,
}
const msgRow: React.CSSProperties = {
  padding: '2px 0', wordBreak: 'break-word',
}
const nickStyle: React.CSSProperties = {
  color: '#c8a96e', fontWeight: 700, marginRight: 6,
}
const inputRow: React.CSSProperties = {
  display: 'flex', gap: 6,
}
const inputStyle: React.CSSProperties = {
  flex: 1, background: 'rgba(255,255,255,.12)', border: 'none',
  borderRadius: 8, padding: '6px 10px', fontSize: 13, color: '#fff',
  fontFamily: 'inherit', outline: 'none',
}
const sendBtn: React.CSSProperties = {
  background: '#c8a96e', border: 'none', borderRadius: 8,
  padding: '6px 12px', fontSize: 13, fontWeight: 700, color: '#2a1f1a',
  cursor: 'pointer', fontFamily: 'inherit',
}

export default function GlobalChat() {
  const [open, setOpen] = useState(false)
  const [msgs, setMsgs] = useState<ChatMsg[]>([])
  const [text, setText] = useState('')
  const [unread, setUnread] = useState(0)
  const listRef = useRef<HTMLDivElement>(null)
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null)
  const myNick = useProfile((s) => s.profile?.nickname ?? '손님')
  const myId = useProfile((s) => s.profile?.id ?? '')
  const preview = isPreview(import.meta.env)

  useEffect(() => {
    if (preview) return

    const ch = supabase.channel('global-chat')
    channelRef.current = ch

    ch.on('broadcast', { event: 'chat' }, ({ payload }: { payload: ChatMsg }) => {
      if (!payload?.text) return
      setMsgs((prev) => [...prev.slice(-(MAX_MSGS - 1)), payload])
      setUnread((n) => n + 1)
    })

    ch.subscribe()

    return () => {
      void ch.unsubscribe()
      void supabase.removeChannel(ch)
      channelRef.current = null
    }
  }, [preview])

  useEffect(() => {
    if (open) {
      setUnread(0)
      listRef.current?.scrollTo(0, listRef.current.scrollHeight)
    }
  }, [open, msgs.length])

  function send() {
    if (!text.trim() || !channelRef.current) return
    const msg: ChatMsg = {
      id: `${myId}-${Date.now()}`,
      nickname: myNick,
      text: text.trim(),
      time: Date.now(),
    }
    void channelRef.current.send({ type: 'broadcast', event: 'chat', payload: msg })
    setMsgs((prev) => [...prev.slice(-(MAX_MSGS - 1)), msg])
    setText('')
  }

  return (
    <div style={wrapper}>
      <button style={toggle} onClick={() => { setOpen(!open); setUnread(0) }}>
        💬 채팅{unread > 0 && !open ? ` (${unread})` : ''}
      </button>
      {open && (
        <div style={chatBox}>
          <div ref={listRef} style={msgList}>
            {msgs.length === 0 && (
              <div style={{ color: '#a09080', fontSize: 12, padding: 8 }}>
                메시지가 없어요. 첫 인사를 남겨보세요!
              </div>
            )}
            {msgs.map((m) => (
              <div key={m.id} style={msgRow}>
                <span style={nickStyle}>{m.nickname}</span>
                <span>{m.text}</span>
              </div>
            ))}
          </div>
          <form style={inputRow} onSubmit={(e) => { e.preventDefault(); send() }}>
            <input
              style={inputStyle}
              value={text}
              maxLength={100}
              placeholder="메시지 입력..."
              onChange={(e) => setText(e.target.value)}
            />
            <button style={sendBtn} type="submit">전송</button>
          </form>
        </div>
      )}
    </div>
  )
}
