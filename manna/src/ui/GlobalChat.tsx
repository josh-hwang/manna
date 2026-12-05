/** 전체 채팅 — 하단 고정 바. 메시지 목록은 위로 펼침 + 보이스 버튼 */
import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useProfile } from '../state/profile'
import { isPreview } from '../state/previewData'
import { toast } from './Toast'


interface ChatMsg {
  id: string
  nickname: string
  text: string
  time: number
}

const MAX_MSGS = 50

const bar: React.CSSProperties = {
  position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 90,
  background: 'rgba(42,31,26,.92)', backdropFilter: 'blur(10px)',
  padding: '6px 8px', paddingBottom: 'max(6px, env(safe-area-inset-bottom))',
  fontFamily: "'Noto Sans KR', sans-serif",
}
const inputRow: React.CSSProperties = {
  display: 'flex', gap: 4, alignItems: 'center', height: 36,
}
const inputStyle: React.CSSProperties = {
  flex: 1, minWidth: 0, background: 'rgba(255,255,255,.12)', border: 'none',
  borderRadius: 18, padding: '7px 12px', fontSize: 14, color: '#fff',
  fontFamily: 'inherit', outline: 'none', height: 34, boxSizing: 'border-box',
}
const sendBtn: React.CSSProperties = {
  background: '#c8a96e', border: 'none', borderRadius: 18,
  padding: '7px 12px', fontSize: 13, fontWeight: 700, color: '#2a1f1a',
  cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap',
  height: 34, boxSizing: 'border-box',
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
  background: 'none', border: 'none', color: '#a09080', fontSize: 14,
  cursor: 'pointer', padding: '4px 6px', fontFamily: 'inherit', lineHeight: 1,
}

function VoiceBtn() {
  const [on, setOn] = useState(false)
  const [muted, setMuted] = useState(false)
  const [speaking, setSpeaking] = useState(false)

  const [level, setLevel] = useState(0)

  useEffect(() => {
    if (!on) return
    const interval = setInterval(async () => {
      const { useVoice } = await import('../voice/proximity')
      setSpeaking(useVoice.getState().speaking)
      setLevel(useVoice.getState().level)
    }, 100)
    return () => clearInterval(interval)
  }, [on])

  const click = async () => {
    const { useVoice } = await import('../voice/proximity')
    if (!on) {
      await useVoice.getState().toggle()
      if (useVoice.getState().enabled) { setOn(true); toast('🎙️ 보이스 ON') }
      else {
        const isIOS = /iPhone|iPad/.test(navigator.userAgent)
        toast(isIOS ? '설정 → Chrome → 마이크 켜기 후 새로고침' : '마이크를 허용해 주세요')
      }
    } else {
      useVoice.getState().toggleMute()
      setMuted(useVoice.getState().muted)
      toast(useVoice.getState().muted ? '🔇 음소거' : '🎙️ 말하는 중')
    }
  }
  const off = async () => {
    if (!on) return
    const { useVoice } = await import('../voice/proximity')
    useVoice.getState().toggle()
    setOn(false)
    setSpeaking(false)
    toast('🎙️ 보이스 OFF')
  }

  const bg = on
    ? speaking ? 'rgba(42,180,42,.9)' : muted ? 'rgba(180,50,50,.8)' : 'rgba(42,140,42,.8)'
    : 'rgba(255,255,255,.15)'

  return (
    <button type="button" onClick={click} onDoubleClick={off} style={{
      background: bg, border: speaking ? '2px solid #5cd85c' : 'none',
      fontSize: 16, cursor: 'pointer', padding: '4px 8px',
      borderRadius: 8, lineHeight: 1, transition: 'all .15s',
      boxShadow: speaking ? '0 0 8px rgba(92,216,92,.6)' : 'none',
      display: 'flex', alignItems: 'center', gap: 4,
    }} title={on ? '클릭: 음소거 / 더블클릭: 끄기' : '보이스 켜기'}>
      {on ? (muted ? '🔇' : speaking ? '🗣️' : '🎙️') : '🎙️'}
      {on && !muted && (
        <span style={{ display: 'flex', alignItems: 'flex-end', gap: 1, height: 14 }}>
          {[20, 40, 60, 80].map((t, i) => (
            <span key={i} style={{
              width: 3, borderRadius: 1,
              height: level > t ? Math.min(14, 4 + (level - t) * 0.12) : 3,
              background: level > t ? '#5cd85c' : 'rgba(255,255,255,.3)',
              transition: 'height .1s, background .1s',
            }} />
          ))}
        </span>
      )}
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
        <VoiceBtn />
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
