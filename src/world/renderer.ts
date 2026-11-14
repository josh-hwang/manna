import type { RootState } from '@react-three/fiber'

/** 모든 Canvas 공통 렌더러 설정 — 레퍼런스(three r128)와 같은 밝기: 레거시 조명 단위 + 노출 1.05 */
export function setupRenderer({ gl }: Pick<RootState, 'gl'>) {
  gl.useLegacyLights = true
  gl.toneMappingExposure = 1.05
}
