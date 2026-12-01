import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CHURCH, isWalkable } from '../../../../../config/church'
import { PARKED_CARS, PARK_LINES, STALL_ROWS } from './layout'

const outside = CHURCH.rooms.outside

describe('지상주차장 귀여운 자동차 · 주차선 (사용자 요청)', () => {
  it('주차칸 줄마다 흰 선이 있고, 차가 여러 대 (빈 칸도 섞임)', () => {
    const stalls = STALL_ROWS.reduce((a, r) => a + r.n, 0)
    expect(PARKED_CARS.length).toBeGreaterThan(40)
    expect(PARKED_CARS.length).toBeLessThan(stalls)
    expect(PARK_LINES.length).toBe(stalls + STALL_ROWS.length * 2)
  })

  it('차는 장애물이고, 도착 자리·문 앞은 막지 않는다', () => {
    for (const c of PARKED_CARS) expect(isWalkable(outside, c.x, c.z), `${c.x},${c.z}`).toBe(false)
    for (const c of PARKED_CARS) for (const d of outside.doors) expect(Math.hypot(c.x - d.at[0], c.z - d.at[1])).toBeGreaterThan(6)
    expect(isWalkable(outside, ...outside.spawn)).toBe(true)
    for (const l of Object.values(outside.landings ?? {})) expect(isWalkable(outside, ...l.at)).toBe(true)
  })

  it('색은 PALETTE 만', () => {
    expect(readFileSync(resolve(__dirname, 'ParkingCars.tsx'), 'utf8')).not.toMatch(/['"]#[0-9a-fA-F]{6}['"]|castShadow/)
  })
})
