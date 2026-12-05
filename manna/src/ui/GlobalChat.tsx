/** 전체 채팅 — 하단 고정 바. 메시지 목록은 위로 펼침 + 보이스 버튼 */
import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useProfile } from '../state/profile'
import { isPreview } from '../state/previewData'
import { useVoice } from '../voice/proximity'

interface ChatMsg {
  id: string
  nickname: string
  text: string
  time: number
}

const MAX_MSGS = 50

const bar: React.CSSProperties = {
  position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 90,
  background: 'rgba(42,31,26,.88)', backdropFilter: 'blur(10px)',
  padding: '4px 8px', paddingBottom: 'max(4px, env(safe-area-inset-bottom))',
  fontFamily: "'Noto Sans KR', sans-serif",
}
const inputRow: React.CSSProperties = {
  display: 'flex', gap: 6, alignItems: 'center',
}
const inputStyle: React.CSSProperties = {
  flex: 1, background: 'rgba(255,255,255,.12)', border: 'none',
  borderRadius: 20, padding: '8px 14px', fontSize: 14, color: '#fff',
  fontFamily: 'inherit', outline: 'none',
}
const sendBtn: React.CSSProperties = {
  background: '#c8a96e', border: 'none', borderRadius: 20,
  padding: '8px 14px', fontSize: 13, fontWeight: 700, color: '#2a1f1a',
  cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap',
}
const msgPanel: React.CSSProperties = {
  maxHeight: 180, overflowY: 'auto', marginBottom: 6,
  fontSize: 13, color: '#fff', lineHeight: 1.6,
}
const msgRow: React.CSSProperties = {
  padding: '1px 4px', wordBreak: 'break-word',
}
const nickStyle: React.CSSProperties = {
  color: '#c8a96e', fontWeight: 700, marginRight: 6,
}
const expandBtn: React.CSSProperties = {
  background: 'none', border: 'none', color: '#a09080', fontSize: 12,
  cursor: 'pointer', padding: '2px 6px', fontFamily: 'inherit',
}

const micBtn: React.CSSProperties = {
  background: 'transparent', border: 'none', fontSize: 18,
  cursor: 'pointer', padding: '4px 6px', borderRadius: 8, lineHeight: 1,
}

function VoiceMicBtn() {
  const enabled = useVoice((s) => s.enabled)
  const muted = useVoice((s) => s.muted)

  const handleClick = () => {
    if (!enabled) useVoice.getState().toggle()
    else if (muted) useVoice.getState().toggleMute()
    else useVoice.getState().toggleMute()
  }

  const longPress = () => {
    if (enabled) useVoice.getState().toggle()
  }

  return (
    <button
      type="button"
      style={{ ...micBtn, background: enabled ? (muted ? 'rgba(180,50,50,.7)' : 'rgba(42,120,42,.7)') : 'transparent' }}
      onClick={handleClick}
      onDoubleClick={longPress}
      title={enabled ? (muted ? '음소거 해제 (더블클릭: 끄기)' : '음소거 (더블클릭: 끄기)') : '보이스 켜기'}
    >
      {enabled ? (muted ? '🔇' : '🎙️') : '🎙️'}
    </button>
  )
}

export default function GlobalChat() {
  const [expanded, setExpanded] = useState(false)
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
    if (expanded) {
      setUnread(0)
      listRef.current?.scrollTo(0, listRef.current.scrollHeight)
    }
  }, [expanded, msgs.length])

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
    setExpanded(true)
  }

  return (
    <div style={bar}>
      {expanded && (
        <div ref={listRef} style={msgPanel}>
          {msgs.length === 0 ? (
            <div style={{ color: '#a09080', fontSize: 12, padding: 4 }}>첫 인사를 남겨보세요!</div>
          ) : msgs.slice(-20).map((m) => (
            <div key={m.id} style={msgRow}>
              <span style={nickStyle}>{m.nickname}</span>{m.text}
            </div>
          ))}
        </div>
      )}
      <form style={inputRow} onSubmit={(e) => { e.preventDefault(); send() }}>
        <button type="button" style={expandBtn} onClick={() => { setExpanded(!expanded); setUnread(0) }}>
          {expanded ? '▼' : `▲${unread > 0 ? ` (${unread})` : ''}`}
        </button>
        <VoiceMicBtn />
        <input
          style={inputStyle}
          value={text}
          maxLength={100}
          placeholder="메시지를 입력하세요..."
          onFocus={() => setExpanded(true)}
          onChange={(e) => setText(e.target.value)}
        />
        <button style={sendBtn} type="submit">전송</button>
      </form>
    </div>
  )
}
