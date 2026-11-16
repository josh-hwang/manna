import { expect, test } from 'vitest'
import { CHURCH, isWalkable, type Room } from './church'

test('spawn은 모든 방에서 걸을 수 있다', () => {
  for (const r of Object.values(CHURCH.rooms)) expect(isWalkable(r, ...r.spawn)).toBe(true)
})
test('바닥 밖은 걸을 수 없다', () => {
  const r = CHURCH.rooms.lobby
  expect(isWalkable(r, r.floor.x + r.floor.w, r.floor.z)).toBe(false)
})
test('문은 서로를 가리킨다', () => {
  for (const r of Object.values(CHURCH.rooms))
    for (const d of r.doors)
      expect(CHURCH.rooms[d.to].doors.some((b) => b.to === r.id)).toBe(true)
})

const boxed: Room = {
  id: 'lobby',
  name: 'test',
  floorLabel: '1F',
  floor: { x: 0, z: 0, w: 12, d: 12 },
  spawn: [0, 3],
  doors: [],
  obstacles: [{ x0: -1, x1: 1, z0: -1, z1: 1 }],
}

test('장애물 안은 걸을 수 없다', () => {
  expect(isWalkable(boxed, 0, 0)).toBe(false)
})
test('장애물 0.3m 여유 안쪽도 막힌다', () => {
  expect(isWalkable(boxed, 1.2, 0)).toBe(false)
  expect(isWalkable(boxed, 1.4, 0)).toBe(true)
})
test('모든 방의 모든 문 좌표는 걸을 수 있다', () => {
  for (const r of Object.values(CHURCH.rooms))
    for (const d of r.doors) expect(isWalkable(r, ...d.at)).toBe(true)
})
test('spawn은 장애물과 겹치지 않는다', () => {
  for (const r of Object.values(CHURCH.rooms))
    for (const o of r.obstacles ?? [])
      expect(r.spawn[0] > o.x0 - 0.3 && r.spawn[0] < o.x1 + 0.3 && r.spawn[1] > o.z0 - 0.3 && r.spawn[1] < o.z1 + 0.3).toBe(false)
})

test('모든 방의 spawn과 arrivals는 걸을 수 있고 문에서 1.5m 이상 떨어져 있다', () => {
  for (const r of Object.values(CHURCH.rooms)) {
    const pts: [number, number][] = [r.spawn, ...Object.values(r.arrivals ?? {})]
    for (const p of pts) {
      expect(isWalkable(r, ...p), `${r.id} ${p}`).toBe(true)
      for (const d of r.doors) expect(Math.hypot(d.at[0] - p[0], d.at[1] - p[1]), `${r.id} ${p}`).toBeGreaterThanOrEqual(1.5)
    }
  }
})
test('원형 방: 반지름-1 안쪽만 걸을 수 있다', () => {
  const c = CHURCH.rooms.cafe
  expect(c.shape).toBe('circle')
  expect(isWalkable(c, 14.5, 0)).toBe(false)
  expect(isWalkable(c, 13.5, 0)).toBe(true)
  expect(isWalkable(c, 10.5, 10.5)).toBe(false)
})
test('층 라벨', () => {
  expect(CHURCH.rooms.lobby.floorLabel).toBe('1F')
  expect(CHURCH.rooms.sanctuary.floorLabel).toBe('1F')
  expect(CHURCH.rooms.cafe.floorLabel).toBe('B1')
})
