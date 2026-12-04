import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CHURCH, isWalkable } from '../../../config/church'
import { pickArrival } from '../../movement'
import { BALCONY_TOP, EAST_X, SPIRALS, facadeX, stairAt, underBalcony } from '../lobby/layout'
import {
  CHAIR_BLOCKS, CHAIR_COL_DZ, CHAIR_ROWS_X, COLUMNS_2F, DOWN_N, DOWN_S, GATHER_Z, H, HEAD_N, HEAD_S, HIGH_TABLES_2F, LECTERNS_2F, LIGHTS_2F, LOBBY2F_OBSTACLES,
  SARANG_SIDE_DOORS_2F, SPAWN, STATUE_2F, TV_2F, TV_CABINET_2F, constrainLobby2FCamera, on2F,
} from './layout'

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

describe('2F 로비 — 1F 사랑홀 로비 바로 위, 바닥이 전부 덮인 층', () => {
  it('이름·층·문: 사랑홀 쪽 벽 남북 끝 사랑홀 2 + 그 안쪽 옆벽 출입구 2, 남북 계단 2', () => {
    expect(room.name).toBe('로비')
    expect(room.floorLabel).toBe('2F')
    expect(room.shape).toBeUndefined()
    expect(room.doors.filter((d) => d.to === 'sanctuary2f').map((d) => d.at)).toEqual(SARANG_SIDE_DOORS_2F)
    expect(room.doors.filter((d) => d.to === 'sanctuary2f').map((d) => d.pair)).toEqual(['sarang-2f-side-n', 'sarang-2f-side-s'])
    expect(room.doors.filter((d) => d.to === 'lobby').map((d) => d.pair)).toEqual(['lobby-up-n', 'lobby-up-s'])
    expect(room.doors).toHaveLength(4)
    const [n, so] = SARANG_SIDE_DOORS_2F
    expect(n[0]).toBeCloseTo(EAST_X - 0.8)
    expect(so[0]).toBeCloseTo(n[0])
    expect(so[1]).toBeCloseTo(-n[1])
  })

  it('바닥 높이는 1F 위층 바닥 윗면, 뚫린 곳 없이 유리벽 안쪽 어디나 걸을 수 있다 (계단 자리만 빼고)', () => {
    expect(BALCONY_TOP).toBeCloseTo(6.8)
    expect(H).toBeCloseTo(4.8)
    for (let x = -14; x <= 8; x += 0.25)
      for (let z = -18; z <= 18; z += 0.25) if (isWalkable(room, x, z)) expect(underBalcony(x, z), `${x},${z}`).toBe(true)
    for (let z = -16.9; z <= 16.9; z += 0.5)
      for (let x = facadeX(z) + 0.7; x <= 6.9; x += 0.5) {
        const nearStair = SPIRALS.some((s) => Math.hypot(x - s.cx, z - s.cz) < s.rOut + 0.7)
        const nearThing = LOBBY2F_OBSTACLES.some((o) => x > o.x0 - 0.4 && x < o.x1 + 0.4 && z > o.z0 - 0.4 && z < o.z1 + 0.4)
        if (!nearStair && !nearThing) expect(isWalkable(room, x, z), `${x},${z}`).toBe(true)
      }
    expect(on2F(-3, 0)).toBe(true)
    expect(on2F(5, 0)).toBe(true)
  })

  it('계단 구멍: 아랫부분은 못 걷고(1F 몫), 윗부분 디딤판은 걸어 내려간다 (바닥이 2F 보다 낮다)', () => {
    for (const s of SPIRALS) {
      const low = stairAt(s, 0.3), high = stairAt(s, 0.8)
      expect(isWalkable(room, ...low)).toBe(false)
      expect(isWalkable(room, ...high)).toBe(true)
      expect(room.floorY!(...high)).toBeLessThan(0)
      expect(room.floorY!(...high)).toBeGreaterThan(-BALCONY_TOP)
      // 계단 난간 밖(구멍 가장자리)은 여전히 못 걷는다
      const a = s.a0 + (s.a1 - s.a0) * 0.8
      expect(isWalkable(room, s.cx + Math.cos(a) * 0.9, s.cz + Math.sin(a) * 0.9)).toBe(false)
    }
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

  it('탄 계단 머리에 도착, 사랑홀 입구는 사랑홀 2층 발코니로 이어지고 나오면 그 입구 앞', () => {
    expect(pickArrival(room, 'lobby', 'lobby-up-n').at).toEqual(HEAD_N)
    expect(pickArrival(room, 'lobby', 'lobby-up-s').at).toEqual(HEAD_S)
    const n = pickArrival(room, 'sanctuary2f', 'sarang-2f-side-n').at
    expect(dist(n, SARANG_SIDE_DOORS_2F[0])).toBeLessThan(2.5)
    // 1층 사랑홀 도착은 그대로
    expect(CHURCH.rooms.sanctuary.arrivals).toBeUndefined()
    expect(DOWN_N[1]).toBeLessThan(0)
    expect(DOWN_S[1]).toBeGreaterThan(0)
  })

  it('링이 한 바퀴 이어진다: 북쪽 계단 머리 → 사랑홀 문 양 끝·남쪽 계단·spawn', () => {
    for (const t of [...SARANG_SIDE_DOORS_2F, DOWN_S, SPAWN]) expect(reach(HEAD_N, t), `${t}`).toBe(true)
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

  it('영상 속 2F 가구: 모임 자리는 로비 양쪽 옆(남·북)에 하나씩, TV 와 의자 사이는 사람이 지나다니는 통로', () => {
    expect(room.obstacles).toBe(LOBBY2F_OBSTACLES)
    // 양쪽 옆에 하나씩, 가운데는 비어 있다
    expect(GATHER_Z).toHaveLength(2)
    expect(GATHER_Z[0]).toBeCloseTo(-GATHER_Z[1])
    expect(Math.abs(GATHER_Z[0])).toBeGreaterThan(6)
    for (const b of CHAIR_BLOCKS) expect(b.z0 > 2 || b.z1 < -2).toBe(true)
    // 사랑홀 쪽 벽 가운데 간판 밑에는 세족 조각상 (사용자 요청) — 그 앞까지는 비어 있다
    for (let x = -5; x <= STATUE_2F.x - STATUE_2F.w / 2 - 0.4; x += 0.5) expect(isWalkable(room, x, 0), `가운데 ${x},0`).toBe(true)
    expect(CHAIR_ROWS_X).toHaveLength(4)
    expect(CHAIR_COL_DZ).toHaveLength(8)
    expect(TV_2F.y + TV_2F.h / 2).toBeLessThan(2.4)
    // TV 장 앞 ↔ 맨 앞줄 의자 사이 통로 4m 이상, 그 통로를 따라 걸어 지나갈 수 있다
    const walkway = EAST_X - TV_CABINET_2F.d - (CHAIR_ROWS_X[0] + 0.32)
    expect(walkway).toBeGreaterThan(4)
    const wx = (EAST_X - TV_CABINET_2F.d + CHAIR_ROWS_X[0] + 0.32) / 2
    for (const gz of GATHER_Z) for (let z = gz - 3; z <= gz + 3; z += 0.5) expect(isWalkable(room, wx, z), `통로 ${wx},${z}`).toBe(true)
    for (const b of CHAIR_BLOCKS) expect(isWalkable(room, (b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2)).toBe(false)
    for (const p of [...COLUMNS_2F, ...HIGH_TABLES_2F, ...LECTERNS_2F, [STATUE_2F.x, STATUE_2F.z] as [number, number]]) {
      expect(isWalkable(room, ...p), `${p}`).toBe(false)
      expect(on2F(...p), `${p} 는 2F 바닥 위`).toBe(true)
    }
    expect(isWalkable(room, ...SPAWN)).toBe(true)
    for (const head of [HEAD_N, HEAD_S]) {
      for (const d of SARANG_SIDE_DOORS_2F) expect(reach(head, d), `${head} → ${d}`).toBe(true)
      expect(reach(head, SPAWN)).toBe(true)
    }
  })
})
