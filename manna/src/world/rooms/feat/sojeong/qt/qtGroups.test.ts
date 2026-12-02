import { describe, expect, it } from 'vitest'
import { HWAPYEONG_QT, HWAPYEONG_QT_TABLES, JOY_QT } from './qtGroups'

describe('화평홀 · 기쁨홀 QT 나눔 모임 (사용자 요청)', () => {
  it('모임마다 마주 보는 두 줄: 사람 여럿, 반은 뒤돌아 앉는다', () => {
    expect(HWAPYEONG_QT.length).toBeGreaterThanOrEqual(18)
    expect(new Set(HWAPYEONG_QT.map((s) => s.ry.toFixed(2))).size).toBe(2)
    // 화평홀 모임마다 두 줄 사이 흰 책상
    expect(HWAPYEONG_QT_TABLES.length).toBe(12)
    for (const t of HWAPYEONG_QT_TABLES) expect(t.z1 - t.z0).toBeGreaterThan(1)
  })

  it('기쁨홀은 모두 무대(동)를 보고 앉는다', () => {
    expect(JOY_QT.length).toBeGreaterThanOrEqual(18)
    for (const s of JOY_QT) expect(s.ry).toBeCloseTo(Math.PI / 2)
  })
})
