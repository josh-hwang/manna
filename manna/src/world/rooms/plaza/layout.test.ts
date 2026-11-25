import { describe, expect, it } from 'vitest'
import { CHURCH, isWalkable, type Room } from '../../../config/church'
import { usePlayer } from '../../../state/player'
import { placeLabel } from '../../place'
import {
  BOOK_DOOR, BUILDING_X, CAM_UNDER_CANOPY, CANOPY, COLUMNS, EDGE_CONES, FACADE_Z, FOYER_DOOR, FOYER_WALL_Z, FREEZER, PARKING_DOOR,
  PLAZA_EXTENT, PLAZA_FLOOR, PLAZA_LIGHTS, PLAZA_OBSTACLES, WALK_X1, constrainPlazaCamera,
} from './layout'

const plaza = CHURCH.rooms.plaza
const dist = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1])

/** 0.25m 격자 BFS: from 에서 to 의 tol(m) 안까지 걸어갈 수 있나 (문은 1m 안에 들면 열린다 → 문 확인은 0.8) */
function reach(room: Room, from: [number, number], to: [number, number], tol = 0.4) {
  const S = 0.25
  const key = (i: number, j: number) => `${i},${j}`
  const i0 = Math.round(from[0] / S), j0 = Math.round(from[1] / S)
  const q: [number, number][] = [[i0, j0]]
  const seen = new Set([key(i0, j0)])
  while (q.length) {
    const [i, j] = q.shift()!
    if (Math.hypot(i * S - to[0], j * S - to[1]) < tol) return true
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n: [number, number] = [i + di, j + dj]
      if (seen.has(key(...n)) || !isWalkable(room, n[0] * S, n[1] * S)) continue
      seen.add(key(...n))
      q.push(n)
    }
  }
  return false
}

describe('두란노 서점 앞 (plaza) 방 설정', () => {
  it('이름·층·바닥·문 3개(foyer 유리문, 서점 입구, 지상주차장 유리 양문)·장애물', () => {
    expect(plaza.id).toBe('plaza')
    expect(plaza.name).toBe('두란노 서점 앞')
    expect(plaza.floorLabel).toBe('1F')
    expect(plaza.floor).toEqual(PLAZA_FLOOR)
    expect(plaza.doors).toEqual([
      { to: 'foyer', at: FOYER_DOOR },
      { to: 'duranno', at: BOOK_DOOR },
      { to: 'outside', at: [PARKING_DOOR.x - 0.7, PARKING_DOOR.z], pair: 'parking-bookstore' },
    ])
    expect(plaza.obstacles).toBe(PLAZA_OBSTACLES)
    expect(plaza.spawn).toEqual(plaza.arrivals!.foyer)
  })

  it('HUD 라벨 <b>1F</b>두란노 서점 앞', () => {
    expect(placeLabel('plaza', 'stand')).toEqual({ tag: '1F', name: '두란노 서점 앞' })
  })

  it('도착 지점: 걸을 수 있고, 모든 문에서 1.5m 이상, 자기 문에서 3.5m 안', () => {
    const pairs: [string, [number, number], [number, number]][] = [
      ['foyer', plaza.arrivals!.foyer!, FOYER_DOOR],
      ['duranno', plaza.arrivals!.duranno!, BOOK_DOOR],
    ]
    for (const [name, p, own] of pairs) {
      expect(isWalkable(plaza, ...p), name).toBe(true)
      for (const d of plaza.doors) expect(dist(p, d.at), `${name} → ${d.to}`).toBeGreaterThanOrEqual(1.5)
      expect(dist(p, own)).toBeLessThanOrEqual(3.5)
    }
  })

  it('문 지점은 걸을 수 있는 곳에서 1m 안', () => {
    for (const d of plaza.doors) {
      let ok = false
      for (let a = 0; a < 32 && !ok; a++)
        for (const r of [0, 0.4, 0.8]) if (isWalkable(plaza, d.at[0] + Math.cos(a) * r, d.at[1] + Math.sin(a) * r)) ok = true
      expect(ok, d.to).toBe(true)
    }
  })

  it('약도 노란 길: 유리문을 나와 앞으로 몇 걸음 → 서점 입구, 오른편(동쪽)에 지상주차장 출입문', () => {
    expect(dist(FOYER_DOOR, BOOK_DOOR)).toBeLessThan(10.5)
    expect(PARKING_DOOR.x).toBeGreaterThan(BOOK_DOOR[0])
    expect(PARKING_DOOR.z).toBeGreaterThan(FACADE_Z)
    expect(PARKING_DOOR.z).toBeLessThan(FOYER_WALL_Z)
    // 유리 양문은 닫혀 있고 (양옆 유리벽도 막힘), 문 앞 spot 은 걸을 수 있다
    expect(isWalkable(plaza, PARKING_DOOR.x, PARKING_DOOR.z)).toBe(false)
    expect(isWalkable(plaza, ...PARKING_DOOR.spot)).toBe(true)
    expect(reach(plaza, plaza.arrivals!.foyer!, PARKING_DOOR.spot)).toBe(true)
    expect(isWalkable(plaza, PARKING_DOOR.x, PARKING_DOOR.z - PARKING_DOOR.w / 2 - 0.6)).toBe(false)
    expect(isWalkable(plaza, PARKING_DOOR.x, PARKING_DOOR.z + PARKING_DOOR.w / 2 + 0.6)).toBe(false)
  })

  it('foyer 유리문은 남쪽 벽, 서점 입구는 북쪽 나무 띠 외벽에 있다 (지붕길 양 끝)', () => {
    expect(Math.abs(FOYER_DOOR[1] - FOYER_WALL_Z)).toBeLessThan(0.6)
    expect(Math.abs(BOOK_DOOR[1] - FACADE_Z)).toBeLessThan(0.6)
    expect(FOYER_WALL_Z).toBeGreaterThan(FACADE_Z)
    for (const p of [FOYER_DOOR, BOOK_DOOR]) {
      expect(p[0]).toBeGreaterThan(CANOPY.x0)
      expect(p[0]).toBeLessThan(CANOPY.x1)
    }
  })

  it('foyer 에서 나오면 서점 쪽(북쪽)을, 서점에서 나오면 foyer 쪽(남쪽)을 본다', () => {
    usePlayer.setState({ room: 'foyer' })
    usePlayer.getState().changeRoom('plaza')
    expect(usePlayer.getState().pos).toEqual(plaza.arrivals!.foyer)
    expect(usePlayer.getState().facing).toBeCloseTo(Math.PI)
    usePlayer.setState({ room: 'duranno' })
    usePlayer.getState().changeRoom('plaza')
    expect(usePlayer.getState().pos).toEqual(plaza.arrivals!.duranno)
    expect(usePlayer.getState().facing).toBeCloseTo(0)
  })

  it('foyer 유리 양문은 그대로 plaza 로 이어지고, foyer 로 돌아가면 foyer 남동 유리문 안쪽에 선다', () => {
    const foyer = CHURCH.rooms.foyer
    expect(foyer.doors.find((d) => d.to === 'plaza')).toBeTruthy()
    usePlayer.setState({ room: 'plaza' })
    usePlayer.getState().changeRoom('foyer')
    expect(usePlayer.getState().pos).toEqual(foyer.arrivals!.plaza)
  })

  it('점광원 6개 이하', () => {
    expect(PLAZA_LIGHTS.length).toBeLessThanOrEqual(6)
  })
})

describe('걷기 영역 경계 (광장 바깥·건물 안으로 못 간다)', () => {
  it('지붕길 가운데와 광장 가장자리 띠는 걸을 수 있다', () => {
    expect(isWalkable(plaza, 0, 0)).toBe(true)
    expect(isWalkable(plaza, -2.5, -1)).toBe(true)
    expect(isWalkable(plaza, WALK_X1 - 0.2, 0)).toBe(true) // 광장 돌바닥 띠
    expect(WALK_X1).toBeGreaterThan(CANOPY.x1) // 지붕 밖 광장 가장자리까지
  })

  it('먼 광장·주택가는 보이기만 하고 걸을 수 없다', () => {
    for (const x of [WALK_X1 + 0.3, 12, 20, 40, PLAZA_EXTENT.x1 - 1])
      for (const z of [-6, 0, 6]) expect(isWalkable(plaza, x, z), `${x},${z}`).toBe(false)
    // 광장은 걷기 영역보다 훨씬 넓게 그려진다
    expect(PLAZA_EXTENT.x1 - WALK_X1).toBeGreaterThan(20)
  })

  it('건물 안(서쪽 커튼월 너머, 서점 외벽 너머, foyer 벽 너머)은 걸을 수 없다', () => {
    expect(isWalkable(plaza, BUILDING_X - 0.5, 0)).toBe(false)
    expect(isWalkable(plaza, BUILDING_X + 0.5, 0)).toBe(false) // 벽에 붙어 서지도 않는다
    expect(isWalkable(plaza, BOOK_DOOR[0], FACADE_Z - 0.5)).toBe(false)
    expect(isWalkable(plaza, FOYER_DOOR[0], FOYER_WALL_Z + 0.5)).toBe(false)
  })

  it('지붕길 남북 끝 너머 광장(대각선 방향)도 걸을 수 없다', () => {
    for (const x of [0, 5, WALK_X1 - 0.2]) {
      expect(isWalkable(plaza, x, FACADE_Z - 2)).toBe(false)
      expect(isWalkable(plaza, x, FOYER_WALL_Z + 2)).toBe(false)
    }
  })

  it('BFS 로 퍼져도 걷기 영역 밖으로 새지 않는다', () => {
    const S = 0.25
    const start = plaza.arrivals!.foyer!
    const q: [number, number][] = [[Math.round(start[0] / S), Math.round(start[1] / S)]]
    const seen = new Set([q[0].join()])
    let maxX = -Infinity, minX = Infinity, maxZ = -Infinity, minZ = Infinity
    while (q.length) {
      const [i, j] = q.shift()!
      maxX = Math.max(maxX, i * S); minX = Math.min(minX, i * S)
      maxZ = Math.max(maxZ, j * S); minZ = Math.min(minZ, j * S)
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n: [number, number] = [i + di, j + dj]
        if (seen.has(n.join()) || !isWalkable(plaza, n[0] * S, n[1] * S)) continue
        seen.add(n.join())
        q.push(n)
      }
      expect(seen.size).toBeLessThan(10000)
    }
    expect(maxX).toBeLessThanOrEqual(WALK_X1)
    expect(minX).toBeGreaterThan(BUILDING_X)
    expect(maxZ).toBeLessThan(FOYER_WALL_Z)
    expect(minZ).toBeGreaterThan(FACADE_Z)
  })
})

describe('서점 입구 앞 물건·지붕 기둥', () => {
  it('냉장고·기둥은 장애물이고, 경계 라바콘 줄은 걷기 영역 바로 바깥에 있다', () => {
    expect(isWalkable(plaza, FREEZER.x, FREEZER.z)).toBe(false)
    expect(COLUMNS.length).toBeGreaterThanOrEqual(2)
    for (const c of COLUMNS) expect(isWalkable(plaza, ...c)).toBe(false)
    expect(EDGE_CONES.length).toBeGreaterThan(4)
    for (const [x, z] of EDGE_CONES) {
      expect(isWalkable(plaza, x, z)).toBe(false)
      expect(x - WALK_X1).toBeLessThan(1.2)
    }
  })

  it('서점 입구 앞 1.6m 접근로는 막히지 않는다', () => {
    for (let t = 0; t <= 1.6; t += 0.1)
      for (const side of [-0.5, 0, 0.5]) {
        const p: [number, number] = [BOOK_DOOR[0] + side, Math.max(BOOK_DOOR[1], PLAZA_FLOOR.z - PLAZA_FLOOR.d / 2 + 1) + t]
        expect(isWalkable(plaza, ...p), `${p}`).toBe(true)
      }
  })

  it('foyer 유리문에서 서점 입구까지, 서점에서 foyer 유리문까지 걸어갈 수 있다', () => {
    expect(reach(plaza, plaza.arrivals!.foyer!, BOOK_DOOR, 0.8)).toBe(true)
    expect(reach(plaza, plaza.arrivals!.duranno!, FOYER_DOOR, 0.8)).toBe(true)
    // 지상주차장 문이 닫혀 있어 광장 가장자리 띠로는 못 나간다
    expect(reach(plaza, plaza.arrivals!.foyer!, [WALK_X1 - 0.3, 0])).toBe(false)
  })
})

describe('카메라', () => {
  it('건물 안으로 못 들어가고, 지붕 밑에서는 지붕 아래로, 벽에 막혀 붙으면 내려다보는 각도는 그대로', () => {
    const c = { x: -10, y: 3.4, z: 0 }
    constrainPlazaCamera(c, -2, 0)
    expect(c.x).toBeGreaterThanOrEqual(BUILDING_X + 0.3)
    // 각도 = atan((y - 1.4) / 수평거리) 가 처음(2 / 8)과 같다
    expect((c.y - 1.4) / Math.abs(c.x + 2)).toBeCloseTo(2 / 8)
    expect(c.y).toBeLessThanOrEqual(CAM_UNDER_CANOPY)
    expect(CAM_UNDER_CANOPY).toBeLessThan(CANOPY.h)
    const back = { x: 0, y: 2, z: 20 }
    constrainPlazaCamera(back, 0, 5)
    expect(back.z).toBeLessThanOrEqual(FOYER_WALL_Z - 0.3)
    const free = { x: 1, y: 2.2, z: 0.5 }
    constrainPlazaCamera(free, 1, -4)
    expect(free).toEqual({ x: 1, y: 2.2, z: 0.5 })
  })
})
