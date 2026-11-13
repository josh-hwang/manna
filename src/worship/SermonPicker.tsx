/** 설교 선택 카드 (레퍼런스 #modal/#card 스타일). 실시간 예배가 있으면 맨 위. */
import { useEffect } from 'react'
import { useWorship } from './worship'

const fmtDate = (d: string) => d.slice(0, 10).replace(/-/g, '.')

/** 하단 바 / 스크린 옆 버튼 */
export function SermonButton() {
  const open = useWorship((s) => s.openPicker)
  return <button onClick={open}>설교 선택</button>
}

export default function SermonPicker() {
  const open = useWorship((s) => s.pickerOpen)
  const live = useWorship((s) => s.live)
  const sermons = useWorship((s) => s.sermons)
  const mode = useWorship((s) => s.mode)
  const videoId = useWorship((s) => s.videoId)
  const { pick, goLive, closePicker } = useWorship.getState()

  // 본당을 떠나면(언마운트) 닫힌 상태로
  useEffect(() => () => closePicker(), [closePicker])

  useEffect(() => {
    if (!open) return
    // Esc는 일어나기보다 먼저 모달을 닫는다
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Escape') return
      e.stopImmediatePropagation()
      closePicker()
    }
    addEventListener('keydown', onKey, true)
    return () => removeEventListener('keydown', onKey, true)
  }, [open, closePicker])

  if (!open) return null
  return (
    <div className="modal" onPointerDown={(e) => e.target === e.currentTarget && closePicker()}>
      <div className="card">
        <h2>설교 선택</h2>
        <div className="sub">큰 화면에서 함께 볼 말씀을 골라 주세요</div>
        <div className="sermons">
          {live && (
            <button className={`sermon live${mode === 'live' ? ' on' : ''}`} onClick={goLive}>
              <b>🔴 지금 실시간 예배</b>
              <span>{live.title}</span>
            </button>
          )}
          {sermons.map((s) => (
            <button
              key={s.id}
              className={`sermon${mode === 'sermon' && videoId === s.youtube_id ? ' on' : ''}`}
              onClick={() => pick(String(s.id))}
            >
              <b>{s.title}</b>
              <span>{s.preacher} · {fmtDate(s.preached_on)}</span>
            </button>
          ))}
          {!live && sermons.length === 0 && <div className="sub">아직 등록된 설교가 없어요</div>}
        </div>
        <div className="row">
          <button className="btn s" onClick={closePicker}>닫기</button>
        </div>
      </div>
    </div>
  )
}
