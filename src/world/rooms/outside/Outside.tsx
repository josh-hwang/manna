/**
 * 교회 바깥 (지상주차장 · 계단 · 광장) — 사용자가 보낸 영상 재현. 건축은 build.ts, 좌표는 layout.ts.
 * 낮빛: 반구광 + 해 (점광원 없음).
 */
import { useEffect, useMemo } from 'react'
import { PALETTE, hex } from '../../palette'
import { buildOutside } from './build'

export default function Outside() {
  const scene = useMemo(buildOutside, [])
  useEffect(() => () => scene.dispose(), [scene])
  return (
    <group>
      <hemisphereLight args={[hex(PALETTE.daySky), hex(PALETTE.ground), 0.9]} />
      <ambientLight args={[hex(PALETTE.ambient), 0.2]} />
      <directionalLight args={[hex(PALETTE.sun), 1.1]} position={[-120, 90, 60]} />
      <primitive object={scene.root} />
    </group>
  )
}
