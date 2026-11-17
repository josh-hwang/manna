import { describe, expect, it } from 'vitest'
import { CHURCH, isWalkable } from '../../../config/church'
import {
  CAFE_OBSTACLES, CEIL, COUNTER_SPOT, FLOOR_R, HALL_DOORS, MENTOR_TABLES, QT_TABLES, STAIR_DOOR,
  constrainCafeCamera, doorFront, qtSeats,
} from './layout'

const cafe = CHURCH.rooms.cafe
const dist = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1])

describe('B1 원형커피숍 배치', () => {
  it('방 설정: 이름·층·원형 바닥·spawn·문·arrivals·장애물', () => {
    expect(cafe.name).toBe('원형커피숍')
    expect(cafe.floorLabel).toBe('B1')
    expect(cafe.shape).toBe('circle')
    expect(cafe.floor).toEqual({ x: 0, z: 0, w: 30, d: 30 })
    expect(FLOOR_R).toBe(15)
    expect(cafe.spawn).toEqual([6.5, -9.5])
    expect(cafe.doors).toEqual([{ to: 'lobby', at: [7.9, -11.5] }])
    expect(STAIR_DOOR).toEqual([7.9, -11.5])
    expect(cafe.arrivals).toEqual({ lobby: [6.5, -9.5] })
    expect(cafe.obstacles).toBe(CAFE_OBSTACLES)
  })

  it('spawn·arrivals는 걸을 수 있다', () => {
    expect(isWalkable(cafe, ...cafe.spawn)).toBe(true)
    for (const p of Object.values(cafe.arrivals!)) expect(isWalkable(cafe, ...p)).toBe(true)
  })

  it('계단 문은 원 반지름 14 안쪽이고 spawn에서 계단까지 걸어갈 수 있다', () => {
    expect(Math.hypot(...STAIR_DOOR)).toBeLessThan(14)
    expect(isWalkable(cafe, ...STAIR_DOOR)).toBe(true)
    const [sx, sz] = cafe.spawn
    for (let t = 0; t <= 1; t += 0.05) expect(isWalkable(cafe, sx + (STAIR_DOOR[0] - sx) * t, sz + (STAIR_DOOR[1] - sz) * t)).toBe(true)
  })

  it('QT 테이블 3개·양육 테이블 2개 (id 1·2·3 / 1·2)', () => {
    expect(QT_TABLES.map((t) => t.id)).toEqual([1, 2, 3])
    expect(MENTOR_TABLES.map((t) => t.id)).toEqual([1, 2])
  })

  it('모든 테이블 좌석은 걸을 수 있다 (테이블 자체는 막힘)', () => {
    for (const t of QT_TABLES) {
      expect(isWalkable(cafe, t.x, t.z), `qt ${t.id}`).toBe(false)
      for (const s of qtSeats(t)) expect(isWalkable(cafe, ...s), `qt ${t.id} ${s}`).toBe(true)
    }
    for (const t of MENTOR_TABLES) {
      expect(isWalkable(cafe, t.x, t.z), `mentor ${t.id}`).toBe(false)
      for (const s of t.seats) expect(isWalkable(cafe, ...s), `mentor ${t.id} ${s}`).toBe(true)
    }
  })

  it('양육 좌석 두 개는 테이블을 사이에 두고 1.2–2.0m 떨어져 마주본다', () => {
    for (const t of MENTOR_TABLES) {
      const [a, b] = t.seats
      const d = dist(a, b)
      expect(d).toBeGreaterThanOrEqual(1.2)
      expect(d).toBeLessThanOrEqual(2.0)
      // 테이블 중심이 두 좌석 사이(가운데)에 있다
      expect(dist([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], [t.x, t.z])).toBeLessThan(0.05)
    }
  })

  it('테이블끼리 2m 이상 떨어져 있다', () => {
    const all: [number, number][] = [...QT_TABLES, ...MENTOR_TABLES].map((t) => [t.x, t.z])
    for (let i = 0; i < all.length; i++)
      for (let j = i + 1; j < all.length; j++) expect(dist(all[i], all[j]), `${all[i]} ${all[j]}`).toBeGreaterThanOrEqual(2)
  })

  it('COUNTER_SPOT은 걸을 수 있고 다른 곳의 좌석과 겹치지 않는다', () => {
    expect(isWalkable(cafe, COUNTER_SPOT.x, COUNTER_SPOT.z)).toBe(true)
    const seats = [...QT_TABLES.flatMap(qtSeats), ...MENTOR_TABLES.flatMap((t) => t.seats)]
    for (const s of seats) expect(dist(s, [COUNTER_SPOT.x, COUNTER_SPOT.z])).toBeGreaterThan(1.5)
  })

  it('둘레 문 5개: 도서관·열람실 서쪽, 화평홀 동쪽, 상담실·선교동 북쪽, 지상주차장 남쪽', () => {
    expect(HALL_DOORS.map((d) => d.name).sort()).toEqual(['도서관', '상담실 · 선교동', '열람실', '지상주차장', '화평홀'].sort())
    const d = Object.fromEntries(HALL_DOORS.map((h) => [h.name, h]))
    expect(d['도서관'].x).toBeLessThan(-10)
    expect(d['열람실'].x).toBeLessThan(-10)
    expect(d['도서관'].z).toBeLessThan(d['열람실'].z) // 도서관이 북쪽
    expect(d['화평홀'].x).toBeGreaterThan(10)
    expect(d['상담실 · 선교동'].z).toBeLessThan(-10)
    expect(d['지상주차장'].z).toBeGreaterThan(10)
  })

  it('각 둘레 문 앞 1.2m 지점은 걸을 수 있고, 문은 서로·계단과 겹치지 않는다', () => {
    for (const h of HALL_DOORS) {
      const f = doorFront(h, 1.2)
      expect(dist(f, [h.x, h.z])).toBeCloseTo(1.2)
      expect(Math.hypot(...f)).toBeLessThan(Math.hypot(h.x, h.z))
      expect(isWalkable(cafe, ...f), `${h.name} ${f}`).toBe(true)
      expect(dist([h.x, h.z], STAIR_DOOR)).toBeGreaterThan(4.5)
    }
  })

  it('카메라: 원 벽 안·천장 아래로 붙잡고, 벽에 밀린 만큼 위로 든다', () => {
    const c = { x: 20, y: 2, z: 0 }
    constrainCafeCamera(c, 13, 0)
    expect(Math.hypot(c.x, c.z)).toBeLessThanOrEqual(FLOOR_R - 0.4 + 1e-6)
    expect(c.y).toBeGreaterThan(2)
    expect(c.y).toBeLessThanOrEqual(CEIL.out - 0.35)
    const free = { x: 0, y: 2.5, z: 4 }
    constrainCafeCamera(free, 0, 0)
    expect(free).toEqual({ x: 0, y: 2.5, z: 4 })
  })
})
