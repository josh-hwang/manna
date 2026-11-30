import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CHURCH, isWalkable } from '../../../config/church'
import { pickArrival } from '../../movement'
import { placeLabel } from '../../place'
import { HP_DOORS } from '../foyer/layout'
import { COLUMNS, DOORS, LIGHTS, STAGE, chairSeats, constrainHwapyeongCamera, CEIL } from './layout'

const hall = CHURCH.rooms.hwapyeong
const foyer = CHURCH.rooms.foyer
const dist = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1])
const reach = (from: [number, number], to: [number, number]) => {
  const key = (x: number, z: number) => `${x},${z}`
  const q: [number, number][] = [from.map((v) => Math.round(v * 4) / 4) as [number, number]]
  const seen = new Set([key(...q[0])])
  while (q.length) {
    const [x, z] = q.shift()!
    if (dist([x, z], to) < 0.6) return true
    for (const [dx, dz] of [[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]]) {
      const n: [number, number] = [Math.round((x + dx) * 100) / 100, Math.round((z + dz) * 100) / 100]
      if (seen.has(key(...n)) || !isWalkable(hall, ...n)) continue
      seen.add(key(...n))
      q.push(n)
    }
  }
  return false
}

describe('B1 화평홀 내부 (영상)', () => {
  it('HUD <b>B1</b>화평홀, 출입문 4곳이 로비 화평홀 문과 같은 pair', () => {
    expect(placeLabel('hwapyeong', 'stand')).toEqual({ tag: 'B1', name: '화평홀' })
    expect(hall.doors.map((d) => d.pair)).toEqual(HP_DOORS.map((d) => d.pair))
    expect(hall.doors.every((d) => d.to === 'foyer')).toBe(true)
  })

  it('로비 화평홀 문으로 들어가면 그 문 안쪽, 나오면 로비 그 문 앞', () => {
    for (const d of DOORS) {
      expect(pickArrival(hall, 'foyer', d.pair).at).toEqual(d.land)
      const back = HP_DOORS.find((h) => h.pair === d.pair)!
      expect(pickArrival(foyer, 'hwapyeong', d.pair).at).toEqual(back.land)
    }
  })

  it('도착은 걸을 수 있고 모든 문에서 1.5m 이상, 문은 걸을 수 있는 곳에서 1m 안 (홀·로비 둘 다)', () => {
    for (const [room, lands] of [[hall, DOORS.map((d) => d.land)], [foyer, HP_DOORS.map((d) => d.land)]] as const) {
      for (const p of lands) {
        expect(isWalkable(room, ...p), `${room.id} ${p}`).toBe(true)
        for (const d of room.doors) expect(dist(p, d.at), `${room.id} ${p} vs ${d.at}`).toBeGreaterThanOrEqual(1.5)
      }
      for (const d of room.doors) {
        let best = Infinity
        for (let x = d.at[0] - 1.2; x <= d.at[0] + 1.2; x += 0.05)
          for (let z = d.at[1] - 1.2; z <= d.at[1] + 1.2; z += 0.05) if (isWalkable(room, x, z)) best = Math.min(best, dist([x, z], d.at))
        expect(best, `${room.id} ${d.at}`).toBeLessThan(1)
      }
    }
  })

  it('무대(서쪽)·의자·기둥은 막히고, 어느 문에서든 무대 앞과 다른 문까지 걸어갈 수 있다', () => {
    expect(isWalkable(hall, (STAGE.x0 + STAGE.x1) / 2, 0)).toBe(false)
    for (const c of COLUMNS) expect(isWalkable(hall, ...c)).toBe(false)
    expect(chairSeats().length).toBeGreaterThan(100)
    for (const s of chairSeats().slice(0, 20)) expect(isWalkable(hall, ...s)).toBe(false)
    for (const d of DOORS) {
      expect(reach(DOORS[3].land, d.land), d.pair).toBe(true)
    }
    expect(reach(DOORS[3].land, [STAGE.x1 + 0.6, 0])).toBe(true)
  })

  it('점광원 6개 이하, 색은 PALETTE 만, 카메라는 벽 안·천장 아래', () => {
    expect(LIGHTS.length).toBeLessThanOrEqual(6)
    for (const f of ['build.ts', 'HwapyeongHall.tsx']) {
      const src = readFileSync(resolve(__dirname, f), 'utf8')
      expect(src, f).not.toMatch(/['"]#[0-9a-fA-F]{3,8}['"]|castShadow/)
    }
    const c = { x: 40, y: 40, z: 40 }
    constrainHwapyeongCamera(c, 0, 0)
    expect(c.x).toBeLessThan(10)
    expect(c.y).toBeLessThan(CEIL)
  })
})
