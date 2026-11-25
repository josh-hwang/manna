import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CHURCH, isWalkable } from '../../../config/church'
import { pickArrival } from '../../movement'
import { placeLabel } from '../../place'
import { underBalcony } from '../sarang/layout'
import { SARANG_DOORS_2F } from '../lobby2f/layout'
import { DOOR_N, DOOR_S, LAND_N, LAND_S, constrainSarang2FCamera } from './layout'

const room = CHURCH.rooms.sanctuary2f
const dist = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1])

const reach = (from: [number, number], to: [number, number]) => {
  const key = (x: number, z: number) => `${x},${z}`
  const q: [number, number][] = [from.map((v) => Math.round(v * 2) / 2) as [number, number]]
  const seen = new Set([key(...q[0])])
  while (q.length) {
    const [x, z] = q.shift()!
    if (dist([x, z], to) < 0.8) return true
    for (const [dx, dz] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) {
      const n: [number, number] = [Math.round((x + dx) * 10) / 10, Math.round((z + dz) * 10) / 10]
      if (seen.has(key(...n)) || !isWalkable(room, ...n)) continue
      seen.add(key(...n))
      q.push(n)
    }
  }
  return false
}

describe('사랑홀 2층 (뒤·옆 발코니)', () => {
  it('HUD <b>2F</b>사랑홀, 문 2개 → 2F 로비 남북 끝 입구와 같은 pair', () => {
    expect(placeLabel('sanctuary2f', 'stand')).toEqual({ tag: '2F', name: '사랑홀' })
    expect(room.doors).toEqual([
      { to: 'lobby2f', at: DOOR_N, pair: 'sarang-2f-n' },
      { to: 'lobby2f', at: DOOR_S, pair: 'sarang-2f-s' },
    ])
    // 로비 북쪽 끝(z-) 입구 = 사랑홀 왼쪽(x-)
    expect(SARANG_DOORS_2F[0][1]).toBeLessThan(0)
    expect(DOOR_N[0]).toBeLessThan(0)
  })

  it('걸을 수 있는 곳은 모두 1층에서 발코니 밑 (회중석 위 뚫린 곳은 걸을 수 없다)', () => {
    for (let x = -23; x <= 23; x += 0.5)
      for (let z = -12; z <= 31; z += 0.5) if (isWalkable(room, x, z)) expect(underBalcony(x, z), `${x},${z}`).toBe(true)
    expect(isWalkable(room, 0, 5)).toBe(false)
    expect(isWalkable(room, 0, 25)).toBe(true)
    expect(isWalkable(room, -21, 5)).toBe(true)
  })

  it('도착은 걸을 수 있고 문에서 1.5m 이상, 문은 걸을 수 있는 곳에서 1m 안, 강단을 본다', () => {
    for (const p of [room.spawn, LAND_N, LAND_S]) {
      expect(isWalkable(room, ...p), `${p}`).toBe(true)
      for (const d of room.doors) expect(dist(p, d.at)).toBeGreaterThanOrEqual(1.5)
    }
    for (const d of room.doors) expect(isWalkable(room, ...d.at), `${d.at}`).toBe(true)
    const a = pickArrival(room, 'lobby2f', 'sarang-2f-n')
    expect(a.at).toEqual(LAND_N)
    expect(a.facing).toBeCloseTo(Math.PI)
  })

  it('뒤 발코니에서 양옆 발코니까지 이어진다', () => {
    expect(reach(LAND_N, LAND_S)).toBe(true)
    expect(reach(LAND_N, [-21, 0])).toBe(true)
    expect(reach(LAND_S, [21, 0])).toBe(true)
  })

  it('카메라는 벽 안·천장 아래, 색 글자·그림자 없음', () => {
    const c = { x: 40, y: 40, z: 40 }
    constrainSarang2FCamera(c, 0, 25)
    expect(c.x).toBeLessThan(24)
    expect(c.z).toBeLessThan(32)
    expect(c.y).toBeLessThan(11)
    const src = readFileSync(resolve(__dirname, 'Sarang2F.tsx'), 'utf8')
    expect(src).not.toMatch(/['"]#[0-9a-fA-F]{3,8}['"]|castShadow/)
  })
})
