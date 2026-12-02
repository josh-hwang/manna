import { describe, expect, it } from 'vitest'
import { CHURCH, isWalkable } from '../../../config/church'
import { CAFE_BARISTA, CAFE_GUESTS, CAFE_GUEST_SEATS } from './cafePeople'
import {
  CAFE_OBSTACLES, CAFE_STAIRS, CAFE_TABLES, CEIL, COUNTER, COUNTER_SPOT, DRUM, FLOOR_R, HALL_DOORS, LIGHT_RING, MENTOR_TABLES, OPENINGS, OPENING_W,
  PILLARS, PILLAR_R, PLATFORM, QT_TABLES, STAIRS, stairDoor, stairLanding,
  bearingOf, cafeFloorY, constrainCafeCamera, doorFront, polar, qtSeats,
} from './layout'

const cafe = CHURCH.rooms.cafe
const dist = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1])

describe('B1 원형커피숍 배치', () => {
  it('방 설정: 이름·층·원형 바닥·문(약도 계단 4)·도착·장애물', () => {
    expect(cafe.name).toBe('원형커피숍')
    expect(cafe.floorLabel).toBe('B1')
    expect(cafe.shape).toBe('circle')
    expect(cafe.floor).toEqual({ x: 0, z: 0, w: 44, d: 44 }) // 계단 끝까지 (걷기는 cafeWalkable)
    expect(FLOOR_R).toBe(15)
    expect(cafe.doors.map((d) => [d.to, d.pair])).toEqual([
      // 북서 '↑ 1층 로비' 계단은 사용자 요청으로 지웠다
      ['lobby', 'b1-stair-s'], ['foyer', 'cafe-foyer-n'], ['foyer', 'cafe-foyer-s'], ['b2', 'b1-b2-cafe'], ['cafepass', 'cafe-pass'],
    ])
    expect(cafe.spawn).toEqual(stairLanding(CAFE_STAIRS[0]))
    expect(cafe.obstacles).toBe(CAFE_OBSTACLES)
  })

  it('계단은 약도대로: 북서·남서(서쪽 호) → 1F 로비, 북동·남동(동쪽 호) → foyer', () => {
    const at = Object.fromEntries(CAFE_STAIRS.map((s) => [s.pair, stairDoor(s)]))
    expect(at['b1-stair-n']).toBeUndefined() // 북서 계단은 지웠다 (사용자 요청)
    expect(at['b1-stair-s'][0]).toBeLessThan(0)
    expect(at['b1-stair-s'][1]).toBeGreaterThan(0)
    expect(at['cafe-foyer-n'][0]).toBeGreaterThan(0)
    expect(at['cafe-foyer-n'][1]).toBeLessThan(0)
    expect(at['cafe-foyer-s'][0]).toBeGreaterThan(0)
    expect(at['cafe-foyer-s'][1]).toBeGreaterThan(0)
    expect(at['b1-b2-cafe'][0]).toBeGreaterThan(0)
    expect(at['b1-b2-cafe'][1]).toBeLessThan(0)
  })

  it('spawn·도착(landings·arrivals)은 걸을 수 있고 모든 문에서 1.5m 이상, 가운데 단 밖 둘레 길에서 가운데를 본다', () => {
    const pts = [cafe.spawn, ...Object.values(cafe.arrivals!), ...Object.values(cafe.landings!).map((l) => l.at)]
    for (const p of pts) {
      expect(isWalkable(cafe, ...p), `${p}`).toBe(true)
      for (const d of cafe.doors) expect(dist(p, d.at), `${p} vs ${d.at}`).toBeGreaterThanOrEqual(1.5)
      expect(Math.hypot(...p)).toBeGreaterThan(PLATFORM.r + 1)
    }
    for (const l of Object.values(cafe.landings!)) expect(l.facing).toBeCloseTo(Math.atan2(-l.at[0], -l.at[1]))
  })

  it('계단은 걸어서 오르내린다: 둘레 길에서 계단 끝 문까지 곧장 걷고, 디딤판 높이가 단마다 오르거나 내려간다', () => {
    for (const st of CAFE_STAIRS) {
      const door = stairDoor(st)
      expect(Math.hypot(...door)).toBeGreaterThan(FLOOR_R + 3)
      expect(isWalkable(cafe, ...door)).toBe(true)
      expect(cafeFloorY(...door)).toBeCloseTo(st.dir * 12 * 0.3)
      let prev = 0
      for (let r = 13; r <= Math.hypot(...door); r += 0.1) {
        const y = cafeFloorY(...polar(st.bearing, r))
        expect(st.dir * (y - prev)).toBeGreaterThanOrEqual(0)
        prev = y
      }
      // 계단 옆 벽 쪽은 막힘
      expect(isWalkable(cafe, ...polar(st.bearing + 8, 17))).toBe(false)
      const [sx, sz] = stairLanding(st)
      for (let t = 0; t <= 1; t += 0.05) expect(isWalkable(cafe, sx + (door[0] - sx) * t, sz + (door[1] - sz) * t), st.pair).toBe(true)
    }
    expect(STAIRS.bearing).toBe(CAFE_STAIRS[0].bearing)
  })

  it('QT 테이블 3개·양육 테이블 2개 (id 1·2·3 / 1·2)', () => {
    expect(QT_TABLES.map((t) => t.id)).toEqual([1, 2, 3])
    expect(MENTOR_TABLES.map((t) => t.id)).toEqual([1, 2])
  })

  it('모든 테이블 좌석은 걸을 수 있다 (테이블 자체는 막힘)', () => {
    for (const t of QT_TABLES) {
      expect(isWalkable(cafe, t.x, t.z), `qt ${t.id}`).toBe(false)
      for (const s of qtSeats(t)) expect(isWalkable(cafe, ...s), `qt ${t.id} ${s}`).toBe(true)
    }
    for (const t of MENTOR_TABLES) {
      expect(isWalkable(cafe, t.x, t.z), `mentor ${t.id}`).toBe(false)
      for (const s of t.seats) expect(isWalkable(cafe, ...s), `mentor ${t.id} ${s}`).toBe(true)
    }
  })

  it('양육 좌석 두 개는 테이블을 사이에 두고 1.2–2.0m 떨어져 마주본다', () => {
    for (const t of MENTOR_TABLES) {
      const [a, b] = t.seats
      const d = dist(a, b)
      expect(d).toBeGreaterThanOrEqual(1.2)
      expect(d).toBeLessThanOrEqual(2.0)
      // 테이블 중심이 두 좌석 사이(가운데)에 있다
      expect(dist([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], [t.x, t.z])).toBeLessThan(0.05)
    }
  })

  it('테이블끼리 2m 이상 떨어져 있다', () => {
    const all: [number, number][] = [...QT_TABLES, ...MENTOR_TABLES, ...CAFE_TABLES].map((t) => [t.x, t.z])
    for (let i = 0; i < all.length; i++)
      for (let j = i + 1; j < all.length; j++) expect(dist(all[i], all[j]), `${all[i]} ${all[j]}`).toBeGreaterThanOrEqual(2)
  })

  it('COUNTER_SPOT은 걸을 수 있고 다른 곳의 좌석과 겹치지 않는다', () => {
    expect(isWalkable(cafe, COUNTER_SPOT.x, COUNTER_SPOT.z)).toBe(true)
    const seats = [...QT_TABLES.flatMap(qtSeats), ...MENTOR_TABLES.flatMap((t) => t.seats), ...CAFE_TABLES.flatMap((t) => t.seats)]
    for (const s of seats) expect(dist(s, [COUNTER_SPOT.x, COUNTER_SPOT.z])).toBeGreaterThan(1.5)
  })

  it('둘레 준비 중 문: 도서관·열람실·햇볕 트리니티 상담센터 서쪽, 상담실 · 숙소동 북쪽, 화평홀 동쪽, 지상주차장 남쪽', () => {
    expect(HALL_DOORS.map((d) => d.name).sort()).toEqual(['도서관', '상담실 · 숙소동', '열람실', '지상주차장', '햇볕 트리니티 상담센터', '화평홀'].sort())
    const d = Object.fromEntries(HALL_DOORS.map((h) => [h.name, h]))
    expect(d['도서관'].x).toBeLessThan(-10)
    expect(d['열람실'].x).toBeLessThan(-10)
    expect(d['햇볕 트리니티 상담센터'].x).toBeLessThan(-8)
    expect(d['도서관'].z).toBeLessThan(d['열람실'].z) // 도서관이 북쪽
    expect(d['화평홀'].x).toBeGreaterThan(14)
    expect(d['상담실 · 숙소동'].z).toBeLessThan(-10)
    expect(d['지상주차장'].z).toBeGreaterThan(10)
  })

  it('각 둘레 문 앞 1.2m 지점은 걸을 수 있고, 문은 계단과 겹치지 않는다', () => {
    for (const h of HALL_DOORS) {
      const f = doorFront(h, 1.2)
      expect(dist(f, [h.x, h.z])).toBeCloseTo(1.2)
      expect(Math.hypot(...f)).toBeLessThan(Math.hypot(h.x, h.z))
      expect(isWalkable(cafe, ...f), `${h.name} ${f}`).toBe(true)
      for (const st of CAFE_STAIRS) expect(dist([h.x, h.z], stairDoor(st)), `${h.name} vs ${st.pair}`).toBeGreaterThan(3.5)
    }
  })

  it('카메라: 원 벽 안·천장 아래로 붙잡고, 벽에 밀린 만큼 위로 든다', () => {
    const c = { x: 20, y: 2, z: 0 }
    constrainCafeCamera(c, 13, 0)
    expect(Math.hypot(c.x, c.z)).toBeLessThanOrEqual(FLOOR_R - 0.4 + 1e-6)
    expect(c.y).toBeGreaterThan(2)
    expect(c.y).toBeLessThanOrEqual(CEIL.out - 0.35)
    const free = { x: 0, y: 2.5, z: 4 }
    constrainCafeCamera(free, 0, 0)
    expect(free).toEqual({ x: 0, y: 2.5, z: 4 })
  })

  describe('가운데 원목 단 (난간·하얀 기둥·테이블 가득)', () => {
    /** 테이블 하나가 차지하는 원들: 상판(r .42) + 의자마다 (r .3) */
    const all = [
      ...QT_TABLES.map((t) => ({ x: t.x, z: t.z, seats: qtSeats(t) as [number, number][] })),
      ...MENTOR_TABLES.map((t) => ({ x: t.x, z: t.z, seats: t.seats as [number, number][] })),
      ...CAFE_TABLES,
    ]
    const discs = (t: (typeof all)[number]) => [{ x: t.x, z: t.z, r: 0.42 }, ...t.seats.map(([x, z]) => ({ x, z, r: 0.3 }))]
    const near = (b: number, c: number) => Math.abs(((b - c + 540) % 360) - 180)

    it('단 반지름 8–9m, 높이 한 칸(0.1–0.2m), 카운터·둘레 벽까지 3m 이상 길', () => {
      expect(PLATFORM.r).toBeGreaterThanOrEqual(8)
      expect(PLATFORM.r).toBeLessThanOrEqual(9)
      expect(PLATFORM.h).toBeGreaterThanOrEqual(0.1)
      expect(PLATFORM.h).toBeLessThanOrEqual(0.2)
      expect(COUNTER.r0 - PLATFORM.r).toBeGreaterThanOrEqual(3)
      expect(LIGHT_RING.r0).toBeGreaterThanOrEqual(PLATFORM.r)
      expect(DRUM.r).toBeLessThan(PLATFORM.r)
      expect(DRUM.h).toBeGreaterThan(CEIL.inner)
    })

    it('cafeFloorY: 단 위는 PLATFORM.h, 둘레 길은 0', () => {
      expect(cafeFloorY(0, 0)).toBe(PLATFORM.h)
      expect(cafeFloorY(...polar(100, PLATFORM.r - 0.5))).toBe(PLATFORM.h)
      expect(cafeFloorY(...cafe.spawn)).toBe(0)
      expect(cafeFloorY(...COUNTER_SPOT_XZ())).toBe(0)
      expect(cafe.floorY).toBe(cafeFloorY)
    })
    const COUNTER_SPOT_XZ = (): [number, number] => [COUNTER_SPOT.x, COUNTER_SPOT.z]

    it('난간 입구 3–4개: 계단 4개 각각 가까이(15° 안), 카운터 쪽 하나 — 입구는 지나갈 수 있고 나머지 난간은 막힌다', () => {
      expect(OPENINGS.length).toBeGreaterThanOrEqual(3)
      expect(OPENINGS.length).toBeLessThanOrEqual(4)
      for (const st of CAFE_STAIRS) expect(Math.min(...OPENINGS.map((b) => near(b, st.bearing))), st.pair).toBeLessThan(15)
      const counterMid = (COUNTER.b0 + COUNTER.b1) / 2
      expect(Math.min(...OPENINGS.map((b) => near(b, counterMid)))).toBeLessThan(35)
      for (const b of OPENINGS)
        for (let r = PLATFORM.r + 1.2; r >= PLATFORM.r - 1.2; r -= 0.1) expect(isWalkable(cafe, ...polar(b, r)), `opening ${b} r ${r}`).toBe(true)
      const half = ((OPENING_W / 2 + 0.6) / PLATFORM.r) * (180 / Math.PI)
      for (let b = 0; b < 360; b += 1) {
        if (OPENINGS.some((o) => near(b, o) < half)) continue
        expect(isWalkable(cafe, ...polar(b, PLATFORM.r - 0.05)), `rail ${b}`).toBe(false)
      }
    })

    it('각 계단 도착 자리에서 가까운 입구 앞을 거쳐 단 안쪽(반지름 4.5)까지 곧장 걸어 들어갈 수 있다', () => {
      const line = (a: [number, number], b: [number, number], tag: string) => {
        for (let t = 0; t <= 1; t += 0.01) expect(isWalkable(cafe, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), `${tag} t ${t}`).toBe(true)
      }
      for (const st of CAFE_STAIRS) {
        const from = stairLanding(st)
        const o = OPENINGS.reduce((p, b) => (near(b, st.bearing) < near(p, st.bearing) ? b : p))
        const gate = polar(o, PLATFORM.r + 1.2)
        line(from, gate, `${st.pair} → gate`)
        line(gate, polar(o, 4.5), `${st.pair} gate → in`)
      }
      void bearingOf
    })

    it('하얀 원기둥 6–8개가 단 가장자리 안쪽에, 입구는 비워 둔다 (막힘)', () => {
      expect(PILLARS.length).toBeGreaterThanOrEqual(6)
      expect(PILLARS.length).toBeLessThanOrEqual(8)
      expect(PILLAR_R).toBeCloseTo(0.45, 1)
      for (const p of PILLARS) {
        const r = Math.hypot(...p)
        expect(r + PILLAR_R).toBeLessThan(PLATFORM.r)
        expect(r).toBeGreaterThan(PLATFORM.r - 1.2)
        expect(isWalkable(cafe, ...p)).toBe(false)
        for (const o of OPENINGS) expect(near(bearingOf(...p), o), `pillar ${p} vs ${o}`).toBeGreaterThan(12)
      }
    })

    it('단 위 테이블 15개 이상 (일반 + QT 3 + 양육 2), 일반 테이블은 의자 2–4개', () => {
      expect(all.length).toBeGreaterThanOrEqual(15)
      for (const t of all) expect(Math.hypot(t.x, t.z), `${t.x},${t.z}`).toBeLessThan(PLATFORM.r - 1.4)
      for (const t of CAFE_TABLES) {
        expect(t.seats.length).toBeGreaterThanOrEqual(2)
        expect(t.seats.length).toBeLessThanOrEqual(4)
      }
    })

    it('일반 테이블: 테이블은 막히고 의자 자리는 모두 걸을 수 있다 (상판에서 0.82m)', () => {
      for (const t of CAFE_TABLES) {
        expect(isWalkable(cafe, t.x, t.z)).toBe(false)
        for (const s of t.seats) {
          expect(isWalkable(cafe, ...s), `${t.x},${t.z} seat ${s}`).toBe(true)
          expect(dist(s, [t.x, t.z])).toBeCloseTo(0.82, 2)
        }
      }
    })

    it('테이블·의자 사이 통로는 1m 안팎 (0.95m 이상) 비어 있다', () => {
      for (let i = 0; i < all.length; i++)
        for (let j = i + 1; j < all.length; j++)
          for (const a of discs(all[i]))
            for (const b of discs(all[j]))
              expect(Math.hypot(a.x - b.x, a.z - b.z) - a.r - b.r, `${i}-${j}`).toBeGreaterThanOrEqual(0.95)
    })

    it('테이블·의자는 기둥·난간·카운터와 겹치지 않는다', () => {
      const isTable = (o: (typeof CAFE_OBSTACLES)[number]) =>
        all.some((t) => Math.abs((o.x0 + o.x1) / 2 - t.x) < 1e-6 && Math.abs((o.z0 + o.z1) / 2 - t.z) < 1e-6)
      const others = CAFE_OBSTACLES.filter((o) => !isTable(o))
      for (const t of all)
        for (const d of discs(t))
          for (const o of others) {
            const cx = Math.max(o.x0, Math.min(d.x, o.x1)), cz = Math.max(o.z0, Math.min(d.z, o.z1))
            expect(Math.hypot(d.x - cx, d.z - cz), `${d.x},${d.z}`).toBeGreaterThan(d.r)
          }
    })
  })

  it('원형카페 손님 7명(커피·차·책·핸드폰)은 모두 빈 의자에 앉고, 직원 1명은 카운터 뒤에서 안쪽을 본다', () => {
    expect(CAFE_GUESTS).toHaveLength(7)
    expect(new Set(CAFE_GUESTS.map((g) => g.activity))).toEqual(new Set(['coffee', 'tea', 'book', 'phone']))
    for (const s of CAFE_GUEST_SEATS) expect(isWalkable(cafe, ...s)).toBe(true)
    expect(Math.hypot(CAFE_BARISTA.x, CAFE_BARISTA.z)).toBeGreaterThan(COUNTER.r0 + COUNTER.depth)
    expect(Math.hypot(CAFE_BARISTA.x, CAFE_BARISTA.z)).toBeLessThan(FLOOR_R - 0.8)
    expect(CAFE_BARISTA.ry).toBeCloseTo(Math.atan2(-CAFE_BARISTA.x, -CAFE_BARISTA.z))
  })
})
