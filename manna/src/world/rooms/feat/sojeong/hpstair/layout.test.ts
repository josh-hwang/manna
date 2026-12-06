import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CHURCH, isWalkable } from '../../../../../config/church'
import { doorHit } from '../../../../movement'
import { B2_DOOR, FLOORS, FOYER_DOOR, HALVES, HP_LIGHTS, LEVEL, LOBBY_DOOR, RISE, constrainHpCamera, hpArea, hpFloorY, hpLevelsAt } from './layout'

const room = CHURCH.rooms.hpstair

/** 0.2m 격자로 (from, y) 에서 걸어서 to 문(그 층 높이 toY)까지 — 한 걸음 높이 차 0.3 이하, 층이 겹치므로 높이도 따라간다 */
function reach(from: [number, number], fromY: number, to: [number, number], toY: number) {
  const st = 0.2
  const key = (x: number, z: number, y: number) => `${Math.round(x / st)},${Math.round(z / st)},${Math.round(y / RISE)}`
  const seen = new Set([key(...from, fromY)])
  const q: [number, number, number][] = [[...from, fromY]]
  while (q.length) {
    const [x, z, y] = q.pop()!
    if (Math.hypot(x - to[0], z - to[1]) < 0.9 && Math.abs(y - toY) < 0.01) return true
    for (const [dx, dz] of [[st, 0], [-st, 0], [0, st], [0, -st]]) {
      const nx = x + dx, nz = z + dz
      if (!isWalkable(room, nx, nz)) continue
      const ny = hpFloorY(nx, nz, y)
      if (Math.abs(ny - y) > 0.3 || seen.has(key(nx, nz, ny))) continue
      seen.add(key(nx, nz, ny))
      q.push([nx, nz, ny])
    }
  }
  return false
}

describe('화평홀 옆 계단실 (사용자 그림: 두 줄 U자 계단이 층마다 위로 겹친다)', () => {
  it('B1 로비 ↔ 계단실 ↔ 1F 사랑홀 로비 · B2 로비 문 짝 (문마다 그 층 높이)', () => {
    expect(room.floorLabel).toBe('B1')
    expect(room.doors.map((d) => [d.to, d.pair, d.y])).toEqual([
      ['foyer', 'foyer-hpstair', LEVEL.E], ['foyer', 'foyer-hpstair-down', LEVEL.E], ['b2', 'hpstair-b2', LEVEL.D], ['lobby', 'lobby-hpstair', LEVEL.T],
    ])
    expect(CHURCH.rooms.b2.doors.some((d) => d.to === 'hpstair' && d.pair === 'hpstair-b2')).toBe(true)
    expect(CHURCH.rooms.foyer.doors.some((d) => d.to === 'hpstair' && d.pair === 'foyer-hpstair')).toBe(true)
    expect(CHURCH.rooms.lobby.doors.some((d) => d.to === 'hpstair' && d.pair === 'lobby-hpstair')).toBe(true)
  })

  it('B1 에서 유치부 층을 지나 1F 문까지, B2 문까지 — 한 단씩 걸어서 (점프 없이)', () => {
    const L = room.landings!
    expect(reach(L['foyer-hpstair'].at, L['foyer-hpstair'].y!, LOBBY_DOOR, LEVEL.T)).toBe(true)
    expect(reach(L['lobby-hpstair'].at, L['lobby-hpstair'].y!, FOYER_DOOR, LEVEL.E)).toBe(true)
    expect(reach(L['foyer-hpstair-down'].at, L['foyer-hpstair-down'].y!, B2_DOOR, LEVEL.D)).toBe(true)
    expect(reach(L['hpstair-b2'].at, L['hpstair-b2'].y!, FOYER_DOOR, LEVEL.E)).toBe(true)
    // 층 바닥은 그 층 높이 근처에서 그 층으로
    for (const f of FLOORS) expect(hpFloorY(0, 7, f + 0.3)).toBe(f)
    for (const h of HALVES) expect(hpFloorY(0, 0.9, h - 0.3)).toBe(h)
  })

  it('문은 자기 층에서만 열린다 (같은 자리 위아래 층에서는 안 열림)', () => {
    expect(doorHit(room, ...LOBBY_DOOR, 1, LEVEL.T)?.pair).toBe('lobby-hpstair')
    expect(doorHit(room, ...LOBBY_DOOR, 1, LEVEL.E)?.pair).not.toBe('lobby-hpstair')
    expect(doorHit(room, ...B2_DOOR, 1, LEVEL.D)?.pair).toBe('hpstair-b2')
    expect(doorHit(room, ...FOYER_DOOR, 1, LEVEL.M)).toBeNull() // 유치부 층에는 열리는 문이 없다
  })

  it('겹친 층끼리는 반 층 이상 떨어져 있어 헷갈리지 않는다', () => {
    for (let x = -2.6; x <= 2.6; x += 0.4) for (let z = 0.4; z <= 8.4; z += 0.4) {
      const ys = hpLevelsAt(x, z)
      for (let i = 1; i < ys.length; i++) expect(ys[i] - ys[i - 1]).toBeGreaterThanOrEqual(LEVEL.A - 0.01)
    }
  })

  it('HUD 이름 · 카메라는 계단실 안 · 점광원 6개 이하 · 색은 PALETTE 만', () => {
    hpFloorY(0, 7, LEVEL.E)
    expect(hpArea(0, 7)).toBe('B1 화평홀 옆 계단')
    hpFloorY(0, 7, LEVEL.M)
    expect(hpArea(0, 7)).toBe('유치부 층 계단')
    hpFloorY(0, 7, LEVEL.T)
    expect(hpArea(0, 7)).toBe('1F 사랑홀 가는 계단')
    hpFloorY(0, 7, LEVEL.D)
    expect(hpArea(0, 7)).toBe('B2 시온홀 · 충성홀 내려가는 계단')
    const c = { x: 30, y: 40, z: -9 }
    hpFloorY(0, 7, LEVEL.T)
    constrainHpCamera(c, 0, 7)
    expect(c.x).toBeLessThan(3)
    expect(c.y).toBeLessThanOrEqual(LEVEL.T + 3.6)
    expect(HP_LIGHTS.length).toBeLessThanOrEqual(6)
    for (const f of ['build.ts', 'HpStair.tsx', 'FoyerStairDoor.tsx']) {
      expect(readFileSync(resolve(__dirname, f), 'utf8'), f).not.toMatch(/['"]#[0-9a-fA-F]{6}['"]|castShadow/)
    }
  })
})
