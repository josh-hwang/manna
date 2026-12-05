import { describe, expect, it } from 'vitest'
import { CHURCH, isWalkable, type Room } from '../../../config/church'
import { B2_DINERS } from './b2People'
import {
  B2_CLOSED_DOORS, B2_LIGHTS, B2_OBSTACLES, B2_ROOM_DOORS, B2_STAIRS, DINING_TABLES, DINING_WING,
  DREAM_CORE_R, HALF_DOWN_STAIRS, HALF_DROP_Y, NORTH_CORR, b2Area, b2FloorY, constrainB2Camera,
} from './layout'

const b2 = CHURCH.rooms.b2
const dist = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1])

function reach(room: Room, from: [number, number], to: [number, number]) {
  const S = 0.5
  const key = (i: number, j: number) => `${i},${j}`
  const i0 = Math.round(from[0] / S), j0 = Math.round(from[1] / S)
  const q: [number, number][] = [[i0, j0]]
  const seen = new Set([key(i0, j0)])
  while (q.length) {
    const [i, j] = q.shift()!
    if (Math.hypot(i * S - to[0], j * S - to[1]) < 0.8) return true
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n: [number, number] = [i + di, j + dj]
      if (seen.has(key(...n)) || !isWalkable(room, n[0] * S, n[1] * S)) continue
      seen.add(key(...n))
      q.push(n)
    }
  }
  return false
}

describe('B2 식당 · 로비 복도 (지하2층 도면도)', () => {
  it('이름·층·중앙 드림홀 원 안은 걸을 수 없다', () => {
    expect(b2.floorLabel).toBe('B2')
    expect(isWalkable(b2, 0, 0)).toBe(false)
    expect(isWalkable(b2, DREAM_CORE_R - 1, 0)).toBe(false)
    expect(b2.obstacles).toBe(B2_OBSTACLES)
    expect(B2_LIGHTS.length).toBeLessThanOrEqual(6)
  })

  it('모든 문·착지점·준비 중 문 앞·식탁 의자는 걸을 수 있고, 문과 착지점은 1.5m 이상 떨어져 있다', () => {
    for (const d of Object.values(B2_ROOM_DOORS)) {
      expect(isWalkable(b2, ...d.land), d.pair).toBe(true)
      expect(dist(d.at, d.land), d.pair).toBeGreaterThanOrEqual(1.5)
    }
    for (const s of B2_STAIRS) {
      expect(isWalkable(b2, ...s.doorAt), s.pair).toBe(true)
      expect(isWalkable(b2, ...s.landAt), s.pair).toBe(true)
      expect(dist(s.doorAt, s.landAt), s.pair).toBeGreaterThanOrEqual(1.5)
      expect(b2FloorY(...s.doorAt)).toBeGreaterThan(1)
    }
    for (const c of B2_CLOSED_DOORS) expect(isWalkable(b2, ...c.spot), c.name).toBe(true)
    for (const t of DINING_TABLES) {
      expect(isWalkable(b2, t.x, t.z)).toBe(false)
      for (const ch of t.chairs) expect(isWalkable(b2, ...ch), `chair ${ch}`).toBe(true)
    }
  })

  it('원형커피숍 계단에서 드림홀, 학생식당, 가림막 너머 비전홀A/B, 샤론홀, 화장실, 충성·시온·JDS홀, 6시→3시 B2주차장까지 모두 걸어갈 수 있다', () => {
    const start = B2_STAIRS[0].landAt
    for (const d of Object.values(B2_ROOM_DOORS)) expect(reach(b2, start, d.land), d.pair).toBe(true)
    for (const c of B2_CLOSED_DOORS) expect(reach(b2, start, c.spot), c.name).toBe(true)
    expect(reach(b2, start, B2_STAIRS[1].landAt)).toBe(true)
    // 드림홀 6시 방향에서 3시 방향 화장실 → 반층 계단 → B2주차장 남서 출입구 도달 확인
    expect(reach(b2, B2_ROOM_DOORS.dreamS.land, B2_ROOM_DOORS.parkingS.land)).toBe(true)
  })

  it('12시→JDS홀 방향 · 6시(화장실)→3시 B2주차장 방향 모두 반층(y=0 → -1.2) 내려간다', () => {
    // 12시 → JDS홀 방향
    const east = HALF_DOWN_STAIRS.find((s) => s.id === 'east-down')!
    expect(b2FloorY(east.x0 - 0.5, -15.6)).toBe(0)
    expect(b2FloorY((east.x0 + east.x1) / 2, -15.6)).toBeLessThan(0)
    expect(b2FloorY((east.x0 + east.x1) / 2, -15.6)).toBeGreaterThan(HALF_DROP_Y)
    expect(b2FloorY(24, -15.6)).toBe(HALF_DROP_Y)
    // 6시 → 화장실 지나 3시 방향 B2주차장
    const south = HALF_DOWN_STAIRS.find((s) => s.id === 'south-down')!
    expect(b2FloorY(6.2, 20.4)).toBe(0) // 화장실 구간
    expect(b2FloorY((south.x0 + south.x1) / 2, 20.4)).toBeLessThan(0)
    expect(b2FloorY(...B2_ROOM_DOORS.parkingS.land)).toBe(HALF_DROP_Y)
  })

  it('구역 라벨 · 카메라 제한', () => {
    expect(b2Area(-10, -22)).toBe('식당')
    expect(b2Area(-11, -33)).toBe('식당')
    expect(b2Area(-13, -43)).toBe('비전홀 · 샤론홀 복도')
    expect(b2Area(22, -21)).toBe('시온홀 · 충성홀 앞 로비')
    expect(b2Area(38, -15.6)).toBe('JDS홀 앞 로비')
    expect(b2Area(24, -15)).toBe('B2주차장 · JDS · 충성 · 시온홀 복도')
    expect(b2Area(10, 20.4)).toBe('B1 · B2주차장 연결 통로')
    expect(b2Area(-18.5, 0)).toBe('드림홀 로비')
    const cam = { x: 0, y: 10, z: -20 }
    constrainB2Camera(cam, 0, -20)
    expect(cam.y).toBeLessThan(4.0)
    const insideCoreCam = { x: 3, y: 1.5, z: -12 }
    constrainB2Camera(insideCoreCam, 6.8, -15.6)
    expect(Math.hypot(insideCoreCam.x, insideCoreCam.z)).toBeGreaterThanOrEqual(DREAM_CORE_R + 0.34)
    const southArriveCam = { x: 20.4, y: 0.2, z: 20.4 }
    constrainB2Camera(southArriveCam, B2_ROOM_DOORS.parkingS.land[0], B2_ROOM_DOORS.parkingS.land[1])
    expect(southArriveCam.x).toBeLessThanOrEqual(18.66)
    const lowCam = { x: 24, y: -5, z: -15.6 }
    constrainB2Camera(lowCam, 24, -15.6)
    expect(lowCam.y).toBeCloseTo(HALF_DROP_Y + 0.8, 5)
    // 전실 유리문 밖으로 카메라가 빠지지 않음
    const vestCam = { x: 15, y: 0.5, z: -28 }
    constrainB2Camera(vestCam, 22, -21)
    expect(vestCam.x).toBeGreaterThanOrEqual(18.5)
    expect(vestCam.z).toBeGreaterThanOrEqual(-24.3)
  })

  it('식당 우측(가림막 남쪽) VIP홀 · 엘리베이터 2대 · 트리니티 학생식당은 겹치지 않고, 비전홀·샤론홀은 가림막 너머에 있다', () => {
    const eastItems = [
      { name: 'VIP홀', z: B2_CLOSED_DOORS.find((d) => d.name === 'VIP홀')!.doorAt[1], hw: 1.0 },
      { name: 'elevator-1', z: -28.5, hw: 0.95 },
      { name: 'elevator-2', z: -30.7, hw: 0.95 },
      { name: '트리니티 학생식당', z: B2_ROOM_DOORS.trinity.at[1], hw: 1.5 },
    ].sort((a, b) => a.z - b.z)
    for (let i = 1; i < eastItems.length; i++) {
      const gap = eastItems[i].z - eastItems[i - 1].z - (eastItems[i].hw + eastItems[i - 1].hw)
      expect(gap, `${eastItems[i - 1].name} vs ${eastItems[i].name}`).toBeGreaterThan(0.15)
    }
    expect(eastItems[0].z).toBeGreaterThan(DINING_WING.z0)
    expect(B2_ROOM_DOORS.visionB.at[1]).toBeLessThan(NORTH_CORR.z1)
    expect(B2_ROOM_DOORS.sharon.at[1]).toBeLessThan(NORTH_CORR.z1)
    expect(B2_ROOM_DOORS.visionA.at[1]).toBeLessThan(NORTH_CORR.z1)
  })

  it('북쪽 화장실 앞 반계단을 걸어 올라갈 수 있고, 식당 · 엘리베이터 앞 로비 테이블(연달아 붙인 테이블 포함)과 식사하는 8명이 모두 걸을 수 있는 의자 자리에 배치되며 드림홀 외벽 통로가 열려 있다', () => {
    expect(b2FloorY(-13.25, -53.8)).toBe(0)
    expect(b2FloorY(-13.25, -54.5)).toBeCloseTo(0.36)
    expect(b2FloorY(-13.25, -56.1)).toBeCloseTo(1.08)
    expect(DINING_TABLES.length).toBeGreaterThanOrEqual(22)
    expect(DINING_TABLES.some((t) => t.z > -12)).toBe(true)
    expect(isWalkable(b2, -16.2, -5.6)).toBe(true)
    expect(isWalkable(b2, -15.5, -9.2)).toBe(true)
    expect(isWalkable(b2, -11.5, -12.8)).toBe(true)
    expect(B2_DINERS).toHaveLength(8)
    expect(new Set(B2_DINERS.map((d) => d.meal))).toEqual(new Set(['salad', 'bento', 'tray', 'chat']))
    for (const d of B2_DINERS) expect(isWalkable(b2, d.x, d.z)).toBe(true)
  })
})
