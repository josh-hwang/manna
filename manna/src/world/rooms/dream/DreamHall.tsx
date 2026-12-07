/**
 * B2 드림홀 — 원형커피숍 바로 아래 원형 홀 (드림홀.mp4 재현).
 * 점광원 5개 (<= 6), 그림자 없음.
 */
import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { PALETTE, hex } from '../../palette'
import { buildDream } from './build'
import { DREAM_LIGHTS, TVS, polar } from './layout'
import HallWorship, { type HallScreen } from '../../../worship/HallWorship'

/** 사랑홀과 같은 예배 영상: 기둥 앞 TV 2대 (build.ts 의 TV 화면과 같은 자리·기울기, 첫 번째가 소리) */
const DREAM_SCREENS: HallScreen[] = TVS.map((tv) => {
  const [x, z] = polar(tv.bearing, tv.r)
  return { position: [x, 3.1, z], rotation: [0.16, (-tv.bearing * Math.PI) / 180, 0], w: 1.34, h: 0.76 }
})

export default function DreamHall() {
  const dream = useMemo(buildDream, [])
  useEffect(() => () => dream.dispose(), [dream])
  useFrame(({ clock }) => {
    dream.update(clock.elapsedTime)
  })
  const lamp = hex(PALETTE.lamp)
  return (
    <group>
      <hemisphereLight args={[hex(PALETTE.hemiSky), hex(PALETTE.ground), 0.65]} />
      <ambientLight args={[hex(PALETTE.ambient), 0.22]} />
      {DREAM_LIGHTS.map(([x, y, z, i, d]) => (
        <pointLight key={`${x},${z}`} args={[lamp, i, d, 1.4]} position={[x, y, z]} />
      ))}
      <primitive object={dream.root} />
      {/* 기둥 TV: 사랑홀과 같은 예배 영상 (사용자 요청) */}
      <HallWorship name="dream" screens={DREAM_SCREENS} />
    </group>
  )
}
