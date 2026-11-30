/**
 * B1 원형커피숍 앞 통로 (커피숍 남쪽 유리문 ↔ 파란 유리 지붕길 ↔ 유리 지붕 큰 계단 ↔ 사랑홀 앞 광장) — 영상 IMG_7580.
 * 건축은 build.ts, 좌표는 layout.ts. 여기서는 빛(반구광 + 매입등 점광원 PASS_LIGHTS ≤ 6, 그림자 없음)과 정리만.
 */
import { useEffect, useMemo } from 'react'
import { PALETTE, hex } from '../../palette'
import { buildCafePass } from './build'
import { PASS_LIGHTS } from './layout'

export default function CafePass() {
  const scene = useMemo(buildCafePass, [])
  useEffect(() => () => scene.dispose(), [scene])
  const lamp = hex(PALETTE.lamp)
  return (
    <group>
      <hemisphereLight args={[hex(PALETTE.daySky), hex(PALETTE.ground), 0.7]} />
      <ambientLight args={[hex(PALETTE.ambient), 0.35]} />
      <directionalLight args={[hex(PALETTE.sun), 0.6]} position={[-6, 20, 4]} />
      {PASS_LIGHTS.map(([x, y, z, i, d]) => (
        <pointLight key={`${x},${y},${z}`} args={[lamp, i, d, 1.4]} position={[x, y, z]} />
      ))}
      <primitive object={scene.root} />
    </group>
  )
}
