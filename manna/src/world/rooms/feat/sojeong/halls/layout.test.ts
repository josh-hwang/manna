import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CHURCH, isWalkable, type RoomId } from '../../../../../config/church'
import { B2_STAIR_DOOR, HALL_ENTRANCES, HPSTAIR_DOOR, STAIRWELL } from '../../../foyer/layout'
import { KUM_BENCHES, KUM_LIGHTS, MIDEUM_LIGHTS, MIDEUM_TABLES, ONYU_LIGHTS, ONYU_TABLES } from './layout'

function reach(room: RoomId, from: [number, number], to: [number, number]) {
  const r = CHURCH.rooms[room], st = 0.25
  const key = (x: number, z: number) => `${Math.round(x / st)},${Math.round(z / st)}`
  const seen = new Set([key(...from)])
  const q: [number, number][] = [from]
  while (q.length) {
    const [x, z] = q.pop()!
    if (Math.hypot(x - to[0], z - to[1]) < 0.8) return true
    for (const [dx, dz] of [[st, 0], [-st, 0], [0, st], [0, -st]]) {
      const n: [number, number] = [x + dx, z + dz]
      if (seen.has(key(...n)) || !isWalkable(r, ...n)) continue
      seen.add(key(...n))
      q.push(n)
    }
  }
  return false
}

describe('B1 온유홀 · 믿음홀 · 꿈누리홀 (영상)', () => {
  it('로비 북벽 문 ↔ 각 홀 남쪽 출입문 짝, 서는 곳은 걸을 수 있다', () => {
    expect(HALL_ENTRANCES.map((e) => e.room)).toEqual(['kumnuri', 'mideum', 'onyu'])
    for (const e of HALL_ENTRANCES) {
      const hall = CHURCH.rooms[e.room]
      expect(hall.floorLabel).toBe('B1')
      expect(hall.doors).toEqual([{ to: 'foyer', at: expect.any(Array), pair: e.pair }])
      expect(isWalkable(hall, ...hall.landings![e.pair].at), e.room).toBe(true)
      expect(CHURCH.rooms.foyer.doors.some((d) => d.to === e.room && d.pair === e.pair)).toBe(true)
    }
  })

  it('들어온 자리에서 홀 안쪽(북쪽 끝)까지 걸어갈 수 있다', () => {
    expect(reach('onyu', CHURCH.rooms.onyu.spawn, [0, -7])).toBe(true) // 앞방 → 유리 양문 → 큰 홀
    expect(reach('mideum', CHURCH.rooms.mideum.spawn, [0, -5])).toBe(true)
    expect(reach('kumnuri', CHURCH.rooms.kumnuri.spawn, [0, -10])).toBe(true) // 앞방 → 노란 문틀 → 긴 홀 무대 앞
  })

  it('가구: 온유홀 접이식 탁자 줄 · 믿음홀 둥근 탁자 9 · 꿈누리홀 노란 긴 의자 줄 · 점광원 6 이하', () => {
    expect(ONYU_TABLES.length).toBeGreaterThanOrEqual(15)
    expect(MIDEUM_TABLES).toHaveLength(9)
    expect(KUM_BENCHES.length).toBeGreaterThanOrEqual(12)
    for (const l of [ONYU_LIGHTS, MIDEUM_LIGHTS, KUM_LIGHTS]) expect(l.length).toBeLessThanOrEqual(6)
  })

  it('계단실 입구 하나: 오른쪽 반은 1F 로 올라가고 왼쪽 반은 B2 로 내려간다 (사용자 사진)', () => {
    expect(HPSTAIR_DOOR[0]).toBeGreaterThan(STAIRWELL.x)
    expect(B2_STAIR_DOOR[0]).toBeLessThan(STAIRWELL.x)
    for (const d of [HPSTAIR_DOOR, B2_STAIR_DOOR]) expect(Math.abs(d[0] - STAIRWELL.x)).toBeLessThan(STAIRWELL.w / 2)
  })

  it('색은 PALETTE 만', () => {
    for (const f of ['build.ts', 'Halls.tsx']) expect(readFileSync(resolve(__dirname, f), 'utf8'), f).not.toMatch(/['"]#[0-9a-fA-F]{6}['"]|castShadow/)
  })
})
