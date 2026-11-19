import { afterEach, describe, expect, it, vi } from 'vitest'
import { CHURCH, isWalkable, type Room } from '../../../config/church'
import { CAFE_SPOTS } from '../../../cafe/spots'
import * as Toast from '../../../ui/Toast'
import { usePlayer } from '../../../state/player'
import { placeLabel } from '../../place'
import { FOYER_DOOR as CAFE_FOYER_DOOR, HALL_DOORS as CAFE_HALL_DOORS, PASSAGE_LABEL } from '../cafe/layout'
import {
  CEIL, CHAIR_ROWS, COLUMNS, COLUMN_R, COVES, DESK, FOYER_LIGHTS, FOYER_OBSTACLES, GLASS_DOOR, HALF_D, HALF_W, HALLS,
  CAFE_STAIRS, CORRIDOR, PLAZA_ARRIVAL, STAIRS, STAIR_DOOR, STEEL_STAIR, chairSeats, constrainFoyerCamera,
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
  it('이름·층·바닥·문 2개(계단 위 커피숍, 유리 양문 바깥)·장애물', () => {
    expect(foyer.id).toBe('foyer')
    expect(foyer.name).toBe('화평홀 · 기쁨홀 로비')
    expect(foyer.floorLabel).toBe('B1')
    expect(foyer.floor).toEqual({ x: 0, z: 0, w: HALF_W * 2, d: HALF_D * 2 })
    expect(foyer.doors).toEqual([
      { to: 'cafe', at: STAIR_DOOR, pair: 'cafe-foyer-s' },
      { to: 'cafe', at: CAFE_STAIRS[1].door, pair: 'cafe-foyer-n' },
      { to: 'plaza', at: GLASS_DOOR },
      // 남쪽 철제 계단 발치 → 1F 사랑홀 로비 남쪽 끝 계단실
      { to: 'lobby', at: [STEEL_STAIR.x1 + 0.7, 11.9], pair: 'foyer-1f' },
    ])
    expect(foyer.obstacles).toBe(FOYER_OBSTACLES)
    expect(foyer.spawn).toEqual(foyer.arrivals!.cafe)
  })

  it('HUD 라벨 <b>B1</b>화평홀 · 기쁨홀 로비', () => {
    expect(placeLabel('foyer', 'stand')).toEqual({ tag: 'B1', name: '화평홀 · 기쁨홀 로비' })
  })

  it('도착 지점: 걸을 수 있고, 모든 문에서 1.5m 이상, 자기 문에서 3.5m 안 (막 들어온 자리)', () => {
    const pairs: [string, [number, number], [number, number]][] = [
      ['cafe', foyer.arrivals!.cafe!, STAIR_DOOR],
      ['plaza', foyer.arrivals!.plaza!, GLASS_DOOR],
    ]
    for (const [name, p, own] of pairs) {
      expect(isWalkable(foyer, ...p), name).toBe(true)
      for (const d of foyer.doors) expect(dist(p, d.at), `${name} → ${d.to}`).toBeGreaterThanOrEqual(1.5)
      expect(dist(p, own)).toBeLessThanOrEqual(3.5)
    }
  })

  it('계단을 내려오면 복도 동쪽(화평홀·기쁨홀·유리 양문 쪽)을, 바깥에서 들어오면 홀(북쪽)을 본다', () => {
    usePlayer.getState().changeRoom('cafe')
    usePlayer.getState().changeRoom('foyer')
    expect(usePlayer.getState().pos).toEqual(foyer.arrivals!.cafe)
    expect(usePlayer.getState().facing).toBeCloseTo(Math.PI / 2)
    usePlayer.setState({ room: 'plaza' })
    usePlayer.getState().changeRoom('foyer')
    expect(usePlayer.getState().pos).toEqual(foyer.arrivals!.plaza)
    expect(foyer.arrivals!.plaza).toEqual(PLAZA_ARRIVAL)
    expect(usePlayer.getState().facing).toBeCloseTo(Math.PI)
  })

  it('문 지점은 걸을 수 있는 곳에서 1m 안', () => {
    for (const d of foyer.doors) {
      let ok = false
      for (let a = 0; a < 32 && !ok; a++)
        for (const r of [0, 0.4, 0.8]) if (isWalkable(foyer, d.at[0] + Math.cos(a) * r, d.at[1] + Math.sin(a) * r)) ok = true
      expect(ok, d.to).toBe(true)
    }
  })

  it('약도 노란 길: 커피숍 계단은 서쪽 벽, 바깥 유리 양문은 남쪽 벽 동쪽 끝(오른쪽으로 꺾어 남동 로비)', () => {
    expect(STAIR_DOOR[0]).toBeLessThan(-HALF_W + 1.5)
    expect(Math.abs(STAIR_DOOR[1] - STAIRS.z)).toBeLessThan(0.01)
    expect(GLASS_DOOR[1]).toBeGreaterThan(HALF_D - 1.5)
    expect(GLASS_DOOR[0]).toBeGreaterThan(HALF_W / 2)
  })

  it('약도 노란 길 순서: 계단 → (왼쪽) 화평홀 옆문 → (왼쪽) 기쁨홀 → 오른쪽 유리 양문', () => {
    const [hw, joy] = HALLS
    expect(STAIR_DOOR[0]).toBeLessThan(hw.at)
    expect(hw.at).toBeLessThan(joy.at)
    expect(joy.at).toBeLessThan(GLASS_DOOR[0])
  })

  it('영상: Information 데스크는 유리 양문 바로 옆 (4m 안), 앞면이 홀(북쪽)을 본다', () => {
    const cx = (DESK.x0 + DESK.x1) / 2, cz = (DESK.z0 + DESK.z1) / 2
    expect(dist([cx, cz], GLASS_DOOR)).toBeLessThan(4.5)
    expect(DESK.x1).toBeLessThan(GLASS_DOOR[0] - 1.5)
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

describe('화평홀·기쁨홀 문 (다가가면 준비 중)', () => {
  it('약도: 화평홀·기쁨홀은 복도 북쪽 벽에 서→동 차례로, 자모실은 동쪽 벽 남쪽 끝(유리 양문 옆)', () => {
    expect(HALLS.map((h) => h.name)).toEqual(['화평홀', '기쁨홀', '자모실'])
    const [hw, joy, jamo] = HALLS
    expect(hw.wall).toBe('n')
    expect(joy.wall).toBe('n')
    expect(jamo.wall).toBe('e')
    expect(hw.a1).toBeLessThanOrEqual(joy.a0)
    // 두 홀은 붙어 있지 않고 사이에 복도가 있다
    expect(CORRIDOR.x0).toBeGreaterThanOrEqual(hw.a1)
    expect(CORRIDOR.x1).toBeLessThanOrEqual(joy.a0)
    // 약도: 좁고 길다 (넓은 정사각형이 아니다)
    expect(CORRIDOR.x1 - CORRIDOR.x0).toBeGreaterThanOrEqual(1.8)
    expect(CORRIDOR.x1 - CORRIDOR.x0).toBeLessThanOrEqual(2.6)
    expect(CORRIDOR.depth).toBeGreaterThanOrEqual(5 * (CORRIDOR.x1 - CORRIDOR.x0))
    expect(isWalkable(foyer, ...CORRIDOR.spot)).toBe(true)
    expect(dist(jamo.spot, GLASS_DOOR)).toBeLessThan(6)
    for (const h of HALLS) {
      expect(isWalkable(foyer, h.spot[0], h.spot[1]), h.name).toBe(true)
      const gap = h.wall === 'n' ? h.spot[1] + HALF_D : HALF_W - h.spot[0]
      expect(gap).toBeLessThanOrEqual(1.6)
      expect(h.at).toBeGreaterThan(h.a0)
      expect(h.at).toBeLessThan(h.a1)
    }
  })

  it('spot "{이름} (준비 중)" → 토스트 "{이름}은(는) 준비 중이에요"', () => {
    const spy = vi.spyOn(Toast, 'toast')
    for (const h of HALLS) {
      const s = FOYER_SPOTS.find((x) => x.label === `${h.name} (준비 중)`)!
      expect([s.x, s.z]).toEqual(h.spot)
      s.run()
      expect(spy).toHaveBeenLastCalledWith(`${h.name}은(는) 준비 중이에요`)
    }
  })

  it('두 홀 사이 복도 입구 spot → "믿음홀 · 온유홀은(는) 준비 중이에요"', () => {
    const spy = vi.spyOn(Toast, 'toast')
    const s = FOYER_SPOTS.find((x) => x.label === `${CORRIDOR.label} (준비 중)`)!
    expect([s.x, s.z]).toEqual(CORRIDOR.spot)
    s.run()
    expect(spy).toHaveBeenLastCalledWith(`${CORRIDOR.label}은(는) 준비 중이에요`)
  })

  it('hall spot 은 문(방 이동)과 겹치지 않는다', () => {
    for (const h of HALLS) for (const d of foyer.doors) expect(dist(h.spot, d.at)).toBeGreaterThan(3)
  })
})

describe('대기 의자·기둥·데스크·철제 계단', () => {
  it('물체들이 장애물이다 (기둥 4+, 의자 줄 3+, Information 데스크, 철제 계단)', () => {
    expect(COLUMNS.length).toBeGreaterThanOrEqual(4)
    for (const c of COLUMNS) expect(isWalkable(foyer, ...c)).toBe(false)
    expect(COLUMN_R).toBeGreaterThan(0.3)
    expect(CHAIR_ROWS.length).toBeGreaterThanOrEqual(3)
    for (const r of CHAIR_ROWS) for (const s of chairSeats(r)) expect(isWalkable(foyer, ...s), `chair ${s}`).toBe(false)
    expect(isWalkable(foyer, (DESK.x0 + DESK.x1) / 2, (DESK.z0 + DESK.z1) / 2)).toBe(false)
    expect(isWalkable(foyer, (STEEL_STAIR.x0 + STEEL_STAIR.x1) / 2, (STEEL_STAIR.z0 + STEEL_STAIR.z1) / 2)).toBe(false)
  })

  it('문·홀 문 앞 접근로(문 앞 1.6m 띠)는 막히지 않는다', () => {
    // 계단 문: 동쪽으로, 유리 양문: 북쪽으로, 홀 문: 벽에서 안쪽으로 1.6m
    const lanes: { from: [number, number]; dir: [number, number] }[] = [
      { from: [Math.max(STAIR_DOOR[0], -HALF_W + 1), STAIR_DOOR[1]], dir: [1, 0] },
      { from: [GLASS_DOOR[0], Math.min(GLASS_DOOR[1], HALF_D - 1)], dir: [0, -1] },
      ...HALLS.map((h) =>
        h.wall === 'n'
          ? { from: [h.at, -HALF_D + 1] as [number, number], dir: [0, 1] as [number, number] }
          : { from: [HALF_W - 1, h.at] as [number, number], dir: [-1, 0] as [number, number] }),
    ]
    for (const { from, dir } of lanes)
      for (let t = 0; t <= 1.6; t += 0.1)
        for (const side of [-0.5, 0, 0.5]) {
          const p: [number, number] = [from[0] + dir[0] * t + dir[1] * side, from[1] + dir[1] * t + dir[0] * side]
          expect(isWalkable(foyer, ...p), `lane ${from} ${p}`).toBe(true)
        }
  })

  it('계단에서 내려와 화평홀·기쁨홀 앞을 지나 유리 양문까지 걸어갈 수 있다', () => {
    const start = foyer.arrivals!.cafe!
    for (const h of HALLS) expect(reach(foyer, start, h.spot), h.name).toBe(true)
    expect(reach(foyer, start, GLASS_DOOR)).toBe(true)
    expect(reach(foyer, foyer.arrivals!.plaza!, STAIR_DOOR)).toBe(true)
  })
})

describe('커피 카운터 양옆 통로 ↔ foyer 계단 2개 (짝 맞춤)', () => {
  it('카운터 오른편 통로로 내려가면 남쪽 계단(노란 길), 왼편 통로로 내려가면 북쪽 계단 발치에 서서 복도 동쪽을 본다', () => {
    const [s, n] = CAFE_STAIRS
    expect(s.z).toBeGreaterThan(n.z)
    for (const c of CAFE_STAIRS) {
      usePlayer.setState({ room: 'cafe' })
      usePlayer.getState().changeRoom('foyer', c.pair)
      expect(usePlayer.getState().pos, c.side).toEqual(c.arrival)
      expect(usePlayer.getState().facing).toBeCloseTo(Math.PI / 2)
      expect(isWalkable(foyer, ...c.arrival), c.side).toBe(true)
      for (const d of foyer.doors) expect(dist(c.arrival, d.at), `${c.side} → ${d.to}`).toBeGreaterThanOrEqual(1.5)
    }
  })

  it('foyer 계단으로 올라가면 커피숍의 짝 통로 앞에 선다', () => {
    for (const c of CAFE_STAIRS) {
      usePlayer.setState({ room: 'foyer' })
      usePlayer.getState().changeRoom('cafe', c.pair)
      const land = cafe.landings![c.pair]
      expect(usePlayer.getState().pos, c.side).toEqual(land.at)
      expect(isWalkable(cafe, ...land.at), c.side).toBe(true)
    }
  })

  it('두 계단 발치에서 유리 양문까지 걸어갈 수 있다', () => {
    for (const c of CAFE_STAIRS) expect(reach(foyer, c.arrival, GLASS_DOOR), c.side).toBe(true)
  })
})

describe('원형커피숍 카운터 오른편 통로 → foyer', () => {
  it('화평홀 자리 문은 통로 문(to foyer)이 되고, 둘레 준비 중 문에서 빠진다', () => {
    expect(PASSAGE_LABEL).toBe('화평홀 · 기쁨홀 · 두란노 서점')
    expect(cafe.doors).toContainEqual({ to: 'foyer', at: CAFE_FOYER_DOOR, pair: 'cafe-foyer-s' })
    expect(Math.hypot(...CAFE_FOYER_DOOR)).toBeGreaterThan(13) // 둘레 벽 바로 안쪽
    expect(CAFE_HALL_DOORS.map((d) => d.name)).not.toContain('화평홀')
    expect(CAFE_SPOTS.some((s) => s.label.includes('화평홀'))).toBe(false)
  })

  it('커피숍 arrivals.foyer: 통로 문 바로 안쪽, 걸을 수 있고 모든 문에서 1.5m 이상, 원 가운데를 본다', () => {
    const p = cafe.arrivals!.foyer!
    expect(isWalkable(cafe, ...p)).toBe(true)
    for (const d of cafe.doors) expect(dist(p, d.at), d.to).toBeGreaterThanOrEqual(1.5)
    expect(dist(p, CAFE_FOYER_DOOR)).toBeLessThanOrEqual(3)
    usePlayer.setState({ room: 'foyer' })
    usePlayer.getState().changeRoom('cafe')
    expect(usePlayer.getState().pos).toEqual(p)
    expect(usePlayer.getState().facing).toBeCloseTo(Math.atan2(-p[0], -p[1]))
  })

  it('커피숍 통로 문에서 계단(로비) 쪽까지 걸어갈 수 있다', () => {
    expect(reach(cafe, cafe.arrivals!.foyer!, cafe.arrivals!.lobby!)).toBe(true)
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
    expect(to('plaza')).toEqual(['duranno', 'foyer'])
    expect(to('duranno')).toEqual(['duranno2f', 'plaza'])
    expect(to('duranno2f')).toEqual(['duranno'])
  })
})
