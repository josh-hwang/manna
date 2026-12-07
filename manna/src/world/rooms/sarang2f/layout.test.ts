import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CHURCH, isWalkable } from '../../../config/church'
import { pickArrival } from '../../movement'
import { placeLabel } from '../../place'
import { JOG_Z, SIDE_STAIR, underBalcony } from '../sarang/layout'
import { SARANG_SIDE_DOORS_2F } from '../lobby2f/layout'
import { BACK, CROSS, FLAT_END, RAKE, SIDE_RISE, SEAT_ROWS, SIDE_EXIT, UPPER, balconyY } from '../sarang/balcony'
import { areaOf } from '../../place'
import { onSideStair2F, onStairLanding, SIDE_DOOR_N, SIDE_DOOR_S, SIDE_LAND_N, SIDE_LAND_S, constrainSarang2FCamera } from './layout'

const room = CHURCH.rooms.sanctuary2f
const SPAWN_CROSS: [number, number] = [0, 24]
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
  it('HUD <b>2F</b>사랑홀, 문: 가로 통로 양끝 옆벽 출입구 → 2F 로비, 흰 사선 계단 → 1층 (뒤 모서리 나무 계단실은 없앴다)', () => {
    expect(placeLabel('sanctuary2f', 'stand')).toEqual({ tag: '2F', name: '사랑홀' })
    expect(room.doors).toEqual([
      { to: 'lobby2f', at: SIDE_DOOR_N, pair: 'sarang-2f-side-n' },
      { to: 'lobby2f', at: SIDE_DOOR_S, pair: 'sarang-2f-side-s' },
      { to: 'sanctuary', at: [-24.3, 7], pair: 'sarang-stair-l' },
      { to: 'sanctuary', at: [24.3, 7], pair: 'sarang-stair-r' },
    ])
    // 로비 북쪽 끝(z-) 입구 = 사랑홀 왼쪽(x-)
    expect(SARANG_SIDE_DOORS_2F[0][1]).toBeLessThan(0)
    expect(SIDE_DOOR_N[0]).toBeLessThan(0)
  })

  it('걸을 수 있는 곳은 모두 1층에서 발코니 밑 (회중석 위 뚫린 곳은 걸을 수 없다, 흰 계단만 빼고)', () => {
    for (let x = -23; x <= 23; x += 0.5)
      for (let z = -12; z <= 31; z += 0.5)
        if (isWalkable(room, x, z) && !onSideStair2F(x, z) && !onStairLanding(x, z)) expect(underBalcony(x, z), `${x},${z}`).toBe(true)
    expect(isWalkable(room, 0, 5)).toBe(false)
    expect(isWalkable(room, 0, 25)).toBe(true)
    expect(isWalkable(room, -20.3, 14)).toBe(true) // 옆 발코니 통로 (흰 계단 꼭대기 뒤)
    expect(isWalkable(room, -21, 5)).toBe(false) // 흰 계단 아래쪽은 1층 몫
  })

  it('도착은 걸을 수 있고 문에서 1.5m 이상, 문은 걸을 수 있는 곳에서 1m 안', () => {
    for (const p of [room.spawn, SIDE_LAND_N, SIDE_LAND_S]) {
      expect(isWalkable(room, ...p), `${p}`).toBe(true)
      for (const d of room.doors) expect(dist(p, d.at)).toBeGreaterThanOrEqual(1.5)
    }
    for (const d of room.doors) expect(isWalkable(room, ...d.at), `${d.at}`).toBe(true)
    // 로비에서 들어오면 옆벽 출입구 계단 위 가로 통로 끝, 사랑홀 안쪽을 본다
    const a = pickArrival(room, 'lobby2f', 'sarang-2f-side-n')
    expect(a.at).toEqual(SIDE_LAND_N)
    expect(a.facing).toBeCloseTo(Math.PI / 2)
    expect(pickArrival(room, 'lobby2f', 'sarang-2f-side-s').facing).toBeCloseTo(-Math.PI / 2)
  })

  it('뒤 발코니에서 양옆 발코니까지 이어진다', () => {
    expect(reach(SIDE_LAND_N, SIDE_LAND_S)).toBe(true)
    expect(reach(SIDE_LAND_N, [-20.3, 14])).toBe(true)
    expect(reach(SIDE_LAND_S, [20.3, 14])).toBe(true)
    // 옆 통로에서 흰 계단으로 내려간다
    expect(reach(SIDE_LAND_N, [-24.3, 9])).toBe(true)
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

describe('사랑홀 2층·3층 계단식 발코니 (영상 IMG_7576)', () => {
  it('뒤로 갈수록 단이 올라간다: 2층 장의자 단 → 가로 통로 → 3층 의자 단 → 맨 뒤 통로', () => {
    let prev = -1
    for (let z = RAKE.z0; z < 31.4; z += 0.1) {
      const y = balconyY(0, z)
      expect(y, `${z}`).toBeGreaterThanOrEqual(prev)
      prev = y
    }
    expect(balconyY(0, (CROSS.z0 + CROSS.z1) / 2)).toBeCloseTo(CROSS.y)
    expect(balconyY(0, 31)).toBeCloseTo(BACK.y)
    expect(SEAT_ROWS.filter((r) => r.kind === 'pew').length).toBeGreaterThan(40)
    expect(SEAT_ROWS.filter((r) => r.kind === 'chair').length).toBe(UPPER.rows * 7)
  })
  it('HUD: 2층 단·가로 통로는 2F, 3층 의자 단·맨 뒤 통로는 3F', () => {
    const tag = (p: [number, number]) => placeLabel('sanctuary2f', 'stand', { area: areaOf('sanctuary2f', p) }).tag
    expect(tag([0, 24])).toBe('2F')
    expect(tag([7.5, 18])).toBe('2F')
    expect(tag([7.5, 27])).toBe('3F')
    expect(tag([0, 30])).toBe('3F')
    expect(tag(SIDE_LAND_N)).toBe('2F') // 옆문 앞
  })
  it('뒤 모서리 나무 계단실은 없다: 맨 뒤 통로는 양쪽 옆벽까지 평평하게 이어진다', () => {
    for (let x = -21; x <= 21; x += 0.5) expect(balconyY(x, 30.5)).toBeCloseTo(BACK.y)
    expect(reach([0, 30.5], [-21, 30.5])).toBe(true)
    expect(reach([0, 30.5], [21, 30.5])).toBe(true)
  })
  it('통로 계단으로 맨 뒤에서 2층 맨 앞 줄·옆 발코니까지 걸어 내려간다, 장의자 위는 못 걷는다', () => {
    expect(reach(SIDE_LAND_S, [7.5, 17])).toBe(true)
    expect(reach(SIDE_LAND_S, [-24.3, 9])).toBe(true)
    const pew = SEAT_ROWS.find((r) => r.kind === 'pew' && r.x0 < 0 && r.x1 > 0)!
    expect(isWalkable(room, 0, pew.z + 0.6)).toBe(false)
  })
})

describe('2층 옆문 → 2층 로비 (계단을 올라와 튀어나온 벽 앞, 사용자 사진)', () => {
  it('가로 통로에서 걸어가 한 단씩 내려가 끝 문까지 걷는다, 문은 2층 로비와 이어진다', () => {
    for (const [land, door, s] of [[SIDE_LAND_N, SIDE_DOOR_N, -1], [SIDE_LAND_S, SIDE_DOOR_S, 1]] as const) {
      expect(reach(SPAWN_CROSS, door)).toBe(true)
      expect(isWalkable(room, ...land)).toBe(true)
      let prev = SIDE_EXIT.y
      for (let a = SIDE_EXIT.x0 - 1; a <= SIDE_EXIT.x1 - 0.3; a += 0.05) {
        const y = balconyY(s * a, SIDE_EXIT.z)
        expect(prev - y).toBeLessThanOrEqual(SIDE_EXIT.rise + 1e-9)
        prev = y
      }
      expect(prev).toBeCloseTo(SIDE_EXIT.y) // 문까지 평지
      const back = CHURCH.rooms.lobby2f.doors.find((d) => d.pair === room.doors.find((x) => x.at === door)!.pair)!
      expect(back.to).toBe('sanctuary2f')
    }
    // 옆벽 안쪽 말고는 옆벽 너머로 못 나간다
    expect(isWalkable(room, 25, 20)).toBe(false)
    expect(isWalkable(room, -25, 28)).toBe(false)
    expect(isWalkable(room, 24.5, 20)).toBe(false) // 튀어나온 벽 뒤
  })
})


it('2층 옆문은 튀어나온 벽보다 계단 쪽이고, 계단참에서 바로 걸어간다 · 발코니 앞선은 17', () => {
  expect(SIDE_EXIT.z).toBeLessThan(JOG_Z)
  for (const s of [-1, 1]) {
    for (let z = SIDE_STAIR.z1 + 0.2; z <= SIDE_EXIT.z; z += 0.1) expect(isWalkable(CHURCH.rooms.sanctuary2f, s * 24.8, z), `z ${z}`).toBe(true)
    expect(isWalkable(CHURCH.rooms.sanctuary2f, s * 18, 15)).toBe(true)
  }
})

it('옆 발코니 앞 공간은 평지이고, 튀어나온 벽 앞부터 계단으로 가로 통로까지 오른다', () => {
  for (const x of [18, 20, 22, 25]) for (let z = 12.6; z < FLAT_END - 0.01; z += 0.2) expect(balconyY(x, z), `${x},${z}`).toBe(0)
  expect(FLAT_END).toBeCloseTo(JOG_Z, 0)
  let prev = 0
  for (let z = FLAT_END; z < CROSS.z1; z += 0.1) {
    const y = balconyY(22, z)
    expect(y).toBeGreaterThanOrEqual(prev)
    expect(y - prev).toBeLessThanOrEqual(SIDE_RISE + 1e-9)
    prev = y
  }
  expect(prev).toBeCloseTo(CROSS.y)
})

it('옆 앞 공간에는 장의자가 없어 비어 있다', () => {
  expect(SEAT_ROWS.filter((r) => Math.abs((r.x0 + r.x1) / 2) >= 19.05 && r.z < FLAT_END - 0.01)).toEqual([])
  for (const s of [-1, 1])
    for (let x = 19.8; x <= 26; x += 0.2) for (let z = 12.6; z <= 17.5; z += 0.2) expect(isWalkable(CHURCH.rooms.sanctuary2f, s * x, z), `${s * x},${z}`).toBe(true)
})
