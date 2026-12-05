import * as THREE from 'three'
import type { RootState } from '@react-three/fiber'

/** 모든 Canvas 공통 렌더러 설정 — 따뜻하고 사실적인 화면 */
export function setupRenderer({ gl, scene }: Pick<RootState, 'gl' | 'scene'>) {
  gl.useLegacyLights = true
  gl.toneMappingExposure = 1.12
  gl.localClippingEnabled = true
  gl.shadowMap.enabled = false
  // 부드러운 거리 안개 — 먼 곳이 자연스럽게 사라짐
  scene.fog = new THREE.FogExp2(0x1a1714, 0.012)
}
