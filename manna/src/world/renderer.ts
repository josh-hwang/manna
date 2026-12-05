import * as THREE from 'three'
import type { RootState } from '@react-three/fiber'

/** 주/야간 판단 (한국 시간 기준) */
function isNightTime(): boolean {
  const kst = new Date(Date.now() + 9 * 3600_000)
  const h = kst.getUTCHours()
  return h < 6 || h >= 19
}

/** 모든 Canvas 공통 렌더러 설정 — 시간대별 조명 */
export function setupRenderer({ gl, scene }: Pick<RootState, 'gl' | 'scene'>) {
  gl.useLegacyLights = true
  gl.localClippingEnabled = true
  gl.shadowMap.enabled = false

  const night = isNightTime()
  gl.toneMappingExposure = night ? 0.9 : 1.12
  scene.fog = new THREE.FogExp2(night ? 0x0e0c0a : 0x1a1714, night ? 0.016 : 0.012)
}
