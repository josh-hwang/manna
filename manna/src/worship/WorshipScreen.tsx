/**
 * 사랑홀 큰 왼쪽 LED 스크린(SCREEN_ANCHOR)의 예배 영상.
 * iframe은 언제나 하나: 서 있으면 3D 스크린 위(drei <Html transform>), 앉으면 화면 상단 2D 패널.
 * started=false면 iframe 없이 "▶ 눌러서 예배 참여"만 (iOS 자동재생 규칙).
 * 전체화면 버튼으로 서 있어도 크게 볼 수 있다.
 */
import { Html } from '@react-three/drei'
import { useEffect, useState } from 'react'
import { usePlayer } from '../state/player'
import { SCREEN_ANCHOR } from '../world/rooms/sarang/layout'
import { isVideoId } from './viewers'
import { useWorship } from './worship'

/** 검증된 id만 embed URL로. 아니면 null → iframe을 만들지 않는다 */
export const embedUrl = (id: string): string | null =>
  isVideoId(id) ? `https://www.youtube-nocookie.com/embed/${id}?playsinline=1&autoplay=1` : null

/** 라이브 감지 주기: 30초마다 확인 */
const RELOAD_MS = 30_000

export function ScreenView({ videoId, started, onStart, onFullscreen }: {
  videoId: string | null; started: boolean; onStart(): void; onFullscreen?(): void
}) {
  const src = videoId ? embedUrl(videoId) : null
  return (
    <div className="screenview">
      {started && src ? (
        <>
          <iframe src={src} title="예배 영상" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
          {onFullscreen && (
            <button onClick={onFullscreen} style={{
              position: 'absolute', top: 6, right: 6, zIndex: 5,
              background: 'rgba(0,0,0,.6)', color: '#fff', border: 'none',
              borderRadius: 6, padding: '4px 8px', fontSize: 18, cursor: 'pointer',
            }}>⛶</button>
          )}
        </>
      ) : started && videoId ? null : (
        <button className="join" onClick={onStart}>▶ 눌러서 예배 참여</button>
      )}
    </div>
  )
}

const fullOverlay: React.CSSProperties = {
  position: 'fixed', inset: 0, zIndex: 999, background: '#000',
  display: 'flex', flexDirection: 'column',
}
const fullClose: React.CSSProperties = {
  position: 'absolute', top: 12, right: 12, zIndex: 1000,
  background: 'rgba(255,255,255,.2)', color: '#fff', border: 'none',
  borderRadius: 8, padding: '8px 14px', fontSize: 15, fontWeight: 700,
  cursor: 'pointer', backdropFilter: 'blur(4px)',
}
const fullFrame: React.CSSProperties = {
  flex: 1, width: '100%', border: 'none',
}

/** 전체화면 영상 오버레이 */
function FullscreenVideo({ videoId, onClose }: { videoId: string; onClose(): void }) {
  const src = embedUrl(videoId)
  if (!src) return null
  return (
    <div style={fullOverlay}>
      <button style={fullClose} onClick={onClose}>✕ 닫기</button>
      <iframe src={src} title="예배 영상 (전체화면)" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen style={fullFrame} />
    </div>
  )
}

/** 앉았을 때 또는 전체화면 — 화면 상단 고정 16:9 패널 */
export function WorshipPanel() {
  const inSarang = usePlayer((s) => s.room === 'sanctuary' || s.room === 'sanctuary2f')
  const seated = usePlayer((s) => s.pose === 'sit')
  const videoId = useWorship((s) => s.videoId)
  const started = useWorship((s) => s.started)
  const start = useWorship((s) => s.start)
  const [full, setFull] = useState(false)

  if (!inSarang) return null
  if (full && videoId) return <FullscreenVideo videoId={videoId} onClose={() => setFull(false)} />
  if (seated) return (
    <div className="wpanel">
      <ScreenView videoId={videoId} started={started} onStart={start} onFullscreen={() => setFull(true)} />
    </div>
  )
  // 서 있을 때 — 전체화면 버튼만 표시
  if (!started || !videoId) return null
  return (
    <button onClick={() => setFull(true)} style={{
      position: 'fixed', right: 14, bottom: 200, zIndex: 5,
      background: 'rgba(42,31,26,.85)', color: '#fff', border: 'none',
      borderRadius: 10, padding: '8px 14px', fontSize: 14, fontWeight: 700,
      cursor: 'pointer', backdropFilter: 'blur(6px)',
      fontFamily: "'Noto Sans KR', sans-serif",
    }}>📺 크게 보기</button>
  )
}

// 640 CSS px 폭을 스크린 폭(7.2m)에 맞춘다: drei transform은 1px = distanceFactor/400 m
const PX_W = 640
const PX_H = Math.round((PX_W * SCREEN_ANCHOR.height) / SCREEN_ANCHOR.width)
const DISTANCE_FACTOR = (400 * SCREEN_ANCHOR.width) / PX_W
const [SX, SY, SZ] = SCREEN_ANCHOR.position

/** <Canvas> 안 (SarangHall). 서 있을 때 스크린을 덮는 영상/참여 오버레이 + 예배 데이터 로드 */
export default function WorshipScreen() {
  const seated = usePlayer((s) => s.pose === 'sit')
  const videoId = useWorship((s) => s.videoId)
  const started = useWorship((s) => s.started)
  const start = useWorship((s) => s.start)

  useEffect(() => {
    const load = () => void useWorship.getState().load().catch(() => {})
    load()
    const id = setInterval(load, RELOAD_MS)
    return () => clearInterval(id)
  }, [])

  if (seated) return null
  return (
    <Html
      transform
      position={[SX, SY, SZ + 0.03]}
      distanceFactor={DISTANCE_FACTOR}
      zIndexRange={[1, 0]}
      style={{ width: PX_W, height: PX_H }}
    >
      <ScreenView videoId={videoId} started={started} onStart={start} />
    </Html>
  )
}
