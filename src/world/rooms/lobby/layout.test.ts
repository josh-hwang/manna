import { describe, expect, it } from 'vitest'
import { CHURCH, CLEARANCE, isWalkable } from '../../../config/church'
import { PALETTE } from '../../palette'
import { pickArrival } from '../../movement'
import { LIGHTS } from './LobbyHall'
import {
  BALCONY_H, B1_N, B1_S, CLOSED_DOORS, COLUMNS, COLUMN_R, DOWN_N, DOWN_S, FOOT_N, FOOT_S, HALL_DOORS, HALL_DOOR_DEG, LOBBY_OBSTACLES,
  MEDALLION, PITS, R, RING_IN, SE_DOOR, SE_LANDING, SPAWN, SPIRALS, SPIRAL_N, SPIRAL_S, UP_N, UP_S, WEST_H, closedSpot,
  constrainLobbyCamera, faceCenter, pitUV, underBalcony,
} from './layout'

const lobby = CHURCH.rooms.lobby
const dist = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1])

const reach = (from: [number, number], to: [number, number]) => {
  const key = (x: number, z: number) => `${x},${z}`
  const q: [number, number][] = [from.map((v) => Math.round(v * 2) / 2) as [number, number]]
  const seen = new Set([key(...q[0])])
  while (q.length) {
    const [x, z] = q.shift()!
    if (dist([x, z], to) < 0.6) return true
    for (const [dx, dz] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) {
      const n: [number, number] = [Math.round((x + dx) * 10) / 10, Math.round((z + dz) * 10) / 10]
      if (seen.has(key(...n)) || !isWalkable(lobby, ...n)) continue
      seen.add(key(...n))
      q.push(n)
    }
  }
  return false
}
/** 문에서 방 가운데 쪽으로 s m 들어온 점 */
const inward = (p: [number, number], s: number): [number, number] => {
  const r = Math.hypot(...p)
  return [p[0] * (1 - s / r), p[1] * (1 - s / r)]
}

describe('1층 로비 — 약도의 둥근 홀', () => {
  it('이름·층·둥근 바닥·문 목록', () => {
    expect(lobby.name).toBe('로비')
    expect(lobby.floorLabel).toBe('1F')
    expect(lobby.shape).toBe('circle')
    expect(lobby.floor).toEqual({ x: 0, z: 0, w: 30, d: 30 })
    const by = (to: string) => lobby.doors.filter((d) => d.to === to)
    expect(by('sanctuary')).toHaveLength(6)
    expect(by('lobby2f').map((d) => d.pair)).toEqual(['lobby-up-n', 'lobby-up-s'])
    expect(by('cafe').map((d) => d.pair)).toEqual(['b1-stair-n', 'b1-stair-s'])
    expect(by('foyer').map((d) => d.pair)).toEqual(['foyer-1f'])
    expect(lobby.doors).toHaveLength(11)
  })

  it('사랑홀 문 6개는 동쪽 호에 0° 대칭', () => {
    expect(HALL_DOOR_DEG).toEqual([-45, -27, -9, 9, 27, 45])
    for (const [x, z] of HALL_DOORS) {
      expect(x).toBeGreaterThan(9)
      expect(HALL_DOORS.some(([x2, z2]) => Math.abs(x2 - x) < 1e-9 && Math.abs(z2 + z) < 1e-9)).toBe(true)
    }
  })

  it('곡선 계단 2개·계단실 2개는 서쪽 호 북서·남서에 z 대칭', () => {
    const pt = (s: typeof SPIRAL_N, r: number, t: number) => {
      const a = s.a0 + (s.a1 - s.a0) * t
      return [r * Math.cos(a), r * Math.sin(a)]
    }
    for (let i = 0; i <= 10; i++)
      for (const r of [SPIRAL_N.rIn, SPIRAL_N.rOut]) {
        const [nx, nz] = pt(SPIRAL_N, r, i / 10)
        const [sx, sz] = pt(SPIRAL_S, r, i / 10)
        expect(sx).toBeCloseTo(nx, 6)
        expect(sz).toBeCloseTo(-nz, 6)
        expect(nx).toBeLessThan(0) // 서쪽
      }
    expect(UP_S[0]).toBeCloseTo(UP_N[0])
    expect(UP_S[1]).toBeCloseTo(-UP_N[1])
    expect(DOWN_S[0]).toBeCloseTo(DOWN_N[0])
    expect(DOWN_S[1]).toBeCloseTo(-DOWN_N[1])
    expect(UP_N[1]).toBeLessThan(0) // 북서
    expect(UP_S[1]).toBeGreaterThan(0) // 남서
  })

  it('모든 문은 걸을 수 있는 점에서 1m 안', () => {
    for (const d of lobby.doors) {
      let best = Infinity
      for (let x = d.at[0] - 1.2; x <= d.at[0] + 1.2; x += 0.05)
        for (let z = d.at[1] - 1.2; z <= d.at[1] + 1.2; z += 0.05)
          if (isWalkable(lobby, x, z)) best = Math.min(best, dist([x, z], d.at))
      expect(best, `${d.to} ${d.at}`).toBeLessThan(1)
    }
  })

  it('사랑홀 문·남동 계단 문: 장애물(+여유)이 반경 1m 밖, 문에서 안쪽으로 1.6→0.9m 직선이 걸을 수 있다', () => {
    for (const at of [...HALL_DOORS, SE_DOOR]) {
      for (const o of LOBBY_OBSTACLES) {
        const nx = Math.max(o.x0 - CLEARANCE, Math.min(o.x1 + CLEARANCE, at[0]))
        const nz = Math.max(o.z0 - CLEARANCE, Math.min(o.z1 + CLEARANCE, at[1]))
        expect(Math.hypot(nx - at[0], nz - at[1]), `${at} vs ${JSON.stringify(o)}`).toBeGreaterThanOrEqual(1)
      }
      for (let s = 1.6; s >= 0.9; s -= 0.05) expect(isWalkable(lobby, ...inward(at, s)), `${at} ${s}`).toBe(true)
    }
  })

  it('곡선 계단 위 걸을 수 있는 곳은 모두 그 계단 위층 문 반경 1m 안 (계단에 선 채 안 올라가는 일 없음)', () => {
    for (const [s, door] of [[SPIRAL_N, UP_N], [SPIRAL_S, UP_S]] as const) {
      let n = 0
      for (let i = 0; i <= 200; i++)
        for (let r = s.rIn; r <= s.rOut + 1e-9; r += 0.05) {
          const a = s.a0 + (s.a1 - s.a0) * (i / 200)
          const p: [number, number] = [r * Math.cos(a), r * Math.sin(a)]
          if (PITS.some((pt) => { const [u, v] = pitUV(pt, ...p); return u >= pt.u0 - 0.31 && Math.abs(v) <= pt.w / 2 + 0.31 })) continue
          if (isWalkable(lobby, ...p)) {
            n++
            expect(dist(p, door), `${p}`).toBeLessThan(1)
          }
        }
      expect(n).toBeGreaterThan(0)
    }
  })

  it('계단실 구멍 위 걸을 수 있는 곳은 모두 그 계단실 문 반경 1m 안', () => {
    for (const [p, door] of [[PITS[0], DOWN_N], [PITS[1], DOWN_S]] as const) {
      let n = 0
      for (let u = p.u0; u <= p.u1; u += 0.05)
        for (let v = -p.w / 2; v <= p.w / 2; v += 0.05) {
          const x = u * Math.cos(p.phi) - v * Math.sin(p.phi)
          const z = u * Math.sin(p.phi) + v * Math.cos(p.phi)
          if (isWalkable(lobby, x, z)) {
            n++
            expect(dist([x, z], door), `${x},${z}`).toBeLessThan(1)
          }
        }
      expect(n).toBeGreaterThan(0)
    }
  })

  it('spawn·도착(landings·arrivals)은 걸을 수 있고 모든 문에서 1.5m 이상', () => {
    const pts = [lobby.spawn, ...Object.values(lobby.arrivals!), ...Object.values(lobby.landings!).map((l) => l.at)]
    for (const p of pts) {
      expect(isWalkable(lobby, ...p), `${p}`).toBe(true)
      for (const d of lobby.doors) expect(dist(p, d.at), `${p} vs ${d.at}`).toBeGreaterThanOrEqual(1.5)
    }
  })

  it('탄 계단 쪽에 도착: 2F 북쪽 계단 → 북서 발치, B1 남서 계단 → 남서 계단실 앞, 남동 계단 → 남동 문 앞', () => {
    expect(pickArrival(lobby, 'lobby2f', 'lobby-up-n').at).toEqual(FOOT_N)
    expect(pickArrival(lobby, 'lobby2f', 'lobby-up-s').at).toEqual(FOOT_S)
    expect(pickArrival(lobby, 'cafe', 'b1-stair-n').at).toEqual(B1_N)
    expect(pickArrival(lobby, 'cafe', 'b1-stair-s').at).toEqual(B1_S)
    expect(pickArrival(lobby, 'foyer', 'foyer-1f').at).toEqual(SE_LANDING)
    expect(pickArrival(lobby, 'lobby2f', 'lobby-up-s').facing).toBeCloseTo(faceCenter(FOOT_S))
    // 사랑홀에서 나오면 동쪽 정문 앞, 서쪽(홀 가운데)을 본다
    const s = pickArrival(lobby, 'sanctuary')
    expect(s.at[0]).toBeGreaterThan(9)
    expect(s.facing).toBeCloseTo(-Math.PI / 2)
  })

  it('입구(spawn)에서 모든 문 앞·준비 중 문 앞까지 걸어갈 수 있다', () => {
    for (const d of lobby.doors) {
      const target = d.to === 'sanctuary' || d.to === 'foyer' ? inward(d.at, 1.4) : d.at
      expect(reach(SPAWN, target), `${d.to} ${d.at}`).toBe(true)
    }
    for (const c of CLOSED_DOORS) expect(reach(SPAWN, closedSpot(c.deg)), c.name).toBe(true)
  })

  it('준비 중 문: 트리니티(서)·강의동 · 두란노홀(북)·꿈아이홀(북동), 앞자리는 걸을 수 있다', () => {
    expect(CLOSED_DOORS.map((c) => c.name)).toEqual(['트리니티', '강의동 · 두란노홀', '꿈아이홀'])
    for (const c of CLOSED_DOORS) expect(isWalkable(lobby, ...closedSpot(c.deg)), c.name).toBe(true)
  })

  it('중앙 원형 무늬 둘레는 걸을 수 있다', () => {
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2
      for (const r of [MEDALLION.r - 0.5, MEDALLION.r, MEDALLION.r + 0.5])
        expect(isWalkable(lobby, MEDALLION.x + Math.cos(a) * r, MEDALLION.z + Math.sin(a) * r)).toBe(true)
    }
  })

  it('기둥은 2층 링 앞선 밑, 시작 화면에서 사랑홀 정문 쪽을 가리지 않는다', () => {
    for (const [x, z] of COLUMNS) expect(underBalcony(x, z)).toBe(true)
    const cam: [number, number] = [SPAWN[0], 13.6]
    for (const [bx, bz] of HALL_DOORS.slice(2, 4)) {
      const [ax, az] = cam
      for (const [cx, cz] of COLUMNS) {
        const t = Math.max(0, Math.min(1, ((cx - ax) * (bx - ax) + (cz - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)))
        expect(Math.hypot(ax + t * (bx - ax) - cx, az + t * (bz - az) - cz)).toBeGreaterThan(COLUMN_R + 0.3)
      }
    }
  })

  it('천장: 가운데 복층 9, 링 밑 4.6 / 카메라 클램프', () => {
    expect(WEST_H).toBe(9)
    expect(BALCONY_H).toBe(4.6)
    expect(underBalcony(0, 0)).toBe(false)
    expect(underBalcony(0, RING_IN + 0.5)).toBe(true)
    const c = { x: 30, y: 20, z: 0 }
    constrainLobbyCamera(c, 12, 0)
    expect(Math.hypot(c.x, c.z)).toBeLessThan(R)
    expect(c.y).toBeLessThan(BALCONY_H)
    const m = { x: 0, y: 20, z: 2 }
    constrainLobbyCamera(m, 0, 0)
    expect(m.y).toBeGreaterThan(BALCONY_H)
    expect(m.y).toBeLessThan(WEST_H)
  })

  it('점광원은 6개 이하, 계단 2개 모두 걸을 수 없는 몸체가 있다', () => {
    expect(LIGHTS.length).toBeLessThanOrEqual(6)
    for (const s of SPIRALS) {
      const a = (s.a0 + s.a1) / 2 + (s.a1 - s.a0) * 0.2
      expect(isWalkable(lobby, 13 * Math.cos(a), 13 * Math.sin(a))).toBe(false)
    }
  })
})

describe('팔레트', () => {
  it('spec 톤 값 고정', () => {
    expect(PALETTE).toMatchObject({
      cream: '#f6efe2', stone: '#ddd5c8', woodLight: '#d9bd92', wood: '#c29a64', dark: '#5a4a3c', light: '#fff3d6',
    })
  })
})
