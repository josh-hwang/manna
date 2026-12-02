import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CHURCH, isWalkable } from '../../../config/church'
import { pickArrival } from '../../movement'
import { placeLabel, areaOf } from '../../place'
import { facadeX as lobbyFacadeX } from '../lobby/layout'
import {
  CAM_MAX_ABOVE, LOBBY_DOOR, LOBBY_LANDING, MURAL_BUILDING, PARKING, PLAZA, PLAZA_Y, SPAWN, STAIRS, constrainOutsideCamera, outsideFloorY,
} from './layout'

const room = CHURCH.rooms.outside
const lobby = CHURCH.rooms.lobby
const dist = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1])
const reach = (from: [number, number], to: [number, number]) => {
  const key = (x: number, z: number) => `${x},${z}`
  const q: [number, number][] = [from.map((v) => Math.round(v)) as [number, number]]
  const seen = new Set([key(...q[0])])
  while (q.length) {
    const [x, z] = q.shift()!
    if (dist([x, z], to) < 1.2) return true
    for (const [dx, dz] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) {
      const n: [number, number] = [x + dx, z + dz]
      if (seen.has(key(...n)) || !isWalkable(room, ...n)) continue
      seen.add(key(...n))
      q.push(n)
    }
  }
  return false
}

describe('교회 바깥: 지상주차장 → 돌계단 → 광장 → 사랑홀 로비 유리문 (영상)', () => {
  it('HUD: 주차장 <b>1F</b>지상주차장, 계단, 광장', () => {
    expect(placeLabel('outside', 'stand', { area: areaOf('outside', SPAWN) })).toEqual({ tag: '1F', name: '지상주차장' })
    expect(areaOf('outside', [PLAZA.cx, 0])).toBe('사랑홀 앞 광장')
    expect(areaOf('outside', [PLAZA.cx + 6, (STAIRS.z0 + STAIRS.z1) / 2])).toBe('광장 계단')
    expect(areaOf('outside', [PLAZA.cx, (STAIRS.z0 + STAIRS.z1) / 2])).toBe('원형커피숍 가는 길')
  })

  it('바닥 높이: 광장 위, 주차장 0, 계단은 한 단씩 내려간다', () => {
    expect(outsideFloorY(PLAZA.cx, 0)).toBe(PLAZA_Y)
    expect(outsideFloorY(PLAZA.cx, 60)).toBe(0)
    let prev = PLAZA_Y
    for (let z = STAIRS.z0; z <= STAIRS.z1; z += 0.2) {
      const y = outsideFloorY(PLAZA.cx + 6, z)
      expect(y).toBeLessThanOrEqual(prev + 1e-9)
      prev = y
    }
  })

  it('주차장 spawn 에서 계단을 올라 광장을 지나 로비 유리문까지 걸어갈 수 있다', () => {
    expect(isWalkable(room, ...SPAWN)).toBe(true)
    expect(reach(SPAWN, LOBBY_DOOR)).toBe(true)
  })

  it('벽화 건물·광장 둘레 건물 안은 걸을 수 없고, 차는 없는 빈 주차장', () => {
    expect(isWalkable(room, MURAL_BUILDING.x0 + 2, 50)).toBe(false)
    expect(isWalkable(room, PLAZA.cx - PLAZA.r - 1, 0)).toBe(false)
    expect(isWalkable(room, -60, 52)).toBe(true) // 차는 모두 없앴다 (사용자 요청)
    expect(isWalkable(room, PARKING.x0 + 2, 64)).toBe(true)
  })

  it('광장 ↔ 로비 가운데 유리문 짝: 도착 지점·방향, 문 거리 규칙', () => {
    // 유리문 5곳: 양쪽 다 같은 짝 이름, 가운데는 'plaza-lobby'
    expect(lobby.doors.filter((d) => d.to === 'outside').map((d) => d.pair)).toEqual(room.doors.filter((d) => d.to === 'lobby').map((d) => d.pair))
    expect(lobby.doors.filter((d) => d.to === 'outside').map((d) => d.pair)).toContain('plaza-lobby')
    expect(pickArrival(room, 'lobby', 'plaza-lobby').at).toEqual(LOBBY_LANDING)
    const inLobby = pickArrival(lobby, 'outside', 'plaza-lobby')
    expect(inLobby.at[0]).toBeGreaterThan(lobbyFacadeX(0)) // 로비 안 좌표 (이중 유리문만큼 넓힌 로비)
    expect(inLobby.facing).toBeCloseTo(Math.PI / 2)
    for (const p of [room.spawn, LOBBY_LANDING]) {
      expect(isWalkable(room, ...p)).toBe(true)
      for (const d of room.doors) expect(dist(p, d.at)).toBeGreaterThanOrEqual(1.5)
    }
    let best = Infinity
    for (let x = LOBBY_DOOR[0] - 1.2; x <= LOBBY_DOOR[0] + 1.2; x += 0.05)
      for (let z = -1.2; z <= 1.2; z += 0.05) if (isWalkable(room, x, z)) best = Math.min(best, dist([x, z], LOBBY_DOOR))
    expect(best).toBeLessThan(1)
  })

  it('주차장 남쪽 끝 유리문 ↔ 두란노 서점 앞 지상주차장 유리 양문 짝', () => {
    const plaza = CHURCH.rooms.plaza
    expect(room.doors.find((d) => d.to === 'plaza')!.pair).toBe('parking-bookstore')
    expect(plaza.doors.find((d) => d.to === 'outside')!.pair).toBe('parking-bookstore')
    expect(reach(SPAWN, room.doors.find((d) => d.to === 'plaza')!.at)).toBe(true)
  })

  it('카메라는 광장 원·주차장 안, 그 자리 바닥 위, 색은 PALETTE 만, 점광원 없음', () => {
    const c = { x: PLAZA.cx - 60, y: 1, z: 0 }
    constrainOutsideCamera(c, PLAZA.cx, 0)
    expect(Math.hypot(c.x - PLAZA.cx, c.z)).toBeLessThan(PLAZA.r)
    expect(c.y).toBeGreaterThan(PLAZA_Y)
    // ② 본당 안으로 들어간 카메라는 남쪽(벽화) 면 앞으로 밀려 나온다
    const p = { x: 0, y: 30, z: 40 }
    constrainOutsideCamera(p, 0, 70)
    expect(p.z).toBeGreaterThan(MURAL_BUILDING.z1)
    expect(p.y).toBeLessThanOrEqual(CAM_MAX_ABOVE)
    for (const f of ['build.ts', 'Outside.tsx']) {
      const src = readFileSync(resolve(__dirname, f), 'utf8')
      expect(src, f).not.toMatch(/['"]#[0-9a-fA-F]{3,8}['"]|castShadow|pointLight/)
    }
  })
})

import { PLAZA_TREE as TREE_FOR_SPARKLE, SPARKLE_FAR, SPARKLE_NEAR, sparkleLevel } from './layout'
it('광장 트리 반짝임: 멀면 0, 다가가면 커지고, 가까우면 1', () => {
  expect(sparkleLevel(TREE_FOR_SPARKLE.x + SPARKLE_FAR + 1, TREE_FOR_SPARKLE.z)).toBe(0)
  const mid = sparkleLevel(TREE_FOR_SPARKLE.x + (SPARKLE_FAR + SPARKLE_NEAR) / 2, TREE_FOR_SPARKLE.z)
  expect(mid).toBeGreaterThan(0.3)
  expect(mid).toBeLessThan(0.7)
  expect(sparkleLevel(TREE_FOR_SPARKLE.x + SPARKLE_NEAR - 1, TREE_FOR_SPARKLE.z)).toBe(1)
})
