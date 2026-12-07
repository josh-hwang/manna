/** Information 데스크 안내 대화창 (소정 작업). 질문하면 deskAnswer 가 길을 알려 주고, 버튼으로 길잡이 안내·바로 이동. */
import { useEffect, useRef, useState } from 'react'
import { create } from 'zustand'
import { usePlayer } from '../../../../../state/player'
import { toast } from '../../../../../ui/Toast'
import { useModalClose } from '../../../../../ui/useModalClose'
import { useGuide } from '../../../../guide'
import { answer, type DeskAnswer } from './deskAnswer'

type Msg = { me: boolean; text: string; go?: DeskAnswer['go'] }
export const useDeskChat = create<{ open: boolean; show(): void; close(): void }>((set) => ({
  open: false,
  show: () => set({ open: true }),
  close: () => set({ open: false }),
}))

const QUICK = ['사랑홀이 어디에요?', '온유홀은 어디에요?', '커피 마시고 싶어요', '식당은 어디에요?', '주차장 가는 길']
const HELLO: Msg = { me: false, text: '안녕하세요, 환영합니다~ 무엇이든 물어보세요! 찾는 곳을 말씀해 주시면 길을 알려 드릴게요.' }

export default function DeskChat() {
  const open = useDeskChat((s) => s.open)
  const close = useDeskChat((s) => s.close)
  const [msgs, setMsgs] = useState<Msg[]>([HELLO])
  const [text, setText] = useState('')
  const list = useRef<HTMLDivElement>(null)
  useModalClose(close, open)
  // 대화 목록만 맨 아래로 (scrollIntoView 는 화면 전체를 밀어 3D 화면이 가려진다)
  useEffect(() => {
    const el = list.current
    if (el) el.scrollTop = el.scrollHeight
  }, [msgs, open])
  if (!open) return null

  const ask = (q: string) => {
    const s = q.trim()
    if (!s) return
    const { room, pos } = usePlayer.getState()
    const a = answer(s, room, pos)
    setMsgs((m) => [...m, { me: true, text: s }, { me: false, text: a.text, go: a.go }])
    setText('')
  }
  const guide = (go: NonNullable<Msg['go']>, instant: boolean) => {
    close()
    if (instant) {
      useGuide.getState().stopGuide()
      usePlayer.getState().changeRoom(go.room)
      toast(`${go.label}(으)로 바로 이동했어요`)
    } else {
      useGuide.getState().startGuide(go.room, go.label, true)
      toast(`🧭 ${go.label} 길 안내를 시작합니다`)
    }
  }
  const chip = (bg: string, fg: string) => ({
    border: 0, borderRadius: 999, padding: '6px 11px', fontSize: 12, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer', background: bg, color: fg,
  })

  return (
    <div className="modal sheet" role="dialog" aria-modal="true" aria-label="안내데스크에 물어보기" onClick={close}>
      <div className="card" onClick={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}>
        <h2>💁 안내데스크</h2>
        <div className="sub">교회 안 장소를 물어보면 길을 알려 드려요.</div>
        <div ref={list} style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: '42vh', overflowY: 'auto', marginBottom: 10 }}>
          {msgs.map((m, i) => (
            <div key={i} style={{ alignSelf: m.me ? 'flex-end' : 'flex-start', maxWidth: '86%' }}>
              <div style={{
                background: m.me ? 'var(--ink)' : 'var(--cream)', color: m.me ? '#fff' : 'var(--ink)',
                borderRadius: 14, padding: '8px 11px', fontSize: 14, lineHeight: 1.45,
              }}>{m.text}</div>
              {m.go && (
                <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                  <button style={chip('var(--ink)', '#fff')} onClick={() => guide(m.go!, false)}>🧭 길 안내 시작</button>
                  <button style={chip('var(--wood)', '#fff')} onClick={() => guide(m.go!, true)}>🚀 바로 이동</button>
                </div>
              )}
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
          {QUICK.map((q) => <button key={q} style={chip('var(--sand)', 'var(--ink)')} onClick={() => ask(q)}>{q}</button>)}
        </div>
        <form style={{ display: 'flex', gap: 8 }} onSubmit={(e) => { e.preventDefault(); ask(text) }}>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="예: 사랑홀이 어디에요?"
            aria-label="질문"
            style={{ flex: 1, minWidth: 0, border: '1px solid var(--sand)', borderRadius: 12, padding: '10px 12px', fontSize: 15, fontFamily: 'inherit', boxSizing: 'border-box' }}
          />
          <button type="submit" style={{ ...chip('var(--ink)', '#fff'), flexShrink: 0, whiteSpace: 'nowrap', padding: '8px 16px' }}>보내기</button>
        </form>
      </div>
    </div>
  )
}
