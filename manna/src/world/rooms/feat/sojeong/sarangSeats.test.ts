import { describe, expect, it } from 'vitest'
import { CHURCH, isWalkable } from '../../../../config/church'
import { PEWS } from '../../sarang/layout'
import { SEAT_LINES, freeSeat, setNpcSeats, setStandBack, takeStandBack } from './sarangSeats'

describe('사랑홀 1·2층 어느 줄에나 앉기 (사용자 요청)', () => {
  it('1층 모든 장의자 줄 · 2층 여러 줄에 통로 끝 앉기 지점이 있고, 그 지점은 걸을 수 있다', () => {
    const f1 = SEAT_LINES.filter((l) => l.room === 'sanctuary')
    const f2 = SEAT_LINES.filter((l) => l.room === 'sanctuary2f')
    expect(f1.length).toBe(PEWS.length)
    expect(f2.length).toBeGreaterThan(10)
    for (const l of SEAT_LINES) for (const a of l.aisles) expect(isWalkable(CHURCH.rooms[l.room], ...a)).toBe(true)
  })

  it('회중이 앉은 자리는 피해서 가장 가까운 빈 자리', () => {
    const l = SEAT_LINES[0]
    const end = l.seats[0]
    setNpcSeats([end])
    const s = freeSeat(l, [end[0] - 1, end[1]])
    expect(s).not.toEqual(end)
    expect(Math.abs(s[0] - end[0])).toBeLessThan(1)
    setNpcSeats([])
  })

  it('일어나면 앉을 때의 통로 끝으로 (같은 방일 때 한 번만)', () => {
    setStandBack('sanctuary', [1, 2])
    expect(takeStandBack('sanctuary')).toEqual([1, 2])
    expect(takeStandBack('sanctuary')).toBeNull()
  })
})
