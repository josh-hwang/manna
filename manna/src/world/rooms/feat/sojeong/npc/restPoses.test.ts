import { describe, expect, it } from 'vitest'
import { FOYER_SOFA_SITTERS, LOBBY2F_SITTERS } from '../qt/qtGroups'
import { REST_ORDER, restFor } from './restPoses'

describe('로비에 앉아 쉬는 사람들이 다 똑같지 않다 (사용자 요청)', () => {
  it('1층 로비 소파에 커피 · 책 · 통화 · 졸기가 다 있다', () => {
    const kinds = new Set(FOYER_SOFA_SITTERS.map((_, i) => restFor(i).kind))
    for (const k of ['sip', 'book', 'call', 'doze'] as const) expect(kinds.has(k)).toBe(true)
  })
  it('바로 옆 자리끼리 같은 모습이 아니다', () => {
    for (let i = 1; i < Math.max(FOYER_SOFA_SITTERS.length, LOBBY2F_SITTERS.length); i++) expect(restFor(i).kind).not.toBe(restFor(i - 1).kind)
  })
  it('모든 모습이 한 번씩은 나온다', () => {
    expect(new Set(REST_ORDER.map((_, i) => restFor(i).kind)).size).toBe(REST_ORDER.length)
  })
})
