/**
 * 사랑홀 큰 왼쪽 LED 스크린(SCREEN_ANCHOR)의 예배 영상.
 * 소리 나는 iframe은 언제나 하나: 서 있으면 큰 왼쪽 3D 스크린, 앉으면 화면 상단 2D 패널, 전체화면이면 그 화면.
 * 참여하면 사랑홀 모든 스크린(SCREENS)이 같은 영상을 음소거로 함께 재생한다 (소정 작업 feat/sojeong/worship/screenSync).
 * started=false면 iframe 없이 "▶ 눌러서 예배 참여"만 (iOS 자동재생 규칙).
 * 전체화면 버튼으로 서 있어도 크게 볼 수 있다.
 */
import { Html } from '@react-three/drei'
import { useEffect, useRef } from 'react'
import { usePlayer } from '../state/player'
import { SCREENS } from '../world/rooms/sarang/layout'
import { registerFrame, resetEpoch, setLive, syncedEmbedUrl, useWorshipView } from '../world/rooms/feat/sojeong/worship/screenSync'
import WorshipMirrors from '../world/rooms/feat/sojeong/worship/WorshipMirrors'
import { HANGING_TVS, SLAB_Y } from '../world/rooms/sarang/balcony'
import { isVideoId } from './viewers'
import { useWorship } from './worship'

/** 검증된 id만 embed URL로. 아니면 null → iframe을 만들지 않는다 */
export const embedUrl = (id: string): string | null =>
  isVideoId(id) ? `https://www.youtube-nocookie.com/embed/${id}?playsinline=1&autoplay=1` : null

/** 라이브 감지 주기: 30초마다 확인 */
const RELOAD_MS = 30_000

/** 등록해서 다른 화면과 시간을 맞추는 예배 영상 iframe */
function SyncedFrame({ src, syncId, master, title, style }: { src: string; syncId: string; master: boolean; title: string; style?: React.CSSProperties }) {
  const ref = useRef<HTMLIFrameElement>(null)
  useEffect(() => (ref.current ? registerFrame(syncId, ref.current, master) : undefined), [syncId, master, src])
  return <iframe ref={ref} src={syncedEmbedUrl(src, !master)} title={title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen style={style} />
}

export function ScreenView({ videoId, started, onStart, onFullscreen, syncId = 'panel', master = true, joinable = true }: {
  videoId: string | null; started: boolean; onStart(): void; onFullscreen?(): void
  /** 다른 화면과 맞출 때 이름 · 소리 나는 화면인가 · 시작 전 '참여' 버튼을 보이나 */
  syncId?: string; master?: boolean; joinable?: boolean
}) {
  const src = videoId ? embedUrl(videoId) : null
  return (
    <div className="screenview" style={joinable ? undefined : { pointerEvents: 'none' }}>
      {started && src ? (
        <>
          <SyncedFrame src={src} syncId={syncId} master={master} title="예배 영상" />
          {onFullscreen && (
            <button onClick={onFullscreen} style={{
              position: 'absolute', top: 6, right: 6, zIndex: 5,
              background: 'rgba(0,0,0,.6)', color: '#fff', border: 'none',
              borderRadius: 6, padding: '4px 8px', fontSize: 18, cursor: 'pointer',
            }}>⛶</button>
          )}
        </>
      ) : started && videoId ? null : joinable ? (
        <button className="join" onClick={onStart}>▶ 눌러서 예배 참여</button>
      ) : null}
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
      <SyncedFrame src={src} syncId="full" master title="예배 영상 (전체화면)" style={fullFrame} />
    </div>
  )
}

/** 앉았을 때 또는 전체화면 — 화면 상단 고정 16:9 패널 */
/** 예배 영상이 나오는 방: 사랑홀(1·2층) + 같은 영상을 트는 기쁨홀·화평홀·드림홀 (HallWorship) */
export const WORSHIP_ROOMS = ['sanctuary', 'sanctuary2f', 'joy', 'hwapyeong', 'dream'] as const

export function WorshipPanel() {
  const inSarang = usePlayer((s) => (WORSHIP_ROOMS as readonly string[]).includes(s.room))
  const seated = usePlayer((s) => s.pose === 'sit')
  const videoId = useWorship((s) => s.videoId)
  const started = useWorship((s) => s.started)
  const start = useWorship((s) => s.start)
  const full = useWorshipView((s) => s.full)
  const setFull = useWorshipView((s) => s.setFull)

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

// 스크린마다 CSS px 폭을 그 스크린 폭(m)에 맞춘다: drei transform은 1px = distanceFactor/400 m
/** 이 z 보다 강단 쪽이면 예배 화면을 숨긴다 (장의자 앞 두세 줄부터) */
export const NEAR_STAGE_Z = 4.5
const pxW = (w: number) => Math.max(320, Math.round(640 * Math.min(1, w / 7.2)))

/** <Canvas> 안 (SarangHall). 참여 전엔 큰 왼쪽 스크린에 '참여' 버튼, 참여하면 모든 스크린에 같은 영상 (소리는 하나) + 예배 데이터 로드 */
export default function WorshipScreen() {
  const seated = usePlayer((s) => s.pose === 'sit')
  const full = useWorshipView((s) => s.full)
  // 예배 화면(웹 화면)은 3D 위에 겹쳐 그려져 앞에 선 성가대·목사님을 가린다 → 강단 가까이(또는 강단 위)에 오면 숨긴다.
  // 숨겨도 영상·소리는 계속 (visibility), 그 자리엔 원래 3D 스크린이 보인다 (사용자 요청)
  const nearStage = usePlayer((s) => s.room === 'sanctuary' && s.pos[1] < NEAR_STAGE_Z)
  const videoId = useWorship((s) => s.videoId)
  const started = useWorship((s) => s.started)
  const mode = useWorship((s) => s.mode)
  const start = useWorship((s) => s.start)

  useEffect(() => {
    const load = () => void useWorship.getState().load().catch(() => {})
    load()
    const id = setInterval(load, RELOAD_MS)
    return () => clearInterval(id)
  }, [])
  // 참여한 순간(또는 영상이 바뀐 순간)을 0초로 — 다시보기 화면들이 이 기준으로 맞춘다
  useEffect(() => {
    setLive(mode === 'live')
    if (started) resetEpoch()
  }, [started, videoId, mode])

  return (
    <>
      {/* 2층 발코니 천장에 매단 TV 둘 (발코니 쪽을 본다) */}
      <WorshipMirrors name="hang" screens={HANGING_TVS.map(([x, z]) => ({ x, y: SLAB_Y + 7.2, z: z + 0.08, w: 2.36, h: 1.32, ry: 0 }))} />
      {SCREENS.map(([w, h, x, y, z], i) => {
        const main = i === 0
        // 시작 전에는 큰 왼쪽 스크린에만 '참여' 버튼 (나머지는 원래 가사 화면)
        if (!main && !(started && videoId)) return null
        // 소리는 서 있을 때 큰 왼쪽 스크린 하나만 (앉으면 상단 패널, 전체화면이면 그 화면이 소리)
        const master = main && !seated && !full
        const W = pxW(w), H = Math.round((W * h) / w)
        return (
          <Html key={i} transform position={[x, y, z + 0.03]} distanceFactor={(400 * w) / W} zIndexRange={[1, 0]} style={{ width: W, height: H, visibility: nearStage ? 'hidden' : 'visible' }}>
            <ScreenView videoId={videoId} started={started} onStart={start} syncId={`screen-${i}`} master={master} joinable={main && !seated} />
          </Html>
        )
      })}
    </>
  )
}
