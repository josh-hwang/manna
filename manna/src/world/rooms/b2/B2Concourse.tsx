/**
 * B2 식당 · 로비 복도 — 지하2층 도면도.png + 레퍼런스 영상 재현.
 * 점광원 6개 이하, 그림자 없음.
 */
import { useEffect, useMemo } from 'react'
import { PALETTE, hex } from '../../palette'
import { buildB2 } from './build'
import { B2_LIGHTS } from './layout'

export default function B2Concourse() {
  const b2 = useMemo(buildB2, [])
  useEffect(() => () => b2.dispose(), [b2])
  const lamp = hex(PALETTE.lamp)
  return (
    <group>
      <hemisphereLight args={[hex(PALETTE.hemiSky), hex(PALETTE.ground), 0.65]} />
      <ambientLight args={[hex(PALETTE.ambient), 0.22]} />
      {B2_LIGHTS.map(([x, y, z, i, d]) => (
        <pointLight key={`${x},${z}`} args={[lamp, i, d, 1.4]} position={[x, y, z]} />
      ))}
      <primitive object={b2.root} />
    </group>
  )
}
