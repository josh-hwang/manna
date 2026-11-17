import { describe, expect, it } from 'vitest'
import { CHURCH, CLEARANCE, isWalkable } from '../../../config/church'
import { PALETTE } from '../../palette'
import { BALCONY, BALCONY_H, BALCONY_TOP, COLUMNS, COLUMN_R, DOWN, LOBBY_OBSTACLES, MEDALLION, SPIRAL, WEST_H, constrainLobbyCamera, underBalcony } from './layout'

const lobby = CHURCH.rooms.lobby

describe('1층 로비 배치', () => {
  it('바닥·이름·층·문·spawn·arrivals', () => {
    expect(lobby.name).toBe('로비')
    expect(lobby.floorLabel).toBe('1F')
    expect(lobby.floor).toEqual({ x: 0, z: 0, w: 36, d: 28 })
    expect(lobby.doors).toEqual([
      { to: 'sanctuary', at: [-10, -13.2] },
      { to: 'sanctuary', at: [0, -13.2] },
      { to: 'sanctuary', at: [10, -13.2] },
      { to: 'cafe', at: [15.2, 2] },
    ])
    expect(lobby.spawn).toEqual([-8, 9])
    expect(lobby.arrivals).toEqual({ sanctuary: [0, -10.2], cafe: [12.6, 2] })
    expect(lobby.obstacles).toBe(LOBBY_OBSTACLES)
  })

  it('spawn과 arrivals는 걸을 수 있다', () => {
    expect(isWalkable(lobby, ...lobby.spawn)).toBe(true)
    for (const p of Object.values(lobby.arrivals!)) expect(isWalkable(lobby, ...p), `${p}`).toBe(true)
  })

  it('각 문 앞 1.6m 안쪽 지점은 걸을 수 있다 (문 쪽에서 방 가운데 방향)', () => {
    for (const d of lobby.doors) {
      const [x, z] = d.at
      const dx = lobby.floor.x - x, dz = lobby.floor.z - z
      // 사랑홀 문은 남쪽(+z)으로, 계단 문은 서쪽(-x)으로 1.6m
      const p: [number, number] = Math.abs(dz) > Math.abs(dx) ? [x, z + Math.sign(dz) * 1.6] : [x + Math.sign(dx) * 1.6, z]
      expect(isWalkable(lobby, ...p), `${d.to} ${d.at} → ${p}`).toBe(true)
    }
  })

  it('문 앞에서 문 반경 1m 안까지 실제로 걸어 들어갈 수 있다', () => {
    for (const d of lobby.doors) {
      const [x, z] = d.at
      const toward: [number, number] = d.to === 'cafe' ? [-1, 0] : [0, 1]
      // 문에서 1.6m → 0.9m 까지 직선이 모두 걸을 수 있다 (0.9m 지점은 문 반경 1m 안)
      for (let s = 1.6; s >= 0.9; s -= 0.05) {
        const p: [number, number] = [x + toward[0] * s, z + toward[1] * s]
        expect(isWalkable(lobby, ...p), `${d.at} ${p}`).toBe(true)
      }
    }
  })

  it('어떤 장애물(+여유)도 사랑홀 문 지점 반경 1m와 겹치지 않는다', () => {
    for (const d of lobby.doors.filter((d) => d.to === 'sanctuary'))
      for (const o of LOBBY_OBSTACLES) {
        const nx = Math.max(o.x0 - CLEARANCE, Math.min(o.x1 + CLEARANCE, d.at[0]))
        const nz = Math.max(o.z0 - CLEARANCE, Math.min(o.z1 + CLEARANCE, d.at[1]))
        const dist = Math.hypot(nx - d.at[0], nz - d.at[1])
        expect(dist, `${d.at} vs ${JSON.stringify(o)}`).toBeGreaterThanOrEqual(1)
      }
  })

  it('계단실 구멍 위 걸을 수 있는 곳은 모두 계단 문 반경 1m 안 (문이 안 열린 채 구멍 위에 설 수 없다)', () => {
    const door = lobby.doors.find((d) => d.to === 'cafe')!.at
    let n = 0
    for (let x = DOWN.x0; x <= DOWN.x1; x += 0.05)
      for (let z = DOWN.z0; z <= DOWN.z1; z += 0.05)
        if (isWalkable(lobby, x, z)) {
          n++
          expect(Math.hypot(x - door[0], z - door[1]), `${x},${z}`).toBeLessThan(1)
        }
    expect(n).toBeGreaterThan(0)
  })

  it('올라가는 곡선 계단 꼭대기는 2층 발코니 높이·앞선(z=3)에 닿는다', () => {
    const topOuterZ = SPIRAL.cz + Math.sin(SPIRAL.a1) * SPIRAL.rOut
    expect(topOuterZ).toBeCloseTo(BALCONY.z, 5)
    const topX = SPIRAL.cx + Math.cos(SPIRAL.a1) * SPIRAL.rOut
    expect(underBalcony(topX, BALCONY.z - 0.01)).toBe(true)
    expect(BALCONY_TOP).toBeCloseTo(5.4)
  })

  it('시작 화면(회전문 안쪽에서 북쪽을 봄)에서 기둥이 사랑홀 문 3개 쪽 시야를 가리지 않는다', () => {
    const cam: [number, number] = [lobby.spawn[0], 13.6]
    for (const dx of [-10, 0, 10]) {
      // 카메라→문 직선과 기둥 중심 거리
      const [ax, az] = cam, bx = dx, bz = -14
      for (const [cx, cz] of COLUMNS) {
        const t = Math.max(0, Math.min(1, ((cx - ax) * (bx - ax) + (cz - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)))
        const d = Math.hypot(ax + t * (bx - ax) - cx, az + t * (bz - az) - cz)
        expect(d, `door ${dx} column ${cx},${cz}`).toBeGreaterThan(COLUMN_R + 0.3)
      }
    }
  })

  it('중앙 원형 무늬(지름 ~7m) 둘레는 걸을 수 있다', () => {
    expect(MEDALLION.r * 2).toBeGreaterThanOrEqual(6.5)
    expect(MEDALLION.r * 2).toBeLessThanOrEqual(7.5)
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2
      for (const r of [MEDALLION.r - 0.5, MEDALLION.r, MEDALLION.r + 0.5]) {
        const p: [number, number] = [MEDALLION.x + Math.cos(a) * r, MEDALLION.z + Math.sin(a) * r]
        expect(isWalkable(lobby, ...p), `${p}`).toBe(true)
      }
    }
  })

  it('필수 장애물이 있다: 안내 테이블 2·나무 장 4·원기둥 4+·의자 줄·계단', () => {
    expect(LOBBY_OBSTACLES.length).toBeGreaterThanOrEqual(2 + 4 + 4 + 1 + 1)
    // 정문 양옆 안내 테이블
    expect(isWalkable(lobby, -3.2, -10)).toBe(false)
    expect(isWalkable(lobby, 3.2, -10)).toBe(false)
    // 계단 몸체
    expect(isWalkable(lobby, 13, 7.5)).toBe(false)
  })

  it('spawn(회전문 안쪽)에서 사랑홀 정문 앞과 계단 앞까지 열린 길이 있다', () => {
    const reach = (from: [number, number], to: [number, number]) => {
      // 0.5m 격자 BFS
      const key = (x: number, z: number) => `${x},${z}`
      const q: [number, number][] = [from]
      const seen = new Set([key(...from)])
      while (q.length) {
        const [x, z] = q.shift()!
        if (Math.hypot(x - to[0], z - to[1]) < 0.6) return true
        for (const [dx, dz] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) {
          const n: [number, number] = [Math.round((x + dx) * 10) / 10, Math.round((z + dz) * 10) / 10]
          if (seen.has(key(...n)) || !isWalkable(lobby, ...n)) continue
          seen.add(key(...n))
          q.push(n)
        }
      }
      return false
    }
    expect(reach(lobby.spawn, [0, -11.5])).toBe(true)
    expect(reach(lobby.spawn, [-10, -11.5])).toBe(true)
    expect(reach(lobby.spawn, [10, -11.5])).toBe(true)
    expect(reach(lobby.spawn, [12.5, 2])).toBe(true)
  })

  it('천장: 서쪽 복층 9, 동쪽 발코니 밑 4.6', () => {
    expect(WEST_H).toBe(9)
    expect(BALCONY_H).toBe(4.6)
    expect(underBalcony(-10, 0)).toBe(false)
    expect(underBalcony(10, -8)).toBe(true)
  })

  it('카메라: 벽에 막히면 뒤로 못 간 만큼 위로 올라가 내 캐릭터에 붙지 않는다', () => {
    // 서쪽 벽 앞 (-16, 0) 에서 카메라가 벽 밖 (-21.4) 으로 밀리면 벽 안쪽으로 오되 더 높이
    const c = { x: -21.4, y: 2.8, z: 0 }
    constrainLobbyCamera(c, -16, 0)
    expect(c.x).toBeGreaterThan(-18)
    expect(c.y).toBeGreaterThan(4.5)
    expect(c.y).toBeLessThan(WEST_H)
  })

  it('카메라: 벽 안쪽, 발코니 밑이면 4.6 아래, 복층이면 9 아래', () => {
    const c = { x: 30, y: 20, z: 30 }
    constrainLobbyCamera(c, -10, 5)
    expect(c.x).toBeLessThan(18)
    expect(c.z).toBeLessThanOrEqual(14 - 0.4)
    const n = { x: 0, y: 3, z: -30 }
    constrainLobbyCamera(n, 0, -10)
    expect(n.z).toBeGreaterThan(-14)
    const w = { x: -10, y: 20, z: 5 }
    constrainLobbyCamera(w, -10, 3)
    expect(w.y).toBeGreaterThan(BALCONY_H)
    expect(w.y).toBeLessThan(WEST_H)
    const e = { x: 10, y: 20, z: -8 }
    constrainLobbyCamera(e, 10, -10)
    expect(e.y).toBeLessThan(BALCONY_H)
  })
})

describe('팔레트', () => {
  it('spec 톤 값 고정', () => {
    expect(PALETTE).toMatchObject({
      cream: '#f6efe2', stone: '#ddd5c8', woodLight: '#d9bd92', wood: '#c29a64', dark: '#5a4a3c', light: '#fff3d6',
    })
  })
})
