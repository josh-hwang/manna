/**
 * 화질 단계 (사용자: "기기에 맞춰 자동") — 컴퓨터·좋은 휴대폰은 최고 화질, 느린 휴대폰은 효과를 줄여 부드럽게.
 * 주소 뒤 ?q=high|mid|low 로 직접 고를 수도 있다 (확인·비교용).
 * 순수 함수라 three 없이 테스트한다.
 */
export type Quality = 'high' | 'mid' | 'low'

export interface DeviceHints {
  /** 손가락 화면 (휴대폰·태블릿) */
  coarse: boolean
  /** navigator.deviceMemory (GB, 모르면 undefined) */
  memory?: number
  /** navigator.hardwareConcurrency (모르면 undefined) */
  cores?: number
  /** 주소의 ?q= 값 */
  override?: string | null
}

export function pickQuality(d: DeviceHints): Quality {
  if (d.override === 'high' || d.override === 'mid' || d.override === 'low') return d.override
  const weak = (d.memory !== undefined && d.memory <= 3) || (d.cores !== undefined && d.cores <= 4)
  if (!d.coarse) return weak ? 'mid' : 'high'
  return weak ? 'low' : 'mid'
}

export interface QualitySettings {
  /** 화면 해상도 배율 상한 */
  dpr: [number, number]
  /** 구석·물체 밑 은은한 그림자 (화면 공간 AO). halfRes 면 반 해상도로 가볍게. 세기는 사용자 요청으로 연하게 (진하기 약 절반) */
  ao: false | { halfRes: boolean; samples: number; radius: number; intensity: number }
  /** 조명·화면 주변 빛번짐 */
  bloom: boolean
  /** 계단 현상 다듬기 (효과를 쓰면 기본 안티에일리어싱이 꺼지므로) */
  smaa: boolean
  /** 금속·유리·광택 바닥 반사 (주변 환경 빛) */
  reflections: boolean
}

export const QUALITY: Record<Quality, QualitySettings> = {
  high: { dpr: [1, 2], ao: { halfRes: false, samples: 16, radius: 2, intensity: 2.2 }, bloom: true, smaa: true, reflections: true },
  mid: { dpr: [1, 1.5], ao: { halfRes: true, samples: 8, radius: 1.8, intensity: 2 }, bloom: true, smaa: true, reflections: true },
  low: { dpr: [1, 1.25], ao: false, bloom: false, smaa: false, reflections: true },
}

/** 브라우저에서 지금 기기의 화질 단계 */
export function detectQuality(): Quality {
  if (typeof window === 'undefined') return 'mid'
  const nav = navigator as Navigator & { deviceMemory?: number }
  return pickQuality({
    coarse: typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches,
    memory: nav.deviceMemory,
    cores: nav.hardwareConcurrency,
    override: new URLSearchParams(location.search).get('q'),
  })
}

/**
 * 재질별 주변 반사 세기: 금속은 또렷하게, 유리·광택(거칠기 낮음)은 중간, 나머지(나무·천·벽)는 아주 살짝 —
 * 방마다 맞춰 둔 밝기를 거의 바꾸지 않고 금속·유리만 살아나게.
 */
export function envIntensityFor(m: { metalness: number; roughness: number; transparent: boolean; opacity: number }): number {
  if (m.metalness >= 0.4) return 0.9
  // 유리 (거의 투명한 것만 — 바닥 무늬처럼 투명 그림을 얹은 판은 아니다)
  if (m.transparent && m.opacity < 0.6) return 0.7
  if (m.roughness <= 0.4) return 0.12
  return 0.06
}
