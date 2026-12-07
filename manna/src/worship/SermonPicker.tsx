/** 설교 선택 카드 (레퍼런스 #modal/#card 스타일). 실시간 예배가 있으면 맨 위. */
import { useEffect } from 'react'
import { useModalClose } from '../ui/useModalClose'
import { useWorship } from './worship'

const fmtDate = (d: string) => d.slice(0, 10).replace(/-/g, '.')

/** 유튜브 썸네일 주소 (320×180, 모든 영상에 있다) */
export const thumbUrl = (videoId: string) => `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/mqdefault.jpg`

/** 유튜브 목록처럼: 16:9 썸네일 + 배지(실시간·지금 재생 중) */
function Thumb({ videoId, live, playing }: { videoId: string; live?: boolean; playing?: boolean }) {
  return (
    <span className="thumb">
      <img src={thumbUrl(videoId)} alt="" loading="lazy" decoding="async" draggable={false} />
      {live && <i className="badge live">● 실시간</i>}
      {playing && <i className="badge playing">▶ 지금 보는 중</i>}
    </span>
  )
}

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

  // Esc 닫기 + 모달 플래그 (열려 있을 때만)
  useModalClose(closePicker, open)

  if (!open) return null
  return (
    <div className="modal" onPointerDown={(e) => e.target === e.currentTarget && closePicker()}>
      <div className="card">
        <h2>설교 선택</h2>
        <div className="sub">큰 화면에서 함께 볼 말씀을 골라 주세요</div>
        <div className="sermons">
          {live && (
            <button className={`sermon live${mode === 'live' ? ' on' : ''}`} onClick={goLive}>
              <Thumb videoId={live.video_id} live playing={mode === 'live'} />
              <span className="meta">
                <b>🔴 지금 실시간 예배</b>
                <span>{live.title}</span>
              </span>
            </button>
          )}
          {sermons.map((s) => {
            const on = mode === 'sermon' && videoId === s.youtube_id
            return (
              <button key={s.id} className={`sermon${on ? ' on' : ''}`} onClick={() => pick(String(s.id))}>
                <Thumb videoId={s.youtube_id} playing={on} />
                <span className="meta">
                  <b>{s.title}</b>
                  <span>{s.preacher} · {fmtDate(s.preached_on)}</span>
                </span>
              </button>
            )
          })}
          {!live && sermons.length === 0 && <div className="sub">아직 등록된 설교가 없어요</div>}
        </div>
        <div className="row">
          <button className="btn s" onClick={closePicker}>닫기</button>
        </div>
      </div>
    </div>
  )
}
