import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CHURCH, isWalkable } from '../../../config/church'
import { pickArrival } from '../../movement'
import { BALCONY_TOP, RING_IN, underBalcony } from '../lobby/layout'
import { DOWN_N, DOWN_S, H, HEAD_N, HEAD_S, LIGHTS_2F, SARANG_DOORS_2F, SPAWN, constrainLobby2FCamera, on2F } from './layout'

const room = CHURCH.rooms.lobby2f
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

describe('2F 로비 — 1F 둥근 홀 위 발코니 링', () => {
  it('이름·층·문: 동쪽 양 끝 사랑홀 2, 북서·남서 계단 2', () => {
    expect(room.name).toBe('로비')
    expect(room.floorLabel).toBe('2F')
    expect(room.shape).toBe('circle')
    expect(room.doors.filter((d) => d.to === 'sanctuary').map((d) => d.at)).toEqual(SARANG_DOORS_2F)
    expect(room.doors.filter((d) => d.to === 'lobby').map((d) => d.pair)).toEqual(['lobby-up-n', 'lobby-up-s'])
    expect(room.doors).toHaveLength(4)
    const [ne, se] = SARANG_DOORS_2F
    expect(ne[0]).toBeGreaterThan(9)
    expect(se[0]).toBeCloseTo(ne[0])
    expect(se[1]).toBeCloseTo(-ne[1])
  })

  it('바닥 높이는 1F 링 윗면, 걸을 수 있는 곳은 모두 1F 링 위 (가운데는 뚫림)', () => {
    expect(BALCONY_TOP).toBeCloseTo(5.4)
    expect(H).toBeCloseTo(3.6)
    for (let x = -14; x <= 14; x += 0.25)
      for (let z = -14; z <= 14; z += 0.25) if (isWalkable(room, x, z)) expect(underBalcony(x, z), `${x},${z}`).toBe(true)
    expect(isWalkable(room, 0, 0)).toBe(false)
    expect(isWalkable(room, RING_IN - 1, 0)).toBe(false)
    expect(on2F(11.5, 0)).toBe(true)
  })

  it('계단 구멍 위는 걸을 수 없다', () => {
    const a = (-140 * Math.PI) / 180
    expect(isWalkable(room, 13 * Math.cos(a), 13 * Math.sin(a))).toBe(false)
    expect(isWalkable(room, 13 * Math.cos(a), -13 * Math.sin(a))).toBe(false)
  })

  it('spawn·도착은 걸을 수 있고 모든 문에서 1.5m 이상, 문은 걸을 수 있는 점에서 1m 안', () => {
    for (const p of [room.spawn, HEAD_N, HEAD_S]) {
      expect(isWalkable(room, ...p), `${p}`).toBe(true)
      for (const d of room.doors) expect(dist(p, d.at), `${p} vs ${d.at}`).toBeGreaterThanOrEqual(1.5)
    }
    for (const d of room.doors) {
      let best = Infinity
      for (let x = d.at[0] - 1.2; x <= d.at[0] + 1.2; x += 0.05)
        for (let z = d.at[1] - 1.2; z <= d.at[1] + 1.2; z += 0.05)
          if (isWalkable(room, x, z)) best = Math.min(best, dist([x, z], d.at))
      expect(best, `${d.at}`).toBeLessThan(1)
    }
  })

  it('탄 계단 머리에 도착, 사랑홀 문으로 들어가면 사랑홀 spawn (사랑홀 도착은 그대로)', () => {
    expect(pickArrival(room, 'lobby', 'lobby-up-n').at).toEqual(HEAD_N)
    expect(pickArrival(room, 'lobby', 'lobby-up-s').at).toEqual(HEAD_S)
    const s = CHURCH.rooms.sanctuary
    expect(pickArrival(s, 'lobby2f').at).toEqual(s.spawn)
    expect(s.arrivals).toBeUndefined()
    expect(DOWN_N[1]).toBeLessThan(0)
    expect(DOWN_S[1]).toBeGreaterThan(0)
  })

  it('링이 한 바퀴 이어진다: 북쪽 계단 머리 → 사랑홀 문 양 끝·남쪽 계단·spawn', () => {
    for (const t of [...SARANG_DOORS_2F, DOWN_S, SPAWN]) expect(reach(HEAD_N, t), `${t}`).toBe(true)
  })

  it('점광원 6개 이하, 색은 PALETTE 만, 그림자 없음', () => {
    expect(LIGHTS_2F.length).toBeLessThanOrEqual(6)
    for (const f of ['Lobby2F.tsx', '../lobby/build.ts', '../lobby/LobbyHall.tsx']) {
      const src = readFileSync(resolve(__dirname, f), 'utf8')
      expect(src, f).not.toMatch(/['"]#[0-9a-fA-F]{3,8}['"]/)
      expect(src, f).not.toMatch(/castShadow/)
    }
  })

  it('카메라: 벽 안쪽, 2F 천장 아래, 벽에 막히면 위로', () => {
    const c = { x: 30, y: 20, z: 0 }
    constrainLobby2FCamera(c, 12, 0)
    expect(Math.hypot(c.x, c.z)).toBeLessThan(15)
    expect(c.y).toBeLessThan(H)
    const w = { x: 19, y: 1.5, z: 0 }
    constrainLobby2FCamera(w, 13, 0)
    expect(w.y).toBeGreaterThan(1.5)
  })
})
