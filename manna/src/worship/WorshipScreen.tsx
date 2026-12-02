/**
 * 사랑홀 큰 왼쪽 LED 스크린(SCREEN_ANCHOR)의 예배 영상.
 * iframe은 언제나 하나: 서 있으면 3D 스크린 위(drei <Html transform>), 앉으면 화면 상단 2D 패널.
 * started=false면 iframe 없이 "▶ 눌러서 예배 참여"만 (iOS 자동재생 규칙).
 */
import { Html } from '@react-three/drei'
import { useEffect } from 'react'
import { usePlayer } from '../state/player'
import { SCREEN_ANCHOR } from '../world/rooms/sarang/layout'
import { isVideoId } from './viewers'
import { useWorship } from './worship'

/** 검증된 id만 embed URL로. 아니면 null → iframe을 만들지 않는다 */
export const embedUrl = (id: string): string | null =>
  isVideoId(id) ? `https://www.youtube-nocookie.com/embed/${id}?playsinline=1&autoplay=1` : null

/** 라이브 감지 주기: 30초마다 확인 */
const RELOAD_MS = 30_000

export function ScreenView({ videoId, started, onStart }: { videoId: string | null; started: boolean; onStart(): void }) {
  const src = videoId ? embedUrl(videoId) : null
  return (
    <div className="screenview">
      {started && src ? (
        <iframe src={src} title="예배 영상" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
      ) : started && videoId ? null /* 검증 실패한 id: 아무것도 띄우지 않는다 */ : (
        <button className="join" onClick={onStart}>▶ 눌러서 예배 참여</button>
      )}
    </div>
  )
}

/** 앉았을 때 화면 상단 고정 16:9 패널 (3D 안 iframe은 폰에서 너무 작다) */
export function WorshipPanel() {
  // 1층·2층 사랑홀 모두 (2층 발코니도 같은 예배, 사용자 요청)
  const show = usePlayer((s) => (s.room === 'sanctuary' || s.room === 'sanctuary2f') && s.pose === 'sit')
  const videoId = useWorship((s) => s.videoId)
  const started = useWorship((s) => s.started)
  const start = useWorship((s) => s.start)
  if (!show) return null
  return (
    <div className="wpanel">
      <ScreenView videoId={videoId} started={started} onStart={start} />
    </div>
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
