import { describe, expect, it } from 'vitest'
import { CHURCH, isWalkable, type Room } from '../../../config/church'
import { BACK_DOORS, BACK_DOOR_X, SIDE_STAIR, sarangFloorY, BACK_WALL_Z, PEW_BACK_Z, SARANG_OBSTACLES, SCREEN_ANCHOR, SCREEN_SPOT, SEATED_CAMERA, SEAT_SPOT, constrainSarangCamera, BAL, STAGE_H, STAGE_STAIR, STAGE_STAIR_Z1 } from './layout'

describe('강단 (사용자 요청): 더 높게, 오르는 계단은 가운데가 아니라 앞 양쪽 끝', () => {
  it('강단 높이는 1.6m (예전 1.1m 보다 높다)', () => {
    expect(STAGE_H).toBe(1.6)
  })
  it('가운데 강단 앞은 걸을 수 있고, 양쪽 끝 계단으로 강단 위까지 한 단씩 오른다 (사용자 요청)', () => {
    const room = CHURCH.rooms.sanctuary
    expect(isWalkable(room, 0, 0.6)).toBe(true)
    // 강단 앞 가장자리는 막혀 바로 오르내릴 수 없다
    expect(isWalkable(room, 0, -1.5)).toBe(false)
    for (const s of [-1, 1]) {
      const x = (s * (STAGE_STAIR.x0 + STAGE_STAIR.x1)) / 2
      let prev = 0
      for (let z = STAGE_STAIR_Z1 + 0.5; z >= -2.6; z -= 0.1) {
        expect(isWalkable(room, x, z), `${x},${z}`).toBe(true)
        const y = sarangFloorY(x, z)
        expect(y - prev).toBeLessThanOrEqual(0.3)
        prev = y
      }
      expect(prev).toBe(STAGE_H)
    }
    // 강단 위 앞쪽은 걸어 다닌다
    expect(isWalkable(room, 4, -2.4)).toBe(true) // (가운데 x 0 에는 목사님이 서 있다)
    expect(sarangFloorY(4, -2.4)).toBe(STAGE_H)
    expect(STAGE_STAIR.x0).toBeGreaterThan(12)
    expect(STAGE_STAIR.x1).toBeLessThanOrEqual(18)
  })
})

const hall = CHURCH.rooms.sanctuary
const reachRoom = (room: Room, from: [number, number], to: [number, number]) => {
  const key = (x: number, z: number) => `${x},${z}`
  const q: [number, number][] = [from.map((v) => Math.round(v * 2) / 2) as [number, number]]
  const seen = new Set([key(...q[0])])
  while (q.length) {
    const [x, z] = q.shift()!
    if (Math.hypot(x - to[0], z - to[1]) < 0.8) return true
    for (const [dx, dz] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) {
      const n: [number, number] = [Math.round((x + dx) * 10) / 10, Math.round((z + dz) * 10) / 10]
      if (seen.has(key(...n)) || !isWalkable(room, ...n)) continue
      seen.add(key(...n))
      q.push(n)
    }
  }
  return false
}
const reachHall = (from: [number, number], to: [number, number]) => reachRoom(hall, from, to)

describe('사랑홀 배치', () => {
  it('sanctuary는 사랑홀 치수를 쓴다', () => {
    expect(hall.name).toBe('사랑홀')
    expect(hall.floor).toEqual({ x: 0, z: 9.05, w: 54.9, d: 44.7 })
    expect(hall.spawn).toEqual([0, 26])
    expect(hall.doors.filter((d) => d.to === 'lobby')).toEqual(BACK_DOORS.map((at) => ({ to: 'lobby', at })))
    expect(hall.doors.filter((d) => d.to === 'sanctuary2f').map((d) => d.pair)).toEqual(['sarang-stair-l', 'sarang-stair-r'])
    expect(hall.obstacles).toEqual(expect.arrayContaining(SARANG_OBSTACLES)) // + 강단 가운데 목사님 (feat/sojeong/npc)
  })
  it('맨 뒤 의자와 뒷벽 사이 가로 통로: 두 사람이 나란히 지나가고, 뒷벽 금색 문 4곳 모두 걸어가서 나간다', () => {
    // 걷는 폭 (의자 뒷면 + 여유 0.3 ~ 바닥 끝) 이 2m 넘게
    let z0 = PEW_BACK_Z, z1 = PEW_BACK_Z
    for (let z = PEW_BACK_Z; z < BACK_WALL_Z; z += 0.05) if (isWalkable(hall, -4, z)) { if (z0 === PEW_BACK_Z) z0 = z; z1 = z }
    expect(z1 - z0).toBeGreaterThan(2)
    // 통로를 따라 왼쪽 끝 문 → 오른쪽 끝 문까지 막힘 없이
    const zw = (z0 + z1) / 2
    for (let x = BACK_DOOR_X[0]; x <= BACK_DOOR_X[3]; x += 0.1) {
      if (Math.abs(x) > 18.6 && Math.abs(x) < 19.7) continue // 측면 통로 놋쇠 난간 기둥 자리 (문은 그 안쪽)
      expect(isWalkable(hall, x, zw), `${x.toFixed(1)},${zw.toFixed(2)}`).toBe(true)
    }
    // 금색 문마다 문 지점에 서면 로비로
    for (const x of BACK_DOOR_X) {
      expect(isWalkable(hall, x, 30.4)).toBe(true)
      expect(hall.doors.some((d) => d.at[0] === x)).toBe(true)
    }
    // 처음 서는 자리(가운데 통로)에서 뒤 통로로
    for (let z = hall.spawn[1]; z <= zw; z += 0.1) expect(isWalkable(hall, 0, z)).toBe(true)
  })
  it('뒤 가로 통로는 양옆 측면 통로와 터 있다 (놋쇠 난간·칸막이는 마지막 의자 줄까지만)', () => {
    const zw = (PEW_BACK_Z + 30.4) / 2 + 0.3
    for (let x = -22; x <= 22; x += 0.1) expect(isWalkable(hall, x, zw), `${x.toFixed(1)},${zw.toFixed(2)}`).toBe(true)
  })
  it('SCREEN_SPOT(설교 선택)은 큰 왼쪽 스크린 아래이고, 가로 통로에서 걸어갈 수 있다', () => {
    expect(Math.abs(SCREEN_SPOT.x - SCREEN_ANCHOR.position[0])).toBeLessThan(2)
    // 가로 통로 → 왼쪽 세로 통로(x=-9) → 강단 앞 통로(z=0.8) → SCREEN_SPOT
    const path: [number, number][] = []
    for (let z = 13.5; z >= 0.8; z -= 0.1) path.push([-9, z])
    for (let x = -9; x >= SCREEN_SPOT.x; x -= 0.1) path.push([x, 0.8])
    for (const [x, z] of path) expect(isWalkable(hall, x, z), `${x},${z}`).toBe(true)
  })

  it('spawn·문·SEAT_SPOT은 걸을 수 있다', () => {
    expect(isWalkable(hall, ...hall.spawn)).toBe(true)
    for (const d of hall.doors) expect(isWalkable(hall, ...d.at)).toBe(true)
    expect(SEAT_SPOT).toEqual({ x: 0, z: 13.5 })
    expect(isWalkable(hall, SEAT_SPOT.x, SEAT_SPOT.z)).toBe(true)
  })
  it('장의자 섹션·기둥·강단은 막혀 있다', () => {
    expect(isWalkable(hall, 4.5, 20)).toBe(false)
    expect(isWalkable(hall, -4.5, 6)).toBe(false)
    expect(isWalkable(hall, -14, 18)).toBe(false)
    expect(isWalkable(hall, 0, -5)).toBe(false)
    // 흰 계단(옆 발코니 자리)은 디딤판으로 걸어 오르고, 회중석 쪽 난간은 넘지 못한다
    expect(isWalkable(hall, SIDE_STAIR.walkX, 3)).toBe(true)
    expect(isWalkable(hall, SIDE_STAIR.x - SIDE_STAIR.w / 2, 3)).toBe(false)
  })
  it('가운데 통로와 가로 통로는 걸을 수 있다', () => {
    for (let z = 1; z <= 29.6; z += 0.5) expect(isWalkable(hall, 0, z)).toBe(true)
    expect(isWalkable(hall, 4.5, 13.6)).toBe(true)
    expect(isWalkable(hall, -9, 20)).toBe(true) // 섹션 사이 통로
  })
  it('스크린 앵커는 강단 왼쪽 큰 LED 스크린', () => {
    expect(SCREEN_ANCHOR).toEqual({ position: [-13.2, 7.4, -12.4], width: 7.2, height: 4.2 }) // 성가대 머리 위로 올렸다 (사용자 요청)
  })
  it('앉은 시점은 레퍼런스 seat 카메라', () => {
    expect(SEATED_CAMERA.position).toEqual([-0.4, 1.75, 10.6])
    expect(SEATED_CAMERA.lookAt).toEqual([-0.4, 8.75, -9.4])
  })
})

describe('constrainSarangCamera (레퍼런스 카메라 클램프)', () => {
  it('발코니 아래에서는 BAL-.35 아래로', () => {
    const c = { x: 0, y: 9, z: 30 }
    constrainSarangCamera(c, 0, 26)
    expect(c.y).toBeCloseTo(BAL - 0.35)
  })
  it('플레이어가 발코니 아래면 카메라가 밖이어도 낮춘다', () => {
    const c = { x: 0, y: 9, z: 5 }
    constrainSarangCamera(c, 21, 20) // 옆 발코니 밑 (흰 계단 뒤)
    expect(c.y).toBeCloseTo(BAL - 0.35)
  })
  it('본당 한가운데는 15까지, 벽 안쪽으로 클램프', () => {
    const c = { x: 30, y: 20, z: 40 }
    constrainSarangCamera(c, 0, 0)
    expect(c.x).toBe(23.4)
    expect(c.z).toBe(31.6)
    const d = { x: 0, y: 20, z: 5 }
    constrainSarangCamera(d, 0, 5)
    expect(d.y).toBe(15)
  })
  it('흰 계단 (옆 발코니 자리, 2층 옆 장의자 ↔ 1층 강단 옆): 1층에서 한 단씩 걸어 올라 꼭대기 문, 2층에서는 옆 장의자 통로에서 내려와 문', () => {
    for (const s of [-1, 1]) {
      let prev = 0
      for (let z = SIDE_STAIR.z0 - 0.5; z <= SIDE_STAIR.upZ; z += 0.05) {
        const y = sarangFloorY(s * SIDE_STAIR.walkX, z)
        expect(y - prev).toBeLessThanOrEqual(SIDE_STAIR.top / SIDE_STAIR.n + 1e-9)
        prev = y
      }
      expect(prev).toBeGreaterThan(SIDE_STAIR.top - 1)
      // 강단 앞 통로(바닥)에서 계단 위 문까지 걸어간다
      const up = hall.doors.find((d) => d.to === 'sanctuary2f' && Math.sign(d.at[0]) === s)!
      expect(reachHall([s * 12, 0.8], up.at)).toBe(true)
      // 2층: 가로 통로에서 옆 통로를 지나 흰 계단을 내려가 문까지
      const f2 = CHURCH.rooms.sanctuary2f
      const down = f2.doors.find((d) => d.pair === up.pair)!
      expect(down.to).toBe('sanctuary')
      expect(reachRoom(f2, [0, 24], down.at)).toBe(true)
      expect(f2.floorY!(...down.at)).toBeLessThan(-1)
    }
  })
})

it('흰 계단은 폭 4.85m, 강단 옆 통로는 2.5m 이상, 뒤쪽 벽은 그대로', () => {
  expect(SIDE_STAIR.w).toBeCloseTo(4.85)
  const room = CHURCH.rooms.sanctuary
  for (const s of [-1, 1]) {
    for (let x = 18.55; x <= 21.1; x += 0.05) expect(isWalkable(room, s * x, -2), `통로 ${s * x}`).toBe(true)
    for (let x = 22.25; x <= 26.4; x += 0.1) expect(isWalkable(room, s * x, 3), `계단 ${s * x}`).toBe(true)
    expect(isWalkable(room, s * 24, 20)).toBe(false)
  }
})
