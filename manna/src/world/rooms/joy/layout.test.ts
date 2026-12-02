import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CHURCH, isWalkable } from '../../../config/church'
import { pickArrival } from '../../movement'
import { placeLabel } from '../../place'
import { JOY_BLOCK, JOY_DOORS } from '../foyer/layout'
import { CAM_MAX_Y, CEIL, DOORS, HALF_D, HALF_W, LIGHTS, OFFSET_X, SEAT_ROW_X, SEAT_SECTIONS, STAGE, constrainJoyCamera, seats } from './layout'

const hall = CHURCH.rooms.joy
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

describe('B1 기쁨홀 내부 (영상)', () => {
  it('HUD <b>B1</b>기쁨홀, 크기는 로비에서 본 기쁨홀 덩어리와 같고 출입문 3곳이 같은 자리·pair', () => {
    expect(placeLabel('joy', 'stand')).toEqual({ tag: 'B1', name: '기쁨홀' })
    expect(HALF_W * 2).toBeCloseTo(JOY_BLOCK.x1 - JOY_BLOCK.x0)
    expect(HALF_D * 2).toBeCloseTo(JOY_BLOCK.z1 - JOY_BLOCK.z0)
    expect(-HALF_W + OFFSET_X).toBeCloseTo(JOY_BLOCK.x0)
    expect(hall.doors.map((d) => d.pair)).toEqual(JOY_DOORS.map((d) => d.pair))
    DOORS.forEach((d, i) => expect(d.at[1]).toBeCloseTo(JOY_DOORS[i].at[1]))
  })

  it('로비 기쁨홀 문으로 들어가면 그 문 안쪽(무대를 봄), 나오면 로비 그 문 앞', () => {
    for (const d of DOORS) {
      const a = pickArrival(hall, 'foyer', d.pair)
      expect(a.at).toEqual(d.land)
      expect(a.facing).toBeCloseTo(Math.PI / 2)
      expect(pickArrival(foyer, 'joy', d.pair).at).toEqual(JOY_DOORS.find((j) => j.pair === d.pair)!.land)
    }
  })

  it('도착은 걸을 수 있고 모든 문에서 1.5m 이상, 문은 걸을 수 있는 곳에서 1m 안 (홀·로비 둘 다)', () => {
    for (const [room, lands] of [[hall, DOORS.map((d) => d.land)], [foyer, JOY_DOORS.map((d) => d.land)]] as const) {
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

  it('무대(동쪽)·극장 의자는 막히고, 어느 문에서든 무대 앞·다른 문까지 통로로 걸어갈 수 있다', () => {
    expect(isWalkable(hall, (STAGE.x0 + STAGE.x1) / 2, 0)).toBe(false)
    expect(seats().length).toBeGreaterThan(200)
    for (const s of seats().slice(0, 30)) expect(isWalkable(hall, ...s)).toBe(false)
    // 줄 사이로 지나갈 수 있다 (사용자 요청): 이웃한 두 줄 가운데 선은 구역 끝까지 걸을 수 있다
    for (let i = 0; i + 1 < SEAT_ROW_X.length; i++)
      for (const [z0, z1] of SEAT_SECTIONS)
        for (let z = z0; z <= z1; z += 0.5) expect(isWalkable(hall, (SEAT_ROW_X[i] + SEAT_ROW_X[i + 1]) / 2, z), `row ${i} z ${z}`).toBe(true)
    for (const d of DOORS) expect(reach(DOORS[1].land, d.land), d.pair).toBe(true)
    expect(reach(DOORS[0].land, [STAGE.x0 - 0.6, 10])).toBe(true)
  })

  it('점광원 6개 이하, 색은 PALETTE 만, 카메라는 벽 안·천장 아래', () => {
    expect(LIGHTS.length).toBeLessThanOrEqual(6)
    for (const f of ['build.ts', 'JoyHall.tsx']) {
      const src = readFileSync(resolve(__dirname, f), 'utf8')
      expect(src, f).not.toMatch(/['"]#[0-9a-fA-F]{3,8}['"]|castShadow/)
    }
    const c = { x: 40, y: 40, z: 40 }
    constrainJoyCamera(c, 0, 0)
    expect(c.x).toBeLessThan(HALF_W)
    expect(c.y).toBeLessThan(CEIL)
    // 뒤 벽에 막혀도 위로 들리지 않는다 → 의자 너머 무대가 보인다
    const w = { x: -15, y: 2.8, z: -2 }
    constrainJoyCamera(w, -8.1, -2)
    expect(w.y).toBeLessThanOrEqual(CAM_MAX_Y)
    // 카메라(뒤 벽 앞, 높이 ≤ CAM_MAX_Y)에서 무대 윗면(높이 1)이 의자(높이 ~1.1) 위로 보인다: 의자 줄 맨 뒤를 지나는 시선이 무대 앞에서 무대보다 높다
    const camX = -HALF_W + 0.4, camY = 2.8
    const seatBack = -6.75, seatTop = 1.15
    const yAtStage = camY + ((seatTop - camY) / (seatBack - camX)) * (STAGE.x0 - camX)
    expect(yAtStage).toBeLessThan(STAGE.h + 1.5)
  })
})
