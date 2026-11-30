/**
 * 두란노 2F 카페 · 41 세미나실 — 사용자 시안 docs/reference/duranno.html 2F 포팅 (시안 y 를 4.5 내려 바닥 0).
 * 건축·조명(점광원 LIGHTS_2F ≤ 6, 그림자 없음)은 build.ts, 좌표는 layout.ts. 여기서는 넣고 정리만.
 */
import { useEffect, useMemo } from 'react'
import { buildDuranno2F } from './build'

export default function Duranno2F() {
  const scene = useMemo(buildDuranno2F, [])
  useEffect(() => () => scene.dispose(), [scene])
  return <primitive object={scene.root} />
}
