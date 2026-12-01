/** 화평홀 옆 계단실 (B1 화평홀·기쁨홀 로비 ↔ 1F 사랑홀 로비) — 영상 '화평홀에서 사랑홀 가는길'. 건축은 build.ts, 좌표는 layout.ts */
import { useEffect, useMemo } from 'react'
import { PALETTE, hex } from '../../../../palette'
import { buildHpStair } from './build'
import { HP_LIGHTS } from './layout'

export default function HpStair() {
  const scene = useMemo(buildHpStair, [])
  useEffect(() => () => scene.dispose(), [scene])
  const lamp = hex(PALETTE.lamp)
  return (
    <group>
      <hemisphereLight args={[hex(PALETTE.hemiSky), hex(PALETTE.ground), 0.65]} />
      <ambientLight args={[hex(PALETTE.ambient), 0.3]} />
      {HP_LIGHTS.map(([x, y, z, i, d]) => (
        <pointLight key={`${x},${y},${z}`} args={[lamp, i, d, 1.4]} position={[x, y, z]} />
      ))}
      <primitive object={scene.root} />
    </group>
  )
}
