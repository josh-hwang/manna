import { describe, expect, it } from 'vitest'
import { CHURCH, CLEARANCE, isWalkable } from '../../../config/church'
import { PALETTE } from '../../palette'
import { pickArrival } from '../../movement'
import { LIGHTS } from './LobbyHall'
import {
  BALCONY_H, B1_S, BULLETIN_BOARDS, CLOSED_DOORS, COLUMNS, COLUMN_R, DOWN_N, DOWN_S, EAST_X, END_Z,  HALL_DOORS, HALL_DOOR_Z,
  LOBBY_OBSTACLES, MEDALLION, PITS, SPAWN, SPIRALS, SPIRAL_N, SPIRAL_S, UP_N, UP_S, WEST_H, closedSpot, constrainLobbyCamera, facadeX,
  BALCONY_TOP, STAIR_SWAP_DOWN, stairAt, underBalcony,
  PLAZA_DOORS,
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

describe('1층 사랑홀 로비 — 약도: 광장 쪽 유리문 ↔ 사랑홀 입구 6', () => {
  it('이름·층·문 목록 (사랑홀 6, 2F 계단 2, B1 커피숍 계단실 2)', () => {
    expect(lobby.name).toBe('로비')
    expect(lobby.floorLabel).toBe('1F')
    expect(lobby.shape).toBeUndefined() // 둥근 홀이 아니다
    const by = (to: string) => lobby.doors.filter((d) => d.to === to)
    expect(by('sanctuary').map((d) => d.at)).toEqual(HALL_DOORS)
    expect(by('lobby2f').map((d) => d.pair)).toEqual(['lobby-up-n', 'lobby-up-s'])
    // 남쪽 계단실 → B1 화평홀 가는 계단 (원형커피숍 갈래 없음)
    expect(by('cafe')).toHaveLength(0)
    expect(by('sarangstair').map((d) => d.pair)).toEqual(['b1-stair-s'])
    expect(by('foyer')).toHaveLength(0)
    // 청동틀 유리문 5곳 → 바깥 광장 (가운데 말고도 들어갈 수 있다)
    expect(by('outside').map((d) => d.pair)).toEqual(PLAZA_DOORS.map((d) => d.pair))
    expect(PLAZA_DOORS.length).toBeGreaterThanOrEqual(5)
    // + 북쪽 끝 '꿈아이홀 · B1 화평홀 계단' 문 → 화평홀 옆 계단실
    expect(by('hpstair').map((d) => d.pair)).toEqual(['lobby-hpstair'])
    expect(lobby.doors).toHaveLength(10 + PLAZA_DOORS.length)
  })

  it('사랑홀 입구 6개는 동쪽 곧은 벽에 0 대칭·5m 간격', () => {
    expect(HALL_DOOR_Z).toEqual([-12.5, -7.5, -2.5, 2.5, 7.5, 12.5])
    for (const [x] of HALL_DOORS) expect(x).toBeCloseTo(EAST_X - 0.8)
  })

  it('사랑홀 로비 좌·우측 계단 옆 게시판 보드 앞은 모두 걸어서 접근 가능하다', () => {
    expect(BULLETIN_BOARDS).toHaveLength(2)
    for (const b of BULLETIN_BOARDS) expect(isWalkable(lobby, ...b.spot), b.id).toBe(true)
    expect(BULLETIN_BOARDS[0].z).toBeLessThan(0)
    expect(BULLETIN_BOARDS[1].z).toBeGreaterThan(0)
  })

  it('서쪽은 광장을 따라 살짝 휜 유리문 줄: 가운데가 로비 쪽으로 나오고 양 끝이 물러난다, 바깥은 걸을 수 없다', () => {
    expect(facadeX(0)).toBeGreaterThan(facadeX(END_Z))
    expect(facadeX(0) - facadeX(END_Z)).toBeLessThan(6) // 둥근 홀이 아니라 살짝
    for (const z of [-15, -5, 0, 5, 15]) {
      expect(isWalkable(lobby, facadeX(z) - 0.5, z)).toBe(false)
      expect(isWalkable(lobby, facadeX(z) + 1.2, z) || Math.abs(z) > 12).toBe(true)
    }
  })

  it('남북 끝 곡선 계단 2개는 z 대칭', () => {
    const pt = (s: typeof SPIRAL_N, r: number, t: number) => {
      const a = s.a0 + (s.a1 - s.a0) * t
      return [s.cx + r * Math.cos(a), s.cz + r * Math.sin(a)]
    }
    for (let i = 0; i <= 10; i++)
      for (const r of [SPIRAL_N.rIn, SPIRAL_N.rOut]) {
        const [nx, nz] = pt(SPIRAL_N, r, i / 10)
        const [sx, sz] = pt(SPIRAL_S, r, i / 10)
        expect(sx).toBeCloseTo(nx, 6)
        expect(sz).toBeCloseTo(-nz, 6)
      }
    expect(UP_S[0]).toBeCloseTo(UP_N[0])
    expect(UP_S[1]).toBeCloseTo(-UP_N[1])
    expect(DOWN_S[1]).toBeCloseTo(-DOWN_N[1])
    expect(UP_N[1]).toBeLessThan(-8)
    expect(UP_S[1]).toBeGreaterThan(8)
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

  it('사랑홀 문: 장애물(+여유)이 반경 1m 밖, 문에서 서쪽으로 1.6→0.9m 직선이 걸을 수 있다', () => {
    for (const at of HALL_DOORS) {
      for (const o of LOBBY_OBSTACLES) {
        const nx = Math.max(o.x0 - CLEARANCE, Math.min(o.x1 + CLEARANCE, at[0]))
        const nz = Math.max(o.z0 - CLEARANCE, Math.min(o.z1 + CLEARANCE, at[1]))
        expect(Math.hypot(nx - at[0], nz - at[1]), `${at} vs ${JSON.stringify(o)}`).toBeGreaterThanOrEqual(1)
      }
      for (let s = 1.6; s >= 0.9; s -= 0.05) expect(isWalkable(lobby, at[0] - s, at[1]), `${at} ${s}`).toBe(true)
    }
  })

  it('곡선 계단은 발치부터 꼭대기까지 걸어 오른다: 디딤판 높이가 단마다 오르고, 꼭대기에 2F 문', () => {
    for (const [s, door] of [[SPIRAL_N, UP_N], [SPIRAL_S, UP_S]] as const) {
      let prev = -1
      for (let i = 0; i <= 40; i++) {
        const p = stairAt(s, i / 40)
        expect(isWalkable(lobby, ...p), `${p}`).toBe(true)
        const y = lobby.floorY!(...p)
        expect(y).toBeGreaterThanOrEqual(prev)
        prev = y
      }
      expect(lobby.floorY!(...stairAt(s, 0.01))).toBeLessThan(0.4)
      expect(prev).toBeCloseTo(BALCONY_TOP)
      expect(dist(door, stairAt(s, 1))).toBeLessThan(0.01)
      // 계단 밖(로비 바닥)은 높이 0, 디딤판 가장자리(난간 쪽)는 막힘
      expect(lobby.floorY!(0, 0)).toBe(0)
      const a = (s.a0 + s.a1) / 2
      for (const r of [s.rIn + 0.1, s.rOut - 0.1]) expect(isWalkable(lobby, s.cx + Math.cos(a) * r, s.cz + Math.sin(a) * r)).toBe(false)
      // 로비 가운데에서 계단 꼭대기까지 걸어서 간다
      expect(reach(lobby.spawn, stairAt(s, 0.95))).toBe(true)
    }
  })

  it('층이 바뀌는 자리는 같은 계단 위 거의 같은 곳 (순간이동처럼 보이지 않게)', () => {
    const up = CHURCH.rooms.lobby2f
    for (const [s, pair] of [[SPIRAL_N, 'lobby-up-n'], [SPIRAL_S, 'lobby-up-s']] as const) {
      // 1F 에서 올라가다 문(꼭대기) 1m 안에 들어서는 곳 ↔ 2F 에 서는 곳
      const into2F = pickArrival(up, 'lobby', pair).at
      expect(dist(into2F, stairAt(s, 1))).toBeLessThan(1.1)
      expect(up.floorY!(...into2F) + BALCONY_TOP).toBeCloseTo(lobby.floorY!(...into2F), 5)
      // 2F 에서 내려오다 문에 들어서는 곳 ↔ 1F 에 서는 곳
      const into1F = pickArrival(lobby, 'lobby2f', pair).at
      const door2F = up.doors.find((d) => d.pair === pair)!.at
      expect(dist(into1F, door2F)).toBeLessThan(1.3)
    }
  })

  it('계단실은 걸어 내려간다: 디딤판이 단마다 낮아지고, 아래 끝에 B1 문', () => {
    expect(PITS).toHaveLength(2) // 북(→ 화평홀 옆 계단실) · 남(→ 사랑홀 계단(남)) — 둘 다 같은 모양
    for (const [p, door] of [[PITS[0], DOWN_N], [PITS[1], DOWN_S]] as const) {
      const s = Math.sign(p.z1)
      let prev = 0
      for (let u = 0; u <= 1.5; u += 0.05) {
        const z = p.z0 + s * u
        expect(isWalkable(lobby, p.x, z), `${z}`).toBe(true)
        const y = lobby.floorY!(p.x, z)
        expect(y).toBeLessThanOrEqual(prev)
        prev = y
      }
      expect(prev).toBeLessThan(-1)
      expect(isWalkable(lobby, ...door)).toBe(true)
      // 계단실 옆 난간 쪽은 막힘
      expect(isWalkable(lobby, p.x + p.w / 2, p.z0 + s * 1)).toBe(false)
    }
  })

  it('spawn·도착(landings·arrivals)은 걸을 수 있고 모든 문에서 1.5m 이상', () => {
    const pts = [lobby.spawn, ...Object.values(lobby.arrivals!), ...Object.values(lobby.landings!).map((l) => l.at)]
    for (const p of pts) {
      expect(isWalkable(lobby, ...p), `${p}`).toBe(true)
      for (const d of lobby.doors) expect(dist(p, d.at), `${p} vs ${d.at}`).toBeGreaterThanOrEqual(1.5)
    }
  })

  it('탄 계단 쪽에 도착: 2F 북쪽 계단 → 북쪽 계단 발치, B1 커피숍 북서 → 북쪽 계단실 앞, 남서 → 남쪽 계단실 앞', () => {
    expect(pickArrival(lobby, 'lobby2f', 'lobby-up-n').at).toEqual(stairAt(SPIRAL_N, STAIR_SWAP_DOWN))
    expect(pickArrival(lobby, 'lobby2f', 'lobby-up-s').at).toEqual(stairAt(SPIRAL_S, STAIR_SWAP_DOWN))
    expect(lobby.landings!['b1-stair-n']).toBeUndefined() // 북쪽 계단실은 지웠다
    expect(pickArrival(lobby, 'sarangstair', 'b1-stair-s').at).toEqual(B1_S)
    // 사랑홀에서 나오면 정문 앞, 유리문 쪽(서)을 본다
    const s = pickArrival(lobby, 'sanctuary')
    expect(s.at[0]).toBeGreaterThan(3)
    expect(s.facing).toBeCloseTo(-Math.PI / 2)
    // 처음엔 유리문 안쪽에서 사랑홀(동)을 본다
    expect(lobby.spawn[0]).toBeLessThan(0)
    expect(lobby.arriveFacing).toBeCloseTo(Math.PI / 2)
  })

  it('입구(spawn)에서 모든 문 앞·준비 중 문 앞까지 걸어갈 수 있다', () => {
    for (const d of lobby.doors) {
      const target: [number, number] = d.to === 'sanctuary' ? [d.at[0] - 1.4, d.at[1]] : d.at
      expect(reach(SPAWN, target), `${d.to} ${d.at}`).toBe(true)
    }
    for (const c of CLOSED_DOORS) {
      expect(isWalkable(lobby, ...closedSpot(c.x)), c.name).toBe(true)
      expect(reach(SPAWN, closedSpot(c.x)), c.name).toBe(true)
    }
    // '강의동 · 두란노홀' 문은 사용자 요청으로 지웠고, '꿈아이홀' 문은 화평홀 옆 계단실로 실제로 열린다
    expect(CLOSED_DOORS.map((c) => c.name)).toEqual([])
    expect(reach(SPAWN, lobby.landings!['lobby-hpstair'].at)).toBe(true)
  })

  it('정문 앞 둥근 무늬 둘레는 걸을 수 있다', () => {
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2
      for (const r of [MEDALLION.r - 0.5, MEDALLION.r])
        expect(isWalkable(lobby, MEDALLION.x + Math.cos(a) * r, MEDALLION.z + Math.sin(a) * r)).toBe(true)
    }
  })

  it('기둥 없음(사용자 요청), 시작 화면에서 사랑홀 문 쪽을 가리지 않는다', () => {
    expect(COLUMNS).toHaveLength(0)
    const cam: [number, number] = [facadeX(0) + 0.4, 0]
    for (const [bx, bz] of HALL_DOORS) {
      const [ax, az] = cam
      for (const [cx, cz] of COLUMNS) {
        const t = Math.max(0, Math.min(1, ((cx - ax) * (bx - ax) + (cz - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)))
        expect(Math.hypot(ax + t * (bx - ax) - cx, az + t * (bz - az) - cz), `${bz} ${cz}`).toBeGreaterThan(COLUMN_R + 0.3)
      }
    }
  })

  it('천장(층고를 높임): 1F 는 어디나 2F 바닥 밑(6m), 건물 천장 11.6 / 카메라 클램프', () => {
    expect(WEST_H).toBe(11.6)
    expect(BALCONY_H).toBe(6)
    for (const [x, z] of [[-4, 0], [5, 0], [-4, -15]] as const) expect(underBalcony(x, z)).toBe(true)
    const c = { x: -30, y: 20, z: 0 }
    constrainLobbyCamera(c, -3, 0)
    expect(c.x).toBeGreaterThan(facadeX(0))
    expect(c.y).toBeLessThan(BALCONY_H)
    const e = { x: 20, y: 20, z: 0 }
    constrainLobbyCamera(e, 6, 0)
    expect(e.x).toBeLessThan(EAST_X)
    expect(e.y).toBeLessThan(BALCONY_H)
  })

  it('점광원은 6개 이하, 계단 2개', () => {
    expect(LIGHTS.length).toBeLessThanOrEqual(6)
    expect(SPIRALS).toHaveLength(2)
  })
})

describe('팔레트', () => {
  it('spec 톤 값 고정', () => {
    expect(PALETTE).toMatchObject({
      cream: '#f6efe2', stone: '#ddd5c8', woodLight: '#d9bd92', wood: '#c29a64', dark: '#5a4a3c', light: '#fff3d6',
    })
  })
})
