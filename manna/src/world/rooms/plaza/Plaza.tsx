/**
 * 1F 두란노 서점 앞 (바깥 지붕길 · 부채꼴 돌 주차 광장) — 실제 교회 영상 f9–f12 재현.
 * 건축은 build.ts, 좌표는 layout.ts. 여기서는 낮빛(반구광 + 따뜻한 해)과 정리만 (점광원 PLAZA_LIGHTS ≤ 6, 그림자 없음).
 */
import { useEffect, useMemo } from 'react'
import { PALETTE, hex } from '../../palette'
import { buildPlaza } from './build'
import { PLAZA_LIGHTS, SUN } from './layout'

export default function Plaza() {
  const plaza = useMemo(buildPlaza, [])
  useEffect(() => () => plaza.dispose(), [plaza])
  const lamp = hex(PALETTE.lamp)
  return (
    <group>
      <hemisphereLight args={[hex(PALETTE.daySky), hex(PALETTE.ground), 0.75]} />
      <ambientLight args={[hex(PALETTE.ambient), 0.18]} />
      <directionalLight args={[hex(PALETTE.sun), 1.15]} position={SUN} />
      {PLAZA_LIGHTS.map(([x, y, z, i, d]) => (
        <pointLight key={`${x},${y},${z}`} args={[lamp, i, d, 1.4]} position={[x, y, z]} />
      ))}
      <primitive object={plaza.root} />
    </group>
  )
}
