import * as THREE from 'three'
import type { RootState } from '@react-three/fiber'

/**
 * 한국 시간 기준 시간대:
 * - 일출: 6:00~7:30 (따뜻한 오렌지)
 * - 주간: 7:30~17:00 (밝은 자연광)
 * - 일몰: 17:00~18:30 (노을 붉은빛)
 * - 야간: 18:30~6:00 (깜깜)
 */
type TimeOfDay = 'sunrise' | 'day' | 'sunset' | 'night'

function getKSTHour(): number {
  const h = new Date().toLocaleString('en-US', { timeZone: 'Asia/Seoul', hour: 'numeric', minute: 'numeric', hour12: false })
  const [hh, mm] = h.split(':').map(Number)
  return hh + (mm || 0) / 60
}

export function getTimeOfDay(): TimeOfDay {
  const h = getKSTHour()
  if (h >= 6 && h < 7.5) return 'sunrise'
  if (h >= 7.5 && h < 17) return 'day'
  if (h >= 17 && h < 18.5) return 'sunset'
  return 'night'
}

const TIME_CONFIG: Record<TimeOfDay, { exposure: number; fogColor: number; fogDensity: number; bgColor: number }> = {
  sunrise: { exposure: 1.05, fogColor: 0x2a1a10, fogDensity: 0.01, bgColor: 0x1a1208 },
  day:     { exposure: 1.12, fogColor: 0x1a1714, fogDensity: 0.012, bgColor: 0x15120f },
  sunset:  { exposure: 0.95, fogColor: 0x1a0e08, fogDensity: 0.01, bgColor: 0x140a06 },
  night:   { exposure: 0.75, fogColor: 0x060608, fogDensity: 0.018, bgColor: 0x040406 },
}

/** 모든 Canvas 공통 렌더러 설정 — 시간대별 조명 */
export function setupRenderer({ gl, scene }: Pick<RootState, 'gl' | 'scene'>) {
  gl.useLegacyLights = true
  gl.localClippingEnabled = true
  gl.shadowMap.enabled = false

  const t = TIME_CONFIG[getTimeOfDay()]
  gl.toneMappingExposure = t.exposure
  scene.fog = new THREE.FogExp2(t.fogColor, t.fogDensity)
}
