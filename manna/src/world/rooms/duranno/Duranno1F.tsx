/**
 * 두란노 서점 1F — 사용자 시안 docs/reference/duranno.html 1F 포팅.
 * 건축·조명(점광원 LIGHTS_1F ≤ 6, 그림자 없음)은 build.ts, 좌표는 layout.ts. 여기서는 넣고 정리만.
 */
import { useEffect, useMemo } from 'react'
import { buildDuranno1F } from './build'

export default function Duranno1F() {
  const scene = useMemo(buildDuranno1F, [])
  useEffect(() => () => scene.dispose(), [scene])
  return <primitive object={scene.root} />
}
