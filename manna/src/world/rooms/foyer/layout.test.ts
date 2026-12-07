import { afterEach, describe, expect, it, vi } from 'vitest'
import { FOYER_SIDE_DOOR as SS_FOYER_SIDE_DOOR } from '../feat/sojeong/sarangstair/layout'
import { CHURCH, isWalkable, type Room } from '../../../config/church'
import { CAFE_SPOTS } from '../../../cafe/spots'
import * as Toast from '../../../ui/Toast'
import { usePlayer } from '../../../state/player'
import { placeLabel } from '../../place'
import { CAFE_STAIRS as CAFE_SIDE_STAIRS, HALL_DOORS as CAFE_HALL_DOORS, stairArrive as cafeLanding } from '../cafe/layout'
import {
  B2_STAIR_DOOR, CAFE_STAIRS, CEIL, HP_DOORS, JOY_DOORS, HWAPYEONG_BLOCK, JOY_BLOCK, CHAIR_ROWS, CLOSED_DOORS, COLUMNS, COLUMN_R, COVES, DESK, HALL_ENTRANCES, HPSTAIR_DOOR, hallEntranceDoor, FOYER_LIGHTS, FOYER_OBSTACLES, GLASS_ARRIVE_FACE, GLASS_DOOR, HALF_D, HALF_W, HALLS,
  STEEL_STAIR, cafeStairArrival, cafeStairDoor, chairSeats, closedSpot, constrainFoyerCamera,
} from './layout'
import { FOYER_SPOTS } from './spots'

afterEach(() => vi.restoreAllMocks())

const foyer = CHURCH.rooms.foyer
const cafe = CHURCH.rooms.cafe
const dist = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1])

/** 0.25m 격자 BFS: from 에서 to 의 0.4m 안까지 걸어갈 수 있나 */
function reach(room: Room, from: [number, number], to: [number, number]) {
  const S = 0.25
  const key = (i: number, j: number) => `${i},${j}`
  const i0 = Math.round(from[0] / S), j0 = Math.round(from[1] / S)
  const q: [number, number][] = [[i0, j0]]
  const seen = new Set([key(i0, j0)])
  while (q.length) {
    const [i, j] = q.shift()!
    if (Math.hypot(i * S - to[0], j * S - to[1]) < 0.4) return true
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n: [number, number] = [i + di, j + dj]
      if (seen.has(key(...n)) || !isWalkable(room, n[0] * S, n[1] * S)) continue
      seen.add(key(...n))
      q.push(n)
    }
  }
  return false
}

describe('B1 화평홀·기쁨홀 로비 (foyer) 방 설정', () => {
  it('이름·층·바닥·문(커피숍 계단 2, 1F 계단, 바깥 유리 양문)·장애물', () => {
    expect(foyer.id).toBe('foyer')
    expect(foyer.name).toBe('화평홀 · 기쁨홀 로비')
    expect(foyer.floorLabel).toBe('B1')
    expect(foyer.floor).toEqual({ x: 0, z: 0, w: HALF_W * 2, d: HALF_D * 2 })
    expect(foyer.doors).toEqual([
      { to: 'cafe', at: cafeStairDoor(CAFE_STAIRS[0].z), pair: 'cafe-foyer-n' },
      { to: 'cafe', at: cafeStairDoor(CAFE_STAIRS[1].z), pair: 'cafe-foyer-s' },
      { to: 'hpstair', at: B2_STAIR_DOOR, pair: 'foyer-hpstair-down' },
      // 북벽 믿음홀·대기석 사이 문 → 화평홀 옆 계단실 → 1F 사랑홀 로비 (사용자 영상)
      { to: 'hpstair', at: HPSTAIR_DOOR, pair: 'foyer-hpstair' },
      // 남벽 입구 → 사랑홀 가는 계단 (남) → 1F 사랑홀 로비 (사용자 영상 IMG_7888)
      { to: 'sarangstair', at: SS_FOYER_SIDE_DOOR, pair: 'foyer-sarangstair' },
      ...HALL_ENTRANCES.map((e) => ({ to: e.room, at: hallEntranceDoor(e), pair: e.pair })),
      { to: 'plaza', at: GLASS_DOOR },
      // 화평홀 출입문 4곳 → 화평홀 안
      ...HP_DOORS.map((d) => ({ to: 'hwapyeong', at: d.at, pair: d.pair })),
      ...JOY_DOORS.map((d) => ({ to: 'joy', at: d.at, pair: d.pair })),
    ])
    expect(HP_DOORS.map((d) => d.pair)).toEqual(['hp-n', 'hp-e1', 'hp-e2', 'hp-s'])
    expect(foyer.obstacles).toEqual(expect.arrayContaining(FOYER_OBSTACLES)) // + 복도에 서 있는 사람들 (feat/sojeong/npc)
    expect(foyer.spawn).toEqual(foyer.arrivals!.cafe)
  })

  it('HUD 라벨 <b>B1</b>화평홀 · 기쁨홀 로비', () => {
    expect(placeLabel('foyer', 'stand')).toEqual({ tag: 'B1', name: '화평홀 · 기쁨홀 로비' })
  })

  it('도착 지점(landings·arrivals): 걸을 수 있고, 모든 문에서 1.5m 이상, 자기 문에서 3.5m 안', () => {
    const own: [[number, number], [number, number]][] = [
      ...CAFE_STAIRS.map((c): [[number, number], [number, number]] => [cafeStairArrival(c.z), cafeStairDoor(c.z)]),
      [foyer.arrivals!.plaza!, GLASS_DOOR],
    ]
    for (const [p, door] of own) {
      expect(isWalkable(foyer, ...p), `${p}`).toBe(true)
      for (const d of foyer.doors) expect(dist(p, d.at), `${p} → ${d.to}`).toBeGreaterThanOrEqual(1.5)
      expect(dist(p, door)).toBeLessThanOrEqual(3.5)
    }
  })

  it('커피숍 북동 계단 → 북서 계단 앞(동쪽을 봄), 남동 → 남서, 1F 계단 → 남쪽 계단 앞(북쪽을 봄), 바깥 → 남동 유리문 안쪽(복도 서쪽을 봄, 화면 왼쪽 아래 안내데스크)', () => {
    usePlayer.setState({ room: 'cafe' })
    usePlayer.getState().changeRoom('foyer', 'cafe-foyer-s')
    expect(usePlayer.getState().pos).toEqual(cafeStairArrival(CAFE_STAIRS[1].z))
    expect(usePlayer.getState().facing).toBeCloseTo(Math.PI / 2)
    usePlayer.setState({ room: 'plaza' })
    usePlayer.getState().changeRoom('foyer')
    expect(usePlayer.getState().pos).toEqual(foyer.arrivals!.plaza)
    // 바깥에서 들어오면 복도(서쪽)를 똑바로 본다: 길게 늘린 Information 데스크가 화면 왼쪽 아래 (사용자 요청)
    expect(usePlayer.getState().facing).toBeCloseTo(GLASS_ARRIVE_FACE)
    const [px, pz] = foyer.arrivals!.plaza!
    const f = GLASS_ARRIVE_FACE, fx = Math.sin(f), fz = Math.cos(f)
    // 뒤에서 따라오는 카메라(내 뒤 3m, 동쪽 벽 안)에서 본 안내데스크 서쪽 앞: 앞쪽이고 화면 왼편, 40° 안
    const cx = Math.min(px - fx * 3, HALF_W - 0.4), cz = pz - fz * 3
    const dx = DESK.x0 + 1 - cx, dz = DESK.z0 - cz
    const ahead = fx * dx + fz * dz, left = fz * dx - fx * dz
    expect(ahead).toBeGreaterThan(0)
    expect(left).toBeGreaterThan(0)
    expect((Math.atan2(left, ahead) * 180) / Math.PI).toBeLessThan(40)
  })

  it('문 지점은 걸을 수 있는 곳에서 1m 안', () => {
    for (const d of foyer.doors) {
      let ok = false
      for (let a = 0; a < 32 && !ok; a++)
        for (const r of [0, 0.4, 0.8]) if (isWalkable(foyer, d.at[0] + Math.cos(a) * r, d.at[1] + Math.sin(a) * r)) ok = true
      expect(ok, d.to).toBe(true)
    }
  })

  it('약도대로: 커피숍 계단은 서쪽 벽 북서·남서, 1F 계단은 남쪽, 유리 양문은 남동', () => {
    for (const c of CAFE_STAIRS) expect(cafeStairDoor(c.z)[0]).toBeLessThan(-HALF_W + 1.5)
    expect(CAFE_STAIRS.map((c) => Math.sign(c.z))).toEqual([-1, 1])
    // 남쪽 1F 계단은 sarangstair(중간 계단실)를 통해 연결
    expect(foyer.doors.some((d) => d.to === 'lobby')).toBe(false)
    expect(foyer.doors.some((d) => d.to === 'sarangstair' && d.pair === 'foyer-sarangstair')).toBe(true)
    // 유리 양문은 자모실과 같은 동쪽 벽, 자모실 남쪽 옆 (사용자 표시)
    expect(GLASS_DOOR[0]).toBeGreaterThan(HALF_W - 1.5)
    const jamo = CLOSED_DOORS.find((c) => c.name === '자모실')!
    expect(jamo.wall).toBe('E')
    expect(GLASS_DOOR[1]).toBeGreaterThan(jamo.at + 2)
    expect(GLASS_DOOR[1]).toBeLessThan(HALF_D - 1.5)
  })

  it('카메라: 벽 안·천장 아래로 붙잡고, 벽에 밀린 만큼 위로 든다', () => {
    const c = { x: 0, y: 2, z: 30 }
    constrainFoyerCamera(c, 0, HALF_D - 2)
    expect(c.z).toBeLessThanOrEqual(HALF_D - 0.4 + 1e-6)
    expect(c.y).toBeGreaterThan(2)
    expect(c.y).toBeLessThanOrEqual(CEIL - 0.35)
    const free = { x: 0, y: 2.2, z: 3 }
    constrainFoyerCamera(free, 0, 0)
    expect(free).toEqual({ x: 0, y: 2.2, z: 3 })
  })

  it('점광원 6개 이하, 둥근 우물천장은 천장보다 높다', () => {
    expect(FOYER_LIGHTS.length).toBeGreaterThan(0)
    expect(FOYER_LIGHTS.length).toBeLessThanOrEqual(6)
    expect(COVES.length).toBeGreaterThanOrEqual(1)
    for (const c of COVES) expect(c.h).toBeGreaterThan(CEIL)
  })
})

describe('약도: 커피숍 바로 동쪽 화평홀, 그 동쪽 기쁨홀, 둘을 감싸는 복도', () => {
  it('화평홀 덩어리는 서쪽(커피숍 쪽), 기쁨홀 덩어리는 동쪽 벽까지, 둘 사이에 남북 복도가 있고 덩어리 안은 걸을 수 없다', () => {
    expect(HWAPYEONG_BLOCK.x0).toBe(-HALF_W)
    expect(JOY_BLOCK.x1).toBe(HALF_W)
    expect(JOY_BLOCK.x0 - HWAPYEONG_BLOCK.x1).toBeGreaterThanOrEqual(3)
    expect(isWalkable(foyer, (HWAPYEONG_BLOCK.x0 + HWAPYEONG_BLOCK.x1) / 2, 0)).toBe(false)
    expect(isWalkable(foyer, (JOY_BLOCK.x0 + JOY_BLOCK.x1) / 2, 0)).toBe(false)
    expect(isWalkable(foyer, (HWAPYEONG_BLOCK.x1 + JOY_BLOCK.x0) / 2, 0)).toBe(true)
    // 커피숍 계단은 화평홀 덩어리 북·남 (북쪽 복도·남쪽 복도)
    expect(CAFE_STAIRS[0].z).toBeLessThan(HWAPYEONG_BLOCK.z0)
    expect(CAFE_STAIRS[1].z).toBeGreaterThan(HWAPYEONG_BLOCK.z1)
  })

  it('화평홀 출입문 4곳(북 1·동 2·남 1)·기쁨홀 출입문 3곳(서쪽 면), 문 앞 지점은 걸을 수 있다', () => {
    expect(HALLS.filter((h) => h.name === '화평홀')).toHaveLength(4)
    expect(HALLS.filter((h) => h.name === '기쁨홀')).toHaveLength(3)
    for (const h of HALLS.filter((h) => h.name === '기쁨홀')) expect(h.x).toBe(JOY_BLOCK.x0)
    for (const h of HALLS) {
      expect(isWalkable(foyer, h.spot[0], h.spot[1]), h.name).toBe(true)
      expect(dist(h.spot, [h.x, h.z])).toBeLessThanOrEqual(1.6)
    }
  })

  it('믿음홀·온유홀(북), 자모실(동, 남동 로비) 앞 지점은 걸을 수 있다', () => {
    // 믿음홀·온유홀은 이제 실제로 들어간다 (사용자 영상) — 준비 중 문은 자모실만
    expect(CLOSED_DOORS.map((c) => c.name)).toEqual(['자모실'])
    for (const c of CLOSED_DOORS) expect(isWalkable(foyer, ...closedSpot(c)), c.name).toBe(true)
  })

  it('spot "{이름} (준비 중)" → 토스트 "{이름}은(는) 준비 중이에요"', () => {
    const spy = vi.spyOn(Toast, 'toast')
    const all: [string, [number, number]][] = [...HALLS.filter(() => false).map((h): [string, [number, number]] => [h.name, h.spot]), ...CLOSED_DOORS.map((c): [string, [number, number]] => [c.name, closedSpot(c)])]
    for (const [name, at] of all) {
      const s = FOYER_SPOTS.find((x) => x.label === `${name} (준비 중)` && x.x === at[0] && x.z === at[1])!
      expect([s.x, s.z]).toEqual(at)
      s.run()
      expect(spy).toHaveBeenLastCalledWith(`${name}은(는) 준비 중이에요`)
    }
  })

  it('준비 중 spot 은 문(방 이동)과 겹치지 않는다', () => {
    for (const s of FOYER_SPOTS) for (const d of foyer.doors) expect(dist([s.x, s.z], d.at), s.label).toBeGreaterThan(2.5)
  })
})

describe('대기 의자·기둥·데스크·철제 계단', () => {
  it('물체들이 장애물이다 (기둥 없음, 의자 줄 2+, Information 데스크, 철제 계단)', () => {
    expect(COLUMNS).toHaveLength(0) // 복도 가운데 기둥은 없앴다 (사용자 요청)
    expect(COLUMN_R).toBeGreaterThan(0.3)
    expect(CHAIR_ROWS).toHaveLength(0) // 대기 의자 줄은 지웠다 (사용자 요청)
    for (const r of CHAIR_ROWS) for (const s of chairSeats(r)) expect(isWalkable(foyer, ...s), `chair ${s}`).toBe(false)
    expect(isWalkable(foyer, (DESK.x0 + DESK.x1) / 2, (DESK.z0 + DESK.z1) / 2)).toBe(false)
    // 철제 계단은 지웠고, 그 자리(북쪽 복도 동쪽 끝)는 이제 온유홀 벽 너머라 걸을 수 없다 (사용자 요청)
    expect(isWalkable(foyer, (STEEL_STAIR.x0 + STEEL_STAIR.x1) / 2, STEEL_STAIR.z1 + 0.6)).toBe(false)
  })

  it('문·홀 문 앞 접근로(문 앞 1.6m 띠)는 막히지 않는다', () => {
    // 1F 계단·유리 양문: 북쪽으로, 커피숍 계단: 동쪽으로, 홀 문: 문이 보는 쪽(복도)으로 1.6m
    const lanes: { from: [number, number]; dir: [number, number] }[] = [
      { from: [Math.min(GLASS_DOOR[0], HALF_W - 1), GLASS_DOOR[1]], dir: [-1, 0] },
      ...CAFE_STAIRS.map((c) => ({ from: [cafeStairDoor(c.z)[0] + 0.4, c.z] as [number, number], dir: [1, 0] as [number, number] })),
      ...HALLS.map((h) => {
        const dir: [number, number] = [Math.round(Math.sin(h.ry)), Math.round(Math.cos(h.ry))]
        return { from: [h.x + dir[0] * 0.31, h.z + dir[1] * 0.31] as [number, number], dir }
      }),
    ]
    for (const { from, dir } of lanes)
      for (let t = 0; t <= 1.6; t += 0.1)
        for (const side of [-0.5, 0, 0.5]) {
          const p: [number, number] = [from[0] + dir[0] * t + dir[1] * side, from[1] + dir[1] * t + dir[0] * side]
          expect(isWalkable(foyer, ...p), `lane ${from} ${p}`).toBe(true)
        }
  })

  it('커피숍 계단에서 내려와 모든 홀 문 앞·1F 계단·남동 유리 양문까지 걸어갈 수 있다', () => {
    const start = foyer.arrivals!.cafe!
    for (const h of HALLS) expect(reach(foyer, start, h.spot), h.name).toBe(true)
    for (const c of CLOSED_DOORS) expect(reach(foyer, start, closedSpot(c)), c.name).toBe(true)
    expect(reach(foyer, start, GLASS_DOOR)).toBe(true)
    expect(reach(foyer, start, cafeStairDoor(CAFE_STAIRS[1].z))).toBe(true)
  })
})

describe('원형커피숍 ↔ foyer 계단 짝', () => {
  it('커피숍 북동·남동 계단 문은 foyer 북서·남서 계단 문과 같은 pair, 화평홀은 커피숍 동쪽 준비 중 문', () => {
    const cafePairs = cafe.doors.filter((d) => d.to === 'foyer').map((d) => d.pair)
    expect(cafePairs).toEqual(foyer.doors.filter((d) => d.to === 'cafe').map((d) => d.pair))
    expect(CAFE_HALL_DOORS.map((d) => d.name)).toContain('화평홀')
    expect(CAFE_SPOTS.some((s) => s.label === '화평홀 (준비 중)')).toBe(true)
  })

  it('foyer 남서 계단으로 올라가면 커피숍 남동 계단 위에 이어져 원 가운데를 본다', () => {
    usePlayer.setState({ room: 'foyer' })
    usePlayer.getState().changeRoom('cafe', 'cafe-foyer-s')
    const at = cafeLanding(CAFE_SIDE_STAIRS.find((s) => s.pair === 'cafe-foyer-s')!)
    expect(usePlayer.getState().pos).toEqual(at)
    expect(usePlayer.getState().facing).toBeCloseTo(Math.atan2(-at[0], -at[1]))
  })
})

describe('로비 너머 방들: plaza · duranno · duranno2f', () => {
  it('라벨과 층', () => {
    expect(placeLabel('plaza', 'stand')).toEqual({ tag: '1F', name: '두란노 서점 앞' })
    expect(placeLabel('duranno', 'stand')).toEqual({ tag: '1F', name: '두란노 서점' })
    expect(placeLabel('duranno2f', 'stand')).toEqual({ tag: '2F', name: '카페 · Coffee & Tea & Bread' })
  })
  it('foyer ↔ plaza ↔ duranno ↔ duranno2f 로 이어진다', () => {
    const to = (id: keyof typeof CHURCH.rooms) => CHURCH.rooms[id].doors.map((d) => d.to).sort()
    expect(to('plaza')).toEqual(['duranno', 'foyer', 'outside'])
    expect(to('duranno')).toEqual(['duranno2f', 'plaza'])
    expect(to('duranno2f')).toEqual(['duranno'])
  })
})

import { SOFA, SOFAS, SOFA_GROUPS, sofasOf } from './layout'

describe('벽 소파 (남쪽 벽 10 · 북쪽 벽 10)', () => {
  const foyer = CHURCH.rooms.foyer
  it('두 곳 × 2열 × 5 = 20개, 뒷줄은 벽에 붙어 있고 소파 자리는 막힌다, 복도를 본다', () => {
    expect(SOFAS).toHaveLength(20)
    for (const g of SOFA_GROUPS) {
      const ss = sofasOf(g)
      const back = Math.min(...ss.map((s) => Math.abs(g.wallZ - s.z)))
      expect(back - SOFA.d / 2).toBeLessThan(0.3)
      for (const s of ss) {
        expect(isWalkable(foyer, s.x, s.z)).toBe(false)
        // 보는 쪽이 벽 반대
        expect(Math.cos(s.facing) * -Math.sign(g.wallZ)).toBeGreaterThan(0.9)
      }
    }
  })
  it('소파 앞 앉기 지점은 걸을 수 있다 (두 곳)', () => {
    const spots = FOYER_SPOTS.filter((s) => s.label === '소파에 앉기')
    expect(spots).toHaveLength(2)
    for (const spot of spots) expect(isWalkable(foyer, spot.x, spot.z)).toBe(true)
  })
})

import { usePlayer as usePlayerForSofa } from '../../../state/player'
it('소파에 앉았다 일어나면 소파 앞 바닥에 서서 다시 걸을 수 있다', () => {
  const foyer = CHURCH.rooms.foyer
  for (const s of SOFAS) {
    usePlayerForSofa.setState({ room: 'foyer', pos: [s.x, s.z], facing: s.facing })
    usePlayerForSofa.getState().sit()
    usePlayerForSofa.getState().stand()
    const st = usePlayerForSofa.getState()
    expect(st.seated).toBe(false)
    expect(isWalkable(foyer, ...st.pos)).toBe(true)
    // 앞으로 걸어 나간다
    const before = st.pos
    usePlayerForSofa.getState().moveBy(Math.sin(s.facing) * 0.3, Math.cos(s.facing) * 0.3)
    expect(usePlayerForSofa.getState().pos).not.toEqual(before)
  }
})
