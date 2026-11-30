import { describe, expect, it } from 'vitest'
import { CHURCH, isWalkable, type Room } from '../../../config/church'
import { usePlayer } from '../../../state/player'
import { areaOf, placeLabel } from '../../place'
import {
  CAFE_COUNTER, counterToWorld, CAFE_TABLES, CARD_STANDS, CLOTH_TABLES, COUNTER, ENTRY_DOOR, FLOOR_1F, FLOOR_2F, LANDING, LIGHTS_1F, LIGHTS_2F,
  LONG_TABLES, NEW_BOOKS, RUN, SEMINAR, STAIR_DOWN_DOOR, STAIR_FOOT, STAIR_HEAD, STAIR_UP_DOOR, TALL_SHELVES_Z, TURN, WIRE_RACKS,
  constrainDuranno1FCamera, constrainDuranno2FCamera, duranno1FFloorY,
} from './layout'

const f1 = CHURCH.rooms.duranno
const f2 = CHURCH.rooms.duranno2f
const dist = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1])

/** 0.1m 격자 BFS: from 에서 to 의 tol(m) 안까지 걸어갈 수 있나 (문은 1m 안에 들면 열린다 → 문 확인은 0.9) */
function reach(room: Room, from: [number, number], to: [number, number], tol = 0.4) {
  const S = 0.1
  const i0 = Math.round(from[0] / S), j0 = Math.round(from[1] / S)
  const q: [number, number][] = [[i0, j0]]
  const seen = new Set([`${i0},${j0}`])
  for (let h = 0; h < q.length; h++) {
    const [i, j] = q[h]
    if (Math.hypot(i * S - to[0], j * S - to[1]) < tol) return true
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n: [number, number] = [i + di, j + dj]
      const k = `${n[0]},${n[1]}`
      if (seen.has(k) || !isWalkable(room, n[0] * S, n[1] * S)) continue
      seen.add(k)
      q.push(n)
    }
  }
  return false
}

describe('두란노 서점 1F (duranno) 방 설정', () => {
  it('이름·층·바닥·문 2개(입구 → plaza, 계단 → duranno2f)', () => {
    expect(f1.name).toBe('두란노 서점')
    expect(f1.floorLabel).toBe('1F')
    expect(f1.floor).toEqual(FLOOR_1F)
    expect(f1.doors).toEqual([
      { to: 'plaza', at: ENTRY_DOOR },
      { to: 'duranno2f', at: STAIR_UP_DOOR },
    ])
    expect(f1.arrivals).toEqual({ plaza: f1.spawn, duranno2f: STAIR_FOOT })
    expect(f1.floorY).toBe(duranno1FFloorY)
  })

  it('HUD 라벨 <b>1F</b>두란노 서점', () => {
    expect(placeLabel('duranno', 'stand')).toEqual({ tag: '1F', name: '두란노 서점' })
  })

  it('도착 지점: 걸을 수 있고 모든 문에서 1.5m 이상, 문 지점은 걷기 가능 지점에서 1m 안', () => {
    for (const [from, p] of Object.entries(f1.arrivals!)) {
      expect(isWalkable(f1, ...p!), from).toBe(true)
      for (const d of f1.doors) expect(dist(p!, d.at), `${from} → ${d.to}`).toBeGreaterThanOrEqual(1.5)
    }
    for (const d of f1.doors) {
      let ok = false
      for (let a = 0; a < 64 && !ok; a++)
        for (const r of [0, 0.3, 0.6, 0.9]) if (isWalkable(f1, d.at[0] + Math.cos(a) * r, d.at[1] + Math.sin(a) * r)) ok = true
      expect(ok, d.to).toBe(true)
    }
  })

  it('입구는 앞벽(z 16) 유리문, plaza 에서 오면 입구 안쪽에서 매장(북쪽 -z)을 본다', () => {
    expect(ENTRY_DOOR[1]).toBeGreaterThan(15)
    expect(f1.spawn[1]).toBeGreaterThan(11.5)
    usePlayer.setState({ room: 'plaza' })
    usePlayer.getState().changeRoom('duranno')
    expect(usePlayer.getState().pos).toEqual(f1.spawn)
    expect(usePlayer.getState().facing).toBeCloseTo(Math.PI)
  })

  it('plaza 로 나가면 plaza 의 서점 앞 도착 지점에 선다', () => {
    usePlayer.setState({ room: 'duranno' })
    usePlayer.getState().changeRoom('plaza')
    expect(usePlayer.getState().pos).toEqual(CHURCH.rooms.plaza.arrivals!.duranno)
  })

  it('진열 테이블·서가·계산대·신간 테이블·랙·카드 진열대는 장애물', () => {
    for (const t of CLOTH_TABLES) expect(isWalkable(f1, t.x, t.z), `${t.cloth} ${t.x}`).toBe(false)
    expect(isWalkable(f1, COUNTER.x, COUNTER.z)).toBe(false)
    expect(isWalkable(f1, NEW_BOOKS.x, NEW_BOOKS.z)).toBe(false)
    for (const z of TALL_SHELVES_Z) expect(isWalkable(f1, 10.6, z)).toBe(false)
    for (const [x, z] of WIRE_RACKS) expect(isWalkable(f1, x, z)).toBe(false)
    for (const [x, z] of CARD_STANDS) expect(isWalkable(f1, x, z)).toBe(false)
  })

  it('통로: 입구에서 계산대 옆(시안 출석 체크 자리)·신간 테이블 앞·카드 진열대 앞·계단까지 걸어갈 수 있다', () => {
    const start = f1.spawn
    expect(reach(f1, start, [-0.6, 4.1])).toBe(true)
    expect(reach(f1, start, [COUNTER.x, 2.2])).toBe(true) // 계산대 뒤 (사인 아래)
    expect(reach(f1, start, [NEW_BOOKS.x, NEW_BOOKS.z + 1.6])).toBe(true)
    expect(reach(f1, start, [-7.5, 12.6])).toBe(true)
    expect(reach(f1, start, STAIR_UP_DOOR, 0.9)).toBe(true)
    expect(reach(f1, STAIR_FOOT, ENTRY_DOOR, 0.9)).toBe(true)
  })

  it('뒷벽은 계단 입구(x -4.4..-2.6) 말고 막혀 있고, 매장 밖으로 못 나간다', () => {
    expect(isWalkable(f1, -7, -0.5)).toBe(false)
    expect(isWalkable(f1, 3, -1)).toBe(true) // 직선 계단은 걸어 오른다
    expect(isWalkable(f1, 3, -1.9)).toBe(false) // 계단 옆 (난간·벽)
    expect(isWalkable(f1, LANDING.x, LANDING.z)).toBe(true)
    expect(isWalkable(f1, 0, 16.2)).toBe(false)
    expect(isWalkable(f1, 11, 8)).toBe(false)
  })
})

describe('WHY JESUS 계단 (계단 아래 ↔ 위)', () => {
  it('계단 폭은 2.4m 넘게 (사용자: 너비 넓혀줘), 그 폭 그대로 걸어 오르고 2F 에서 걸어 내려온다', () => {
    expect(RUN.w).toBeGreaterThan(2.4)
    expect(LANDING.d).toBeGreaterThanOrEqual(RUN.w)
    // 디딤판 가운데 띠 (양끝 0.3 여유 + 이동 여유) 는 어디든 1F 에서 걸어 오른다
    const half = RUN.w / 2 - 0.65
    for (let x = RUN.x0 + 0.3; x < RUN.x0 + RUN.run * RUN.steps - 0.3; x += 0.3)
      for (const dz of [-half, 0, half]) expect(isWalkable(f1, x, RUN.z + dz), `${x.toFixed(1)},${(RUN.z + dz).toFixed(2)}`).toBe(true)
    for (const dz of [-half, 0, half]) expect(isWalkable(f2, STAIR_HEAD[0], RUN.z + dz)).toBe(true)
  })

  it('꺾임 3단은 올라가고 계단참은 0.75, 매장 바닥은 0', () => {
    expect(duranno1FFloorY(-3.5, 5)).toBe(0)
    expect(duranno1FFloorY(TURN.x, 1.4)).toBeGreaterThan(0)
    expect(duranno1FFloorY(TURN.x, 0.5)).toBeGreaterThan(duranno1FFloorY(TURN.x, 1.4))
    expect(duranno1FFloorY(LANDING.x, -1)).toBe(0.75)
    expect(RUN.steps).toBe(15)
    expect(LANDING.y + RUN.steps * RUN.rise).toBe(4.5)
  })

  it('계단을 걸어서 오르내린다: 1F 는 꼭대기까지 단마다 오르고, 꼭대기 문 → 2F 같은 계단 위', () => {
    let prev = 0
    for (let x = RUN.x0 + 0.05; x < RUN.x0 + RUN.steps * RUN.run - 0.3; x += 0.1) {
      expect(isWalkable(f1, x, RUN.z), `${x}`).toBe(true)
      const y = duranno1FFloorY(x, RUN.z)
      expect(y).toBeGreaterThanOrEqual(prev)
      prev = y
    }
    expect(prev).toBeGreaterThan(4)
    expect(reach(f1, f1.spawn, STAIR_UP_DOOR, 0.9)).toBe(true)
    // 1F 꼭대기 문에 들어서는 곳(문 1m 앞) ↔ 2F 에 서는 곳: 거의 같은 자리, 같은 높이
    expect(Math.abs(STAIR_HEAD[0] - (STAIR_UP_DOOR[0] - 1))).toBeLessThan(0.8)
    expect(f2.floorY!(...STAIR_HEAD) + 4.5).toBeCloseTo(duranno1FFloorY(...STAIR_HEAD), 5)
  })

  it('2F 에서 계단을 걸어 내려가다 → 1F 같은 계단 위, 내려가는 쪽을 본다', () => {
    usePlayer.setState({ room: 'duranno2f' })
    usePlayer.getState().changeRoom('duranno')
    const { pos, facing } = usePlayer.getState()
    expect(pos).toEqual(STAIR_FOOT)
    expect(dist(pos, STAIR_DOWN_DOOR)).toBeLessThan(1.3)
    expect(duranno1FFloorY(...pos)).toBeGreaterThan(2)
    expect(facing).toBeCloseTo(-Math.PI / 2)
    expect(isWalkable(f2, ...STAIR_DOWN_DOOR)).toBe(true)
    expect(f2.floorY!(...STAIR_DOWN_DOOR)).toBeLessThan(0)
  })

  it('1F 에서 올라가면 2F 계단 위에 이어서 서고, 2F 로 걸어 올라간다', () => {
    usePlayer.setState({ room: 'duranno' })
    usePlayer.getState().changeRoom('duranno2f')
    const { pos } = usePlayer.getState()
    expect(pos).toEqual(STAIR_HEAD)
    expect(reach(f2, pos, [8.4, 1.2], 0.9)).toBe(true)
  })
})

describe('2F 카페 · 41 세미나실 (duranno2f)', () => {
  it('이름·층·바닥·문 1개(계단 위 → duranno)', () => {
    expect(f2.name).toBe('카페 · Coffee & Tea & Bread')
    expect(f2.floorLabel).toBe('2F')
    expect(f2.floor).toEqual(FLOOR_2F)
    expect(f2.doors).toEqual([{ to: 'duranno', at: STAIR_DOWN_DOOR }])
    expect(f2.spawn).toEqual(STAIR_HEAD)
    expect(f2.arrivals).toEqual({ duranno: STAIR_HEAD })
  })

  it('도착 지점 규칙', () => {
    for (const p of [f2.spawn, ...Object.values(f2.arrivals!)]) {
      expect(isWalkable(f2, ...p!)).toBe(true)
      for (const d of f2.doors) expect(dist(p!, d.at)).toBeGreaterThanOrEqual(1.5)
    }
    let ok = false
    for (let a = 0; a < 64; a++) if (isWalkable(f2, STAIR_DOWN_DOOR[0] + Math.cos(a) * 0.9, STAIR_DOWN_DOOR[1] + Math.sin(a) * 0.9)) ok = true
    expect(ok).toBe(true)
  })

  it('카페 테이블·카운터·세미나실 긴 테이블은 장애물, 계단 보이드는 못 들어간다', () => {
    for (const [x, z] of CAFE_TABLES) expect(isWalkable(f2, x, z)).toBe(false)
    for (const [x, z] of LONG_TABLES) expect(isWalkable(f2, x, z)).toBe(false)
    // 카운터는 왼쪽 벽으로 옮겼다 (사용자 요청)
    expect(isWalkable(f2, ...counterToWorld(CAFE_COUNTER.x, CAFE_COUNTER.z))).toBe(false)
    expect(counterToWorld(CAFE_COUNTER.x, CAFE_COUNTER.z)[0]).toBeLessThan(-8)
    expect(isWalkable(f2, 0, -1)).toBe(false) // 보이드
    expect(isWalkable(f2, 0, -4)).toBe(false) // 세미나실 왼쪽 계단실 벽 너머
  })

  it('계단 위에서 카페 안쪽·카운터 앞·세미나실 안까지 걸어갈 수 있다', () => {
    expect(reach(f2, STAIR_HEAD, [0, 5])).toBe(true)
    expect(reach(f2, STAIR_HEAD, counterToWorld(CAFE_COUNTER.x, CAFE_COUNTER.z - 1.3))).toBe(true)
    expect(reach(f2, STAIR_HEAD, [9, -3.2])).toBe(true)
    expect(reach(f2, STAIR_HEAD, [4.1, -6])).toBe(true)
  })

  it('세미나실 영역 라벨 <b>2F</b>41 세미나실, 나머지는 카페', () => {
    expect(areaOf('duranno2f', [9, -3.5])).toBe('41 세미나실')
    expect(areaOf('duranno2f', [0, 5])).toBeUndefined()
    expect(areaOf('duranno', [9, -3.5])).toBeUndefined()
    expect(placeLabel('duranno2f', 'stand', { area: areaOf('duranno2f', [9, -3.5]) })).toEqual({ tag: '2F', name: '41 세미나실' })
    expect(placeLabel('duranno2f', 'stand')).toEqual({ tag: '2F', name: '카페 · Coffee & Tea & Bread' })
    expect(SEMINAR.z1).toBeLessThan(-2)
  })
})

describe('조명 · 카메라', () => {
  it('방마다 점광원 6개 이하', () => {
    expect(LIGHTS_1F.length).toBeLessThanOrEqual(6)
    expect(LIGHTS_2F.length).toBeLessThanOrEqual(6)
  })

  it('1F 카메라는 매장 벽 안·검정 천장 아래, 계단참에서는 계단실 안', () => {
    const c = { x: 0, y: 6, z: 25 }
    constrainDuranno1FCamera(c, 0, 13)
    expect(c.z).toBeLessThanOrEqual(15.9)
    expect(c.y).toBeLessThanOrEqual(4.05)
    const s = { x: -9, y: 3, z: -1 }
    constrainDuranno1FCamera(s, -3.5, -1)
    expect(s.x).toBeGreaterThanOrEqual(-4.4)
    expect(s.z).toBeLessThanOrEqual(-0.3)
  })

  it('2F 카메라는 세미나실 안이면 그 방 안, 천장 아래', () => {
    const c = { x: 0, y: 5, z: 0 }
    constrainDuranno2FCamera(c, 8, -4)
    expect(c.x).toBeGreaterThanOrEqual(3.7)
    expect(c.z).toBeLessThanOrEqual(-2.3)
    expect(c.y).toBeLessThan(3.3)
  })
})
