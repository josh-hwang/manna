/**
 * 기쁨홀·화평홀·드림홀 스크린에 사랑홀과 같은 예배 영상 (사용자 요청).
 * 영상·참여 상태는 사랑홀과 같은 useWorship 하나를 쓴다: 사랑홀에서 고른 설교·라이브가 여기서도 그대로 나온다.
 * 첫 스크린만 '▶ 눌러서 예배 참여' 버튼과 소리, 나머지 스크린은 같은 영상을 소리 없이 함께 재생 (사랑홀과 같은 방식).
 * 무대 가까이 가면 영상(웹 화면)이 무대 위 사람을 가리지 않게 숨긴다 — 영상·소리는 계속.
 */
import { Html } from '@react-three/drei'
import { useEffect } from 'react'
import { usePlayer } from '../state/player'
import { resetEpoch, setLive, useWorshipView } from '../world/rooms/feat/sojeong/worship/screenSync'
import { ScreenView } from './WorshipScreen'
import { useWorship } from './worship'

/** 3D 스크린 한 장: build.ts 의 스크린 판과 같은 위치·회전·크기 (앞면 = 로컬 +z) */
export interface HallScreen {
  position: [number, number, number]
  rotation: [number, number, number]
  w: number
  h: number
}

/** 라이브 감지 주기 (사랑홀과 같음) */
const RELOAD_MS = 30_000
// drei transform: 1px = distanceFactor/400 m. 스크린 폭에 맞춘 CSS 폭 (사랑홀과 같은 공식)
const pxW = (w: number) => Math.max(320, Math.round(640 * Math.min(1, w / 7.2)))

export default function HallWorship({ name, screens, hideNear }: {
  /** 화면 이름 (영상 맞추기용) */
  name: string
  screens: HallScreen[]
  /** 이 자리에 서 있으면 영상을 숨긴다 (무대 가까이) */
  hideNear?: (x: number, z: number) => boolean
}) {
  const seated = usePlayer((s) => s.pose === 'sit')
  const hidden = usePlayer((s) => !!hideNear?.(s.pos[0], s.pos[1]))
  const full = useWorshipView((s) => s.full)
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
  useEffect(() => {
    setLive(mode === 'live')
    if (started) resetEpoch()
  }, [started, videoId, mode])

  return (
    <>
      {screens.map((s, i) => {
        const main = i === 0
        if (!main && !(started && videoId)) return null
        const master = main && !seated && !full
        const W = pxW(s.w), H = Math.round((W * s.h) / s.w)
        return (
          <group key={i} position={s.position} rotation={s.rotation}>
            <Html transform position={[0, 0, 0.03]} distanceFactor={(400 * s.w) / W} zIndexRange={[1, 0]}
              style={{ width: W, height: H, visibility: hidden ? 'hidden' : 'visible', ['--join-size' as string]: `${Math.round(W / 13)}px` }}>
              <div className="hallscreen">
                <ScreenView videoId={videoId} started={started} onStart={start} syncId={`${name}-${i}`} master={master} joinable={main && !seated} />
              </div>
            </Html>
          </group>
        )
      })}
    </>
  )
}
