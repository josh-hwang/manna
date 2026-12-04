/**
 * 예배 참여 뒤 다른 화면들에도 같은 영상 (음소거, 시간은 screenSync 가 맞춘다) — 소정 작업, 사용자 요청.
 * 2층 발코니 천장 매단 TV · 1F 사랑홀 로비 나무장 TV · 2F 로비 TV. 참여 전에는 원래 그림 그대로.
 */
import { Html } from '@react-three/drei'
import { ScreenView } from '../../../../../worship/WorshipScreen'
import { useWorship } from '../../../../../worship/worship'

export interface MirrorScreen { x: number; y: number; z: number; w: number; h: number; ry: number }

export default function WorshipMirrors({ screens, name }: { screens: MirrorScreen[]; name: string }) {
  const videoId = useWorship((s) => s.videoId)
  const started = useWorship((s) => s.started)
  if (!started || !videoId) return null
  return (
    <>
      {screens.map((s, i) => {
        const W = 320, H = Math.round((W * s.h) / s.w)
        return (
          <Html key={i} transform position={[s.x, s.y, s.z]} rotation={[0, s.ry, 0]} distanceFactor={(400 * s.w) / W} zIndexRange={[1, 0]} style={{ width: W, height: H }}>
            <ScreenView videoId={videoId} started onStart={() => {}} syncId={`${name}-${i}`} master={false} joinable={false} />
          </Html>
        )
      })}
    </>
  )
}
