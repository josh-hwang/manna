import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CHURCH, isWalkable } from '../../../../../config/church'
import { B2_DOOR, FOYER_DOOR, HP_LIGHTS, LEVEL, LOBBY_DOOR, REGIONS, RISE, STEPS, WIND, WINDERS, constrainHpCamera, hpArea, hpFloorY, windEnd } from './layout'

const room = CHURCH.rooms.hpstair

/** 0.2m 격자로 from 에서 걸어갈 수 있는 곳 (한 걸음 높이 차 0.3 이하) */
function reach(from: [number, number], to: [number, number]) {
  const st = 0.2
  const key = (x: number, z: number) => `${Math.round(x / st)},${Math.round(z / st)}`
  const seen = new Set([key(...from)])
  const q: [number, number][] = [from]
  while (q.length) {
    const [x, z] = q.pop()!
    if (Math.hypot(x - to[0], z - to[1]) < 0.9) return true
    for (const [dx, dz] of [[st, 0], [-st, 0], [0, st], [0, -st]]) {
      const n: [number, number] = [x + dx, z + dz]
      if (seen.has(key(...n)) || !isWalkable(room, ...n) || Math.abs(hpFloorY(...n) - hpFloorY(x, z)) > 0.3) continue
      seen.add(key(...n))
      q.push(n)
    }
  }
  return false
}

describe('화평홀 옆 계단실 (영상 화평홀에서 사랑홀 가는길)', () => {
  it('B1 로비 ↔ 계단실 ↔ 1F 사랑홀 로비 문 짝', () => {
    expect(room.floorLabel).toBe('B1')
    expect(room.doors.map((d) => [d.to, d.pair])).toEqual([['foyer', 'foyer-hpstair'], ['foyer', 'foyer-hpstair-down'], ['b2', 'hpstair-b2'], ['lobby', 'lobby-hpstair']])
    expect(CHURCH.rooms.b2.doors.some((d) => d.to === 'hpstair' && d.pair === 'hpstair-b2')).toBe(true)
    expect(CHURCH.rooms.foyer.doors.some((d) => d.to === 'hpstair' && d.pair === 'foyer-hpstair')).toBe(true)
    expect(CHURCH.rooms.lobby.doors.some((d) => d.to === 'hpstair' && d.pair === 'lobby-hpstair')).toBe(true)
  })

  it('B1 문에서 계단 4개(유치부 층 지나)를 걸어 1F 문까지 — 한 단씩만 오른다', () => {
    expect(reach(room.landings!['foyer-hpstair'].at, LOBBY_DOOR)).toBe(true)
    expect(reach(room.landings!['lobby-hpstair'].at, FOYER_DOOR)).toBe(true)
    // 입구 왼쪽: 계단 2개를 한 단씩 걸어 B2 쉼 단 문까지 (점프 없이)
    expect(reach(room.landings!['foyer-hpstair-down'].at, B2_DOOR)).toBe(true)
    expect(reach(room.landings!['hpstair-b2'].at, FOYER_DOOR)).toBe(true)
    expect(hpFloorY((REGIONS.Z.x0 + REGIONS.Z.x1) / 2, 7)).toBe(LEVEL.D)
    expect(hpFloorY(...FOYER_DOOR.map((v, i) => (i ? v - 0.6 : v)) as [number, number])).toBe(LEVEL.E)
    expect(hpFloorY((REGIONS.T.x0 + REGIONS.T.x1) / 2, 7)).toBe(LEVEL.T)
    expect(hpFloorY((REGIONS.M.x0 + REGIONS.M.x1) / 2, 7)).toBe(LEVEL.M)
  })

  it('어느 두 구역도 위아래로 겹치지 않는다 (2D 이동)', () => {
    const rs = Object.values(REGIONS)
    for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
      const a = rs[i], b = rs[j]
      const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), oz = Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0)
      expect(ox > 0.01 && oz > 0.01, `${a.name} / ${b.name}`).toBe(false)
    }
  })

  it('HUD 이름 · 카메라는 계단실 안 · 점광원 6개 이하 · 색은 PALETTE 만', () => {
    expect(hpArea(-1.4, 6.5)).toBe('B1 화평홀 옆 계단')
    expect(hpArea(3, 7)).toBe('유치부 층 계단')
    expect(hpArea(7.4, 7)).toBe('1F 사랑홀 가는 계단')
    const c = { x: 30, y: 40, z: -9 }
    constrainHpCamera(c, 7.4, 7)
    expect(c.x).toBeLessThan(9)
    expect(c.y).toBeLessThanOrEqual(LEVEL.T + 3.6)
    expect(HP_LIGHTS.length).toBeLessThanOrEqual(6)
    for (const f of ['build.ts', 'HpStair.tsx', 'FoyerStairDoor.tsx']) {
      expect(readFileSync(resolve(__dirname, f), 'utf8'), f).not.toMatch(/['"]#[0-9a-fA-F]{6}['"]|castShadow/)
    }
  })

  it('꺾이는 곳은 평평한 쉼 단이 아니라 돌음 계단 (사용자 그림): 기둥을 돌며 한 단씩, 앞뒤 곧은 계단과 이어진다', () => {
    for (const w of Object.values(WINDERS)) {
      const r = 1.0 // 기둥에서 1m 떨어진 원을 따라 돈다
      const ys: number[] = []
      for (let k = 0; k < WIND; k++) {
        const t = ((k + 0.5) * Math.PI) / WIND
        ys.push(hpFloorY(w.pivot[0] + w.from * Math.cos(t) * r, w.pivot[1] - Math.sin(t) * r))
      }
      // 단마다 정확히 한 단 높이씩 (평평한 곳 없음)
      for (let k = 1; k < WIND; k++) expect(ys[k] - ys[k - 1]).toBeCloseTo(w.dir * RISE)
      // 앞 계단 꼭대기 바로 다음 단에서 시작, 다음 계단 첫 단 바로 앞에서 끝
      expect(ys[0]).toBeCloseTo(w.lo + w.dir * RISE)
      expect(ys[WIND - 1]).toBeCloseTo(windEnd(w))
    }
    // 층 높이는 그대로 (곧은 9 + 돌음 6 + 곧은 9 = 24 단)
    expect(LEVEL.M).toBeCloseTo((2 * STEPS + WIND) * RISE)
    expect(LEVEL.T).toBeCloseTo(2 * LEVEL.M)
  })
})
