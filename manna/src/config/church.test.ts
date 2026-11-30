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
    for (const d of r.doors) {
      expect(CHURCH.rooms[d.to].doors.some((b) => b.to === r.id), `${r.id}→${d.to}`).toBe(true)
    }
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
test('모든 방의 모든 문은 걸어서 닿을 수 있다 (문 반경 1m 안에 걸을 수 있는 지점)', () => {
  // 벽에 붙은 문(로비 사랑홀 문 z=-13.2)은 벽 여유 1m 바깥이라 문 좌표 자체가 아니라 반경 1m 안을 본다
  for (const r of Object.values(CHURCH.rooms))
    for (const d of r.doors) {
      let ok = false
      for (let i = 0; i < 32 && !ok; i++)
        for (const s of [0, 0.4, 0.8])
          if (isWalkable(r, d.at[0] + Math.cos((i / 32) * Math.PI * 2) * s, d.at[1] + Math.sin((i / 32) * Math.PI * 2) * s)) ok = true
      expect(ok, `${r.id} ${d.at}`).toBe(true)
    }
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
  expect(isWalkable(c, 0, 14.5)).toBe(false) // 계단 없는 쪽 벽 가까이
})
test('층 라벨', () => {
  expect(CHURCH.rooms.lobby.floorLabel).toBe('1F')
  expect(CHURCH.rooms.sanctuary.floorLabel).toBe('1F')
  expect(CHURCH.rooms.cafe.floorLabel).toBe('B1')
  expect(CHURCH.rooms.foyer.floorLabel).toBe('B1')
  expect(CHURCH.rooms.plaza.floorLabel).toBe('1F')
  expect(CHURCH.rooms.duranno.floorLabel).toBe('1F')
  expect(CHURCH.rooms.duranno2f.floorLabel).toBe('2F')
  expect(CHURCH.rooms.b2.floorLabel).toBe('B2')
  expect(CHURCH.rooms.dream.floorLabel).toBe('B2')
  expect(CHURCH.rooms.visionA.floorLabel).toBe('B2')
  expect(CHURCH.rooms.visionB.floorLabel).toBe('B2')
  expect(CHURCH.rooms.sharon.floorLabel).toBe('B2')
  expect(CHURCH.rooms.b2parking.floorLabel).toBe('B2')
  expect(CHURCH.rooms.trinity.floorLabel).toBe('B2')
  expect(CHURCH.rooms.zion.floorLabel).toBe('B2')
  expect(CHURCH.rooms.chungseong.floorLabel).toBe('B2')
  expect(CHURCH.rooms.jds.floorLabel).toBe('B2')
})

test('모든 방의 landings 는 걸을 수 있고 그 방 모든 문에서 1.5m 이상, pair 문은 건너편 방에 같은 이름 landing 이 있다', async () => {
  const { CHURCH, isWalkable } = await import('./church')
  for (const r of Object.values(CHURCH.rooms)) {
    for (const [k, l] of Object.entries(r.landings ?? {})) {
      expect(isWalkable(r, ...l.at), `${r.id} ${k}`).toBe(true)
      for (const d of r.doors) expect(Math.hypot(d.at[0] - l.at[0], d.at[1] - l.at[1]), `${r.id} ${k}`).toBeGreaterThanOrEqual(1.5)
    }
    for (const d of r.doors) if (d.pair) expect(CHURCH.rooms[d.to].landings?.[d.pair], `${r.id}→${d.to} ${d.pair}`).toBeDefined()
  }
})
