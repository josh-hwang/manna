/** 사랑홀 1층 로비 가는 계단 (남): B1 화평홀·기쁨홀 로비 남벽 ↔ 1F 사랑홀 로비 남쪽 계단실 — 영상 IMG_7888. 건축은 build.ts, 좌표는 layout.ts */
import { useEffect, useMemo } from 'react'
import { PALETTE, hex } from '../../../../palette'
import { buildSarangStair } from './build'
import { SS_LIGHTS } from './layout'

export default function SarangStair() {
  const scene = useMemo(() => buildSarangStair(), [])
  useEffect(() => () => scene.dispose(), [scene])
  const lamp = hex(PALETTE.lamp)
  return (
    <group>
      <hemisphereLight args={[hex(PALETTE.hemiSky), hex(PALETTE.ground), 0.65]} />
      <ambientLight args={[hex(PALETTE.ambient), 0.3]} />
      {SS_LIGHTS.map(([x, y, z, i, d]) => (
        <pointLight key={`${x},${y},${z}`} args={[lamp, i, d, 1.4]} position={[x, y, z]} />
      ))}
      <primitive object={scene.root} />
    </group>
  )
}
