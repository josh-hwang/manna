import { describe, expect, it } from 'vitest'
import { HWAPYEONG_QT, JOY_QT } from './qtGroups'

describe('화평홀 · 기쁨홀 QT 나눔 모임 (사용자 요청)', () => {
  it('모임마다 마주 보는 두 줄: 사람 여럿, 반은 뒤돌아 앉는다', () => {
    for (const l of [HWAPYEONG_QT, JOY_QT]) {
      expect(l.length).toBeGreaterThanOrEqual(18)
      expect(new Set(l.map((s) => s.ry.toFixed(2))).size).toBe(2)
    }
  })
})
