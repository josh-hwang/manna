import { describe, expect, it, vi } from 'vitest'

const shown: string[] = []
vi.mock('../../../../../ui/Toast', () => ({ toast: (m: string) => shown.push(m) }))

const { HP_SPOTS, KIDS_NOTICE, kidsDoorwayCheck } = await import('./spots')
const { LEVEL, OPENINGS } = await import('./layout')

describe("계단실 유치부: 들어갈 수 없으니 '준비 중' (사용자 요청)", () => {
  it('유치부 층에서만 뜨는 준비 중 버튼', () => {
    const s = HP_SPOTS[0]
    expect(s.label).toBe('유치부 (준비 중)')
    expect(s.y).toBe(LEVEL.M)
    s.run()
    expect(shown.pop()).toBe(KIDS_NOTICE)
  })

  it('문간에 다가가면 한 번 알려 주고, 물러났다 다시 오면 또 — 다른 층에서는 안 알린다', () => {
    const x = (OPENINGS.KIDS.x0 + OPENINGS.KIDS.x1) / 2
    shown.length = 0
    kidsDoorwayCheck(x, 8.3, LEVEL.E) // B1 같은 자리: 안 알림
    kidsDoorwayCheck(x, 8.3, LEVEL.T) // 1F 같은 자리: 안 알림
    expect(shown).toEqual([])
    kidsDoorwayCheck(x, 8.3, LEVEL.M)
    kidsDoorwayCheck(x, 8.4, LEVEL.M) // 계속 서 있어도 한 번만
    expect(shown).toEqual([KIDS_NOTICE])
    kidsDoorwayCheck(x, 6.5, LEVEL.M) // 물러남
    kidsDoorwayCheck(x, 8.3, LEVEL.M)
    expect(shown).toEqual([KIDS_NOTICE, KIDS_NOTICE])
  })
})
