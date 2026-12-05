/**
 * B2 드림홀 — 원형커피숍 바로 아래 원형 홀 (드림홀.mp4 재현).
 * 점광원 5개 (<= 6), 그림자 없음.
 */
import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { PALETTE, hex } from '../../palette'
import { buildDream } from './build'
import { DREAM_LIGHTS } from './layout'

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
    </group>
  )
}
