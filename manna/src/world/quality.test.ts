import { describe, expect, it } from 'vitest'
import { QUALITY, envIntensityFor, pickQuality } from './quality'

describe('화질 단계 — 기기에 맞춰 자동', () => {
  it('컴퓨터는 최고, 휴대폰은 중간, 느린 휴대폰은 가볍게', () => {
    expect(pickQuality({ coarse: false, memory: 8, cores: 8 })).toBe('high')
    expect(pickQuality({ coarse: false })).toBe('high')
    expect(pickQuality({ coarse: true, memory: 8, cores: 8 })).toBe('mid')
    expect(pickQuality({ coarse: true })).toBe('mid')
    expect(pickQuality({ coarse: true, memory: 2, cores: 8 })).toBe('low')
    expect(pickQuality({ coarse: true, memory: 8, cores: 4 })).toBe('low')
    expect(pickQuality({ coarse: false, memory: 2 })).toBe('mid')
  })
  it('주소 ?q= 로 직접 고를 수 있다 (엉뚱한 값은 무시)', () => {
    expect(pickQuality({ coarse: true, memory: 2, override: 'high' })).toBe('high')
    expect(pickQuality({ coarse: false, override: 'low' })).toBe('low')
    expect(pickQuality({ coarse: false, override: 'ultra' })).toBe('high')
  })
  it('단계가 내려갈수록 가볍다', () => {
    expect(QUALITY.high.dpr[1]).toBeGreaterThan(QUALITY.mid.dpr[1])
    expect(QUALITY.mid.dpr[1]).toBeGreaterThan(QUALITY.low.dpr[1])
    expect(QUALITY.high.ao && !QUALITY.high.ao.halfRes).toBe(true)
    expect(QUALITY.mid.ao && QUALITY.mid.ao.halfRes).toBe(true)
    expect(QUALITY.low.ao).toBe(false)
    expect(QUALITY.low.bloom).toBe(false)
  })
  it('그림자는 연하게 (사용자: 너무 진하다)', () => {
    for (const q of [QUALITY.high, QUALITY.mid]) expect(q.ao && q.ao.intensity).toBeLessThanOrEqual(2.5)
  })
  it('반사는 금속·유리 위주, 나무·천·벽은 아주 살짝 (방 밝기를 거의 안 바꾼다)', () => {
    const metal = envIntensityFor({ metalness: 0.6, roughness: 0.35, transparent: false, opacity: 1 })
    const glass = envIntensityFor({ metalness: 0.1, roughness: 0.08, transparent: true, opacity: 0.18 })
    const polished = envIntensityFor({ metalness: 0.05, roughness: 0.32, transparent: false, opacity: 1 })
    const wood = envIntensityFor({ metalness: 0, roughness: 0.75, transparent: false, opacity: 1 })
    expect(metal).toBeGreaterThan(glass)
    expect(glass).toBeGreaterThan(polished)
    expect(polished).toBeGreaterThan(wood)
    expect(wood).toBeLessThanOrEqual(0.1)
    // 투명 그림을 얹은 바닥 무늬판(불투명도 1)은 유리처럼 번쩍이지 않는다
    expect(envIntensityFor({ metalness: 0, roughness: 0.32, transparent: true, opacity: 1 })).toBe(polished)
  })
})
