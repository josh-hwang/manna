/** 크리스마스트리 편지 시트: 위에 편지 쓰기(봉투 색 고르기 → 트리에 걸기), 아래에 걸린 편지들 */
import { useEffect, useState } from 'react'
import { toast } from '../ui/Toast'
import { useModalClose } from '../ui/useModalClose'
import { LETTER_COLORS, LETTER_MAX, chars, tidy, useTreeLetters } from './letters'

const when = (iso: string) =>
  new Date(iso).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' })

export default function TreePanel() {
  const open = useTreeLetters((s) => s.open)
  const hide = useTreeLetters((s) => s.hide)
  const letters = useTreeLetters((s) => s.letters)
  const busy = useTreeLetters((s) => s.busy)
  const [body, setBody] = useState('')
  const [color, setColor] = useState(0)

  useEffect(() => () => useTreeLetters.getState().hide(), [])
  useModalClose(hide, open)
  if (!open) return null

  const n = chars(body)
  const empty = chars(tidy(body)) === 0
  const submit = async () => {
    try {
      await useTreeLetters.getState().hang(body, color)
      setBody('')
      toast('트리에 편지를 걸었어요 🎄')
    } catch (e) {
      toast((e as Error).message)
    }
  }

  return (
    <div className="modal sheet" onPointerDown={(e) => e.target === e.currentTarget && hide()}>
      <div className="card qt">
        <h2>🎄 크리스마스트리 편지</h2>
        <div className="sub">편지를 써서 트리에 걸면 로비에 오는 모두가 읽을 수 있어요.</div>
        <label className="qt-label" htmlFor="tree-letter">편지 쓰기</label>
        <textarea
          id="tree-letter"
          className="qt-note"
          rows={4}
          maxLength={LETTER_MAX * 2}
          placeholder="메리 크리스마스! 축복의 한 마디를 남겨 주세요"
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
        <div className="qt-count">{n}/{LETTER_MAX}</div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', margin: '6px 0 10px' }} aria-label="봉투 색">
          <span style={{ fontSize: 13 }}>봉투 색</span>
          {LETTER_COLORS.map((c, i) => (
            <button
              key={c}
              aria-label={`봉투 색 ${i + 1}`}
              aria-pressed={color === i}
              onClick={() => setColor(i)}
              style={{
                width: 28, height: 28, borderRadius: 8, background: c, cursor: 'pointer',
                border: color === i ? '3px solid var(--ink)' : '1px solid var(--wood-light)',
              }}
            />
          ))}
        </div>
        <button className="btn p qt-done" disabled={empty || n > LETTER_MAX || busy} onClick={submit}>
          {busy ? '거는 중…' : '트리에 걸기'}
        </button>

        <h3 style={{ margin: '18px 0 8px', fontSize: 15 }}>걸린 편지 {letters.length}통</h3>
        {letters.length === 0 && <div className="sub">아직 걸린 편지가 없어요. 첫 편지를 걸어 주세요!</div>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {letters.map((l) => (
            <div
              key={l.id}
              style={{
                background: 'var(--paper)', border: '1px solid var(--wood-light)', borderLeft: `6px solid ${LETTER_COLORS[l.color] ?? LETTER_COLORS[0]}`,
                borderRadius: 10, padding: '8px 10px',
              }}
            >
              <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: 14 }}>{l.body}</div>
              <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>— {l.nickname} · {when(l.created_at)}</div>
            </div>
          ))}
        </div>
        <div className="row">
          <button className="btn s" onClick={hide}>닫기</button>
        </div>
      </div>
    </div>
  )
}
