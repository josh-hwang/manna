import { describe, expect, it } from 'vitest'
import { CHURCH, isWalkable, type RoomId } from '../../../config/church'
import { doorHit } from '../../movement'
import { STAIRS, SUNKEN_BAND, outsideFloorY } from '../outside/layout'
import {
  CAFE_DOOR, CORRIDOR, FLIGHT1, FLIGHT2, HALL, MID_Y, PASS_LIGHTS, PLAZA_DOOR, TOP_Y, TUNNEL_DOOR, constrainPassCamera, passArea, passFloorY,
} from './layout'

const pass = CHURCH.rooms.cafepass

/** 0.25m 격자로 from 에서 걸어갈 수 있는 칸 (한 걸음 높이 차 0.35 이하) */
function reachable(room: RoomId, from: [number, number]) {
  const r = CHURCH.rooms[room]
  const step = 0.25
  const key = (x: number, z: number) => `${Math.round(x / step)},${Math.round(z / step)}`
  const seen = new Set([key(...from)])
  const q: [number, number][] = [from]
  const fy = (x: number, z: number) => r.floorY?.(x, z) ?? 0
  while (q.length) {
    const [x, z] = q.pop()!
    for (const [dx, dz] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
      const nx = x + dx, nz = z + dz, k = key(nx, nz)
      if (seen.has(k) || !isWalkable(r, nx, nz) || Math.abs(fy(nx, nz) - fy(x, z)) > 0.35) continue
      seen.add(k)
      q.push([nx, nz])
    }
  }
  return (p: [number, number]) => [...seen].some((k) => {
    const [i, j] = k.split(',').map(Number)
    return Math.hypot(i * step - p[0], j * step - p[1]) < 0.9
  })
}

describe('B1 원형커피숍 앞 통로 (영상 IMG_7580)', () => {
  it('방 설정: B1 · 문 3개 (커피숍 · 지상주차장 유리 지붕길 · 사랑홀 앞 광장), 짝 이름이 건너편 방과 같다', () => {
    expect(pass.floorLabel).toBe('B1')
    expect(pass.name).toBe('원형커피숍 앞 통로')
    expect(pass.doors.map((d) => [d.to, d.pair])).toEqual([['cafe', 'cafe-pass'], ['outside', 'pass-parking'], ['outside', 'pass-plaza']])
    for (const d of pass.doors) {
      const other = CHURCH.rooms[d.to]
      expect(other.doors.some((o) => o.to === 'cafepass' && o.pair === d.pair), d.pair).toBe(true)
      expect(other.landings?.[d.pair!], d.pair).toBeDefined()
      expect(pass.landings?.[d.pair!], d.pair).toBeDefined()
    }
  })

  it('도착 자리는 걸을 수 있고 어느 문에도 바로 다시 걸리지 않는다 (이 방과 건너편 방 모두)', () => {
    for (const l of Object.values(pass.landings!)) {
      expect(isWalkable(pass, ...l.at), `${l.at}`).toBe(true)
      expect(doorHit(pass, ...l.at, 1.5)).toBeNull()
    }
    for (const [room, pair] of [['cafe', 'cafe-pass'], ['outside', 'pass-parking'], ['outside', 'pass-plaza']] as const) {
      const r = CHURCH.rooms[room]
      const l = r.landings![pair]
      expect(isWalkable(r, ...l.at), `${room} ${pair}`).toBe(true)
      expect(doorHit(r, ...l.at, 1.5), `${room} ${pair}`).toBeNull()
    }
  })

  it('문은 걸어서 닿는다: 커피숍 문에서 주차장 쪽 문 · 광장 문까지, 바깥 주차장에서 두 문까지 (계단 한 칸 0.35m 이하)', () => {
    const can = reachable('cafepass', pass.landings!['cafe-pass'].at)
    for (const d of [CAFE_DOOR, TUNNEL_DOOR, PLAZA_DOOR]) expect(can(d), `${d}`).toBe(true)
    // 반대쪽 문들도 걸어서 닿는다
    const cafe = CHURCH.rooms.cafe, out = CHURCH.rooms.outside
    expect(reachable('cafe', cafe.spawn)(cafe.doors.find((d) => d.pair === 'cafe-pass')!.at)).toBe(true)
    const fromParking = reachable('outside', out.spawn)
    for (const p of ['pass-parking', 'pass-plaza']) expect(fromParking(out.doors.find((d) => d.pair === p)!.at), p).toBe(true)
  })

  it('높이: 복도 0 → 계단 1 → 쉼 단 → 큰 계단 → 꼭대기 = 바깥 광장 높이, 주차장 쪽 문은 계단 가운데 유리 지붕길 끝', () => {
    expect(passFloorY(0, 8)).toBe(0)
    expect(passFloorY(FLIGHT1.x0 - 0.5, 8)).toBe(MID_Y)
    expect(passFloorY(-10, FLIGHT2.z0 - 1)).toBe(TOP_Y)
    expect(TOP_Y).toBe(outsideFloorY(-40, 0))
    // 큰 계단은 위로 갈수록 (z 가 작을수록) 높다
    let prev = -1
    for (let z = FLIGHT2.z1 + 0.2; z >= FLIGHT2.z0 - 0.2; z -= 0.3) {
      const y = passFloorY(-10, z)
      expect(y).toBeGreaterThanOrEqual(prev)
      prev = y
    }
    // 바깥 문은 계단 한가운데 유리 지붕길 끝 (주차장 높이 0, 광장 아래), 양옆 계단은 그대로 높다
    const parkDoor = CHURCH.rooms.outside.doors.find((d) => d.pair === 'pass-parking')!.at
    expect(parkDoor[0]).toBeCloseTo((STAIRS.x0 + STAIRS.x1) / 2)
    expect(parkDoor[1]).toBeGreaterThan(STAIRS.z0)
    expect(outsideFloorY(...parkDoor)).toBe(0)
    for (const x of [SUNKEN_BAND.x0 - 1, SUNKEN_BAND.x1 + 1]) expect(outsideFloorY(x, parkDoor[1])).toBeGreaterThan(3)
  })

  it('HUD 영역 이름 · 카메라는 복도/계단실 안, 천장 아래 · 점광원 6개 이하', () => {
    expect(passArea(0, 8)).toBe('원형커피숍 앞 통로')
    expect(passArea(-10, 0)).toBe('사랑홀 가는 계단')
    const c = { x: 6, y: 9, z: 8 }
    constrainPassCamera(c, 0, 8)
    expect(c.x).toBeLessThanOrEqual(CORRIDOR.x1)
    expect(c.y).toBeLessThan(3.2)
    const h = { x: -20, y: 30, z: 0 }
    constrainPassCamera(h, -10, 0)
    expect(h.x).toBeGreaterThanOrEqual(HALL.x0)
    expect(h.y).toBeLessThan(10)
    expect(PASS_LIGHTS.length).toBeLessThanOrEqual(6)
  })
})
