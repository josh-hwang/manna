/**
 * B1 원형커피숍 배치 데이터 — docs/reference/phase2/cafe-layout.html (사용자 승인 시안) + b1-directory.jpg.
 * 좌표계: x 서(-)↔동(+), z 북(-)=상담실·선교동 복도 ↔ 남(+)=지상주차장, 바닥 y=0, 원 중심 (0,0) 반지름 15.
 * 둘레 위치는 방위각(도, 북=0 → 동=90 → 남=180 → 서=270, 위에서 보면 시계 방향)으로 적는다.
 * 순수 데이터라 three 없이 테스트한다.
 */
import type { Box } from '../../../config/church'

/** 바닥(=벽) 반지름. 걸을 수 있는 곳은 반지름 14 안쪽 (church.isWalkable) */
export const FLOOR_R = 15

/** 천장 높이: 둘레(벽 쪽) / 빛 천장 띠 / 가운데 원 */
/** (사용자 요청으로 1.2m 높였다: 3.3/3.75/3.5 → 4.5/4.95/4.7) */
export const CEIL = { out: 4.5, ring: 4.95, inner: 4.7 }
/** 원을 따라 도는 빛 천장 띠 (유리 조명판) 반지름 범위 — 영상처럼 가운데 단 바깥 둘레 길 위 */
export const LIGHT_RING = { r0: 9.3, r1: 11.8 }

/**
 * 가운데 원목 단 (cafe-center.jpg): 둘레 화강암 길보다 한 칸(h) 높은 짙은 원목 바닥, 가장자리에 짙은 철 난간.
 * 난간 입구는 OPENINGS 방위 (계단 쪽·화평홀 쪽·카운터 쪽·도서관 쪽).
 */
export const PLATFORM = { r: 9, h: 0.15 }
/** 난간: 단 가장자리 바로 안쪽, 가로대 두 줄 */
export const RAIL = { r: PLATFORM.r - 0.08, h: 0.92 }
/** 난간 입구 폭 (m, 단 가장자리를 따라) */
export const OPENING_W = 2
/** 단 위 천장의 오목한 둥근 드럼 (가장자리에 호박빛 코브 조명) */
export const DRUM = { r: 5.4, h: 5.15 }

const rad = (deg: number) => (deg * Math.PI) / 180
/** 방위각(도)·반지름 → [x, z] */
export function polar(bearing: number, r: number): [number, number] {
  return [r * Math.sin(rad(bearing)), -r * Math.cos(rad(bearing))]
}
/** [x, z] → 방위각(도, 0..360) */
export function bearingOf(x: number, z: number): number {
  return ((Math.atan2(x, -z) * 180) / Math.PI + 360) % 360
}

/**
 * 둘레 계단 4개 (교회 약도 B1): 북서·남서 → 1층 로비 곡선 계단 밑 계단실(위로),
 * 북동·남동 → 화평홀 옆 화평홀·기쁨홀 로비(foyer, 아래로). 벽을 뚫고 바깥으로 이어진다.
 * pair 는 건너편 방 문과 같은 이름 (church.ts 문 짝)
 */
export interface CafeStair { bearing: number; to: 'lobby' | 'foyer' | 'b2'; pair: string; dir: 1 | -1; label: string }
export const CAFE_STAIRS: CafeStair[] = [
  // (북서 322° '↑ 1층 로비' 계단은 사용자 요청으로 지웠다 — 1F 로비 북쪽 계단실과 함께)
  // (남서 214° '↑ 1층 로비' 계단도 사용자 요청으로 지웠다 — 1F 로비 남쪽 계단실은 이제 B1 화평홀 가는 길(feat/sojeong/sarangstair))
  { bearing: 45, to: 'foyer', pair: 'cafe-foyer-n', dir: -1, label: '↓ 화평홀 · 기쁨홀' },
  { bearing: 135, to: 'foyer', pair: 'cafe-foyer-s', dir: -1, label: '↓ 화평홀 · 기쁨홀' },
  { bearing: 30, to: 'b2', pair: 'b1-b2-cafe', dir: -1, label: '↓ B2 드림홀 · 식당' },
]
/** 계단 모양 (width m, run 한 칸 깊이, rise 한 칸 높이). 위로 가는 계단은 r0 에서, 아래로 가는 계단은 벽(FLOOR_R)에서 시작 */
export const STAIR_SHAPE = { width: 2.6, r0: 14.55, steps: 12, run: 0.42, rise: 0.3 }
/**
 * 계단은 걸어서 오르내린다 (순간이동 없음): 계단 첫 단(위로는 r0, 아래로는 벽 FLOOR_R)부터 끝까지 디딤판 위를 걷고,
 * 계단 끝 문을 밟으면 건너편 방 계단 위로 이어진다. 건너편에서 오면 이 계단 위(끝에서 STAIR_ARRIVE_BACK m 안쪽)에 계단 아래를 보고 선다.
 */
export const stairStart = (s: CafeStair) => (s.dir > 0 ? STAIR_SHAPE.r0 : FLOOR_R)
export const stairEnd = (s: CafeStair) => stairStart(s) + STAIR_SHAPE.run * STAIR_SHAPE.steps
export const STAIR_ARRIVE_BACK = 2.2
/** 계단 끝 문 */
export const stairDoor = (s: CafeStair) => polar(s.bearing, stairEnd(s) - 0.4)
/** 건너편 방에서 계단으로 내려/올라와 이어서 서는 곳 (계단 위) */
export const stairArrive = (s: CafeStair) => polar(s.bearing, stairEnd(s) - STAIR_ARRIVE_BACK)
/** 처음 들어오는 곳 (둘레 길, 원 가운데를 본다) */
export const stairLanding = (s: CafeStair) => polar(s.bearing, 11.8)
/** 계단 디딤판 위인가 → 그 계단과 계단 방향 거리(원 중심에서) */
export function onCafeStair(x: number, z: number): { s: CafeStair; along: number } | null {
  for (const s of CAFE_STAIRS) {
    const [ux, uz] = polar(s.bearing, 1)
    const along = x * ux + z * uz
    const lateral = Math.abs(x * -uz + z * ux)
    if (lateral <= STAIR_SHAPE.width / 2 - 0.3 && along >= 13.5 && along <= stairEnd(s) - 0.25) return { s, along }
  }
  return null
}
/** 걸을 수 있나: 원 안(벽에서 1m) 또는 계단 디딤판 위 */
export function cafeWalkable(x: number, z: number): boolean {
  return Math.hypot(x, z) <= FLOOR_R - 1 || !!onCafeStair(x, z)
}
/** 벽에서 계단 자리를 비우는 방위 반폭 */
export const STAIR_GAP_HALF = 5.6
/** (예전 이름) 북서 계단 */
export const STAIRS = { ...STAIR_SHAPE, bearing: CAFE_STAIRS[0].bearing }
/** 난간 입구 방위 (가운데 단 테이블 배치가 이 사이를 비워 둔다) */
export const OPENINGS = [34.5, 125, 218, 310]
/** 단 가장자리 하얀 원기둥 (아래 1/3 원목 감싸기) — 입구를 피해 45° 간격 */
export const PILLAR_R = 0.45
export const PILLAR_RING = PLATFORM.r - 0.6
export const PILLARS: [number, number][] = [10, 55, 100, 145, 190, 235, 280, 325].map((b) => polar(b, PILLAR_RING))
/** 서 있는 곳의 바닥 높이: 가운데 단 위면 한 칸 위 */
export function cafeFloorY(x: number, z: number): number {
  const o = onCafeStair(x, z)
  if (o) {
    const u = o.along - stairStart(o.s)
    if (u <= 0) return 0
    const i = Math.min(STAIR_SHAPE.steps, Math.floor(u / STAIR_SHAPE.run) + 1)
    return o.s.dir * i * STAIR_SHAPE.rise
  }
  return Math.hypot(x, z) < PLATFORM.r ? PLATFORM.h : 0
}

/** 둘레 홀 문 (지금은 문 + 간판만, 다가가면 '준비 중'). 벽 바로 안쪽 반지름 */
export const DOOR_R = 14.6
export type HallName = '도서관' | '열람실' | '상담실 · 숙소동' | '지상주차장' | '햇볕 트리니티 상담센터' | '화평홀'
export interface HallDoor { name: HallName; x: number; z: number }
/** 문 모양: 유리문 / 나무 양문 / 복도 입구(문 없음) */
export const HALL_DOOR_KIND: Record<HallName, 'glass' | 'wood' | 'corridor'> = {
  도서관: 'glass', 열람실: 'glass', '상담실 · 숙소동': 'corridor', 지상주차장: 'glass', '햇볕 트리니티 상담센터': 'glass', 화평홀: 'wood',
}
const hall = (name: HallName, bearing: number): HallDoor => {
  const [x, z] = polar(bearing, DOOR_R)
  return { name, x, z }
}
export const HALL_DOORS: HallDoor[] = [
  hall('상담실 · 숙소동', 0),
  hall('화평홀', 90),
  hall('지상주차장', 180),
  hall('햇볕 트리니티 상담센터', 234),
  hall('열람실', 256),
  hall('도서관', 292),
]
/**
 * 실제로 열린 둘레 문 ('준비 중' 아님): 남쪽 '지상주차장' 유리문 → B1 원형커피숍 앞 통로 (pair 'cafe-pass').
 * 통로에서 파란 유리 지붕길로 바깥 큰 돌계단 쉼 단, 유리 지붕 큰 계단으로 사랑홀 앞 광장에 간다.
 */
export const OPEN_HALL_DOORS: HallName[] = ['지상주차장']
export const PASS_DOOR: [number, number] = [0, FLOOR_R - 0.6]
export const PASS_LANDING: [number, number] = [0, 12.2]
/** 문 폭 (벽을 따라) */
export const HALL_DOOR_W = 2.6

/** 동쪽 화평홀 회색 둥근 벽 (약도의 회색 호) */
export const HWAPYEONG_WALL = { b0: 52, b1: 128, r: 14.55 }

/** 문에서 원 중심 쪽으로 m 만큼 들어온 지점 */
export function doorFront(d: { x: number; z: number }, m: number): [number, number] {
  const r = Math.hypot(d.x, d.z)
  const k = (r - m) / r
  return [d.x * k, d.z * k]
}

/** 둥근 나무 커피 카운터 (벽을 따라 남동쪽, 남동 계단과 지상주차장 사이): 앞면 반지름 r0, 상판 깊이 depth, 나무 부분 b0..bFridge, 진열 냉장고 bFridge..b1 */
export const COUNTER = { r0: 12, depth: 0.7, b0: 146, bFridge: 163, b1: 172, h: 1.05 }
/** 카운터 앞 '커피 받기' 지점 */
const [csx, csz] = polar(157, 10.6)
export const COUNTER_SPOT = { x: csx, z: csz }

/** 둘레 화강암 원기둥 (방위각) */
export const COLUMN_R = 0.42
export const COLUMN_RING = 14.45
export const COLUMN_BEARINGS = [20, 70, 110, 194, 244, 280, 330]
export const COLUMNS: [number, number][] = COLUMN_BEARINGS.map((b) => polar(b, COLUMN_RING))

/** "도서관" 금색 글씨 둥근 화강암 벽 (벽보다 조금 안쪽으로 튀어나온 곡면) + 앞 나무 장 */
export const LIB_WALL = { b0: 298, b1: 315, r: 14.55 }
export const LIB_CABINET = { bearing: 306, r: 14.05, w: 1.5, d: 0.6, h: 0.85 }
/** 선교 포스터 벽 (북북서, 북서 계단과 상담실 복도 사이) */
export const POSTER = { b0: 333, b1: 352, y0: 0.35, y1: 2.85 }
/** 세로 안내 화면 (서쪽, 열람실과 도서관 사이 — 약도의 엘리베이터 자리) */
export const SIGNAGE = { bearing: 268, r: 14.3, w: 0.62, h: 1.8 }
/** 전단 꽂이 (열람실과 세로 안내 화면 사이) */
export const RACK = { bearing: 264.5, r: 14.25, w: 0.8, d: 0.45, h: 1.45 }

/** 하얀 둥근 테이블 반지름·높이, 의자는 테이블 중심에서 좌우로 SEAT_DX */
export const TABLE_R = 0.42
export const TABLE_H = 0.74
export const SEAT_DX = 0.82

/**
 * 가운데 단 테이블 배치 (cafe-center.jpg 처럼 빽빽하게):
 *  - 한가운데 1 (의자 4)
 *  - 안쪽 고리 반지름 RING_B 에 7 (QT 3 = 의자 서·동 2, 나머지 의자 4)
 *  - 바깥 고리 반지름 RING_C 에 11 (양육 2 = 의자 서·동 2, 나머지는 고리를 따라 의자 2 + 안쪽 1). 난간 입구 앞은 비운다.
 * 의자는 테이블 중심에서 SEAT_DX, 테이블마다 조금씩(±15° 안) 돌려 놓는다 — 테이블 장애물 상자(0.42+여유 0.3)에 걸리지 않는 범위.
 */
const RING_B = 3.6
const RING_C = 6.9
const r2 = (v: number) => Math.round(v * 100) / 100
type Dir = 'N' | 'E' | 'S' | 'W'
const DIR_DEG: Record<Dir, number> = { S: 0, E: 90, N: 180, W: 270 }
/** 테이블 (x,z) 의 dirs 방향 의자 자리 (rot 도만큼 돌림). S = +z 쪽 */
function seatsAround(x: number, z: number, dirs: Dir[], rot = 0): [number, number][] {
  return dirs.map((d) => {
    const a = rad(DIR_DEG[d] + rot)
    return [x + SEAT_DX * Math.sin(a), z + SEAT_DX * Math.cos(a)]
  })
}
const at = (b: number, r: number): [number, number] => {
  const [x, z] = polar(b, r)
  return [r2(x), r2(z)]
}
const RING_B_BEARINGS = Array.from({ length: 7 }, (_, k) => 8 + (k * 360) / 7)
const RING_C_BEARINGS = [52.5, 79.75, 107, 143, 171.5, 200, 236, 264, 292, 330, 358]

/** QT 테이블 3개 (하얀 둥근 테이블 + 나무 의자 2) — 단 안쪽 고리, 가운데 드럼 조명 아래 */
export const QT_TABLES: { id: 1 | 2 | 3; x: number; z: number }[] = ([1, 3, 5] as const).map((k, i) => {
  const [x, z] = at(RING_B_BEARINGS[k], RING_B)
  return { id: (i + 1) as 1 | 2 | 3, x, z }
})
/** QT 테이블 의자 자리 (테이블 서·동) */
export function qtSeats(t: { x: number; z: number }): [[number, number], [number, number]] {
  return [[t.x - SEAT_DX, t.z], [t.x + SEAT_DX, t.z]]
}

/** 양육 테이블 2개 (2인). seats[0]=양육자, seats[1]=동반자 — 테이블을 사이에 두고 마주본다 */
const mentor = (id: 1 | 2, [x, z]: [number, number]) => ({
  id, x, z, seats: [[x - SEAT_DX, z], [x + SEAT_DX, z]] as [[number, number], [number, number]],
})
/** 단 바깥 고리의 남쪽·북쪽 (고리를 따라 서·동으로 마주앉는 자리) */
export const MENTOR_TABLES: { id: 1 | 2; x: number; z: number; seats: [[number, number], [number, number]] }[] = [
  mentor(1, at(171.5, RING_C)),
  mentor(2, at(358, RING_C)),
]

/** 그냥 앉아 커피 마시고 이야기하는 하얀 원탁 (의자 2–4) */
export interface CafeTable { x: number; z: number; seats: [number, number][] }
export const CAFE_TABLES: CafeTable[] = [
  { x: 0, z: 0, seats: seatsAround(0, 0, ['N', 'E', 'S', 'W'], 10) },
  ...RING_B_BEARINGS.flatMap((b, k): CafeTable[] => {
    if (k % 2 === 1) return [] // QT 자리
    const [x, z] = at(b, RING_B)
    return [{ x, z, seats: seatsAround(x, z, ['N', 'E', 'S', 'W'], k * 5 - 8) }]
  }),
  ...RING_C_BEARINGS.flatMap((b): CafeTable[] => {
    if (b === 171.5 || b === 358) return [] // 양육 자리
    const [x, z] = at(b, RING_C)
    const ns = Math.abs(Math.cos(rad(b))) > Math.SQRT1_2 // 남·북쪽이면 고리가 동서로 흐른다
    const pair: Dir[] = ns ? ['W', 'E'] : ['N', 'S']
    const inward: Dir = ns ? (Math.cos(rad(b)) > 0 ? 'S' : 'N') : Math.sin(rad(b)) > 0 ? 'W' : 'E'
    return [{ x, z, seats: seatsAround(x, z, [...pair, inward]) }]
  }),
]

const box = (x0: number, x1: number, z0: number, z1: number): Box => ({ x0, x1, z0, z1 })
const centered = (x: number, z: number, w: number, d: number) => box(x - w / 2, x + w / 2, z - d / 2, z + d / 2)

/** 고리 조각(r0..r1, b0..b1)을 step 도 간격 상자들로 덮는다 (Box 는 축 정렬이라 잘게 나눈다) */
export function arcBoxes(r0: number, r1: number, b0: number, b1: number, step = 2.5): Box[] {
  const out: Box[] = []
  for (let a = b0; a < b1 - 1e-9; a += step) {
    const e = Math.min(b1, a + step)
    const pts = [a, (a + e) / 2, e].flatMap((b) => [polar(b, r0), polar(b, r1)])
    const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1])
    out.push(box(Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)))
  }
  return out
}

/** 서 있는 물체 하나 (방위·반지름에 놓인 w×d 상자)를 감싸는 축 정렬 상자 */
function standing(bearing: number, r: number, w: number, d: number): Box {
  const [x, z] = polar(bearing, r)
  const a = rad(bearing)
  const hx = (Math.abs(Math.cos(a)) * w + Math.abs(Math.sin(a)) * d) / 2
  const hz = (Math.abs(Math.sin(a)) * w + Math.abs(Math.cos(a)) * d) / 2
  return box(x - hx, x + hx, z - hz, z + hz)
}

/** 난간이 이어지는 방위 구간들 (입구 사이) */
export function railSpans(): [number, number][] {
  const half = (OPENING_W / 2 / RAIL.r) * (180 / Math.PI)
  const o = [...OPENINGS].sort((a, b) => a - b)
  return o.map((b, i) => [b + half, (i + 1 < o.length ? o[i + 1] : o[0] + 360) - half])
}

export const CAFE_OBSTACLES: Box[] = [
  // 카운터 + 진열 냉장고 + 안쪽 일하는 자리
  ...arcBoxes(COUNTER.r0 - 0.05, DOOR_R, COUNTER.b0, COUNTER.b1),
  // 테이블 (의자는 앉는 자리라 막지 않는다)
  ...[...QT_TABLES, ...MENTOR_TABLES, ...CAFE_TABLES].map((t) => centered(t.x, t.z, TABLE_R * 2, TABLE_R * 2)),
  // 둘레 원기둥 · 단 가장자리 하얀 기둥
  ...COLUMNS.map(([x, z]) => centered(x, z, COLUMN_R * 2, COLUMN_R * 2)),
  ...PILLARS.map(([x, z]) => centered(x, z, PILLAR_R * 2, PILLAR_R * 2)),
  // 단 난간 (입구만 비움)
  ...railSpans().flatMap(([b0, b1]) => arcBoxes(RAIL.r - 0.04, RAIL.r + 0.04, b0, b1, 2)),
  // 도서관 앞 나무 장 · 세로 안내 화면 · 전단 꽂이
  standing(LIB_CABINET.bearing, LIB_CABINET.r, LIB_CABINET.w, LIB_CABINET.d),
  standing(SIGNAGE.bearing, SIGNAGE.r, SIGNAGE.w + 0.1, 0.4),
  standing(RACK.bearing, RACK.r, RACK.w, RACK.d),
]

/**
 * 커피숍 카메라: 원 벽 안쪽 0.4m 로 붙잡고, 벽에 막혀 못 물러난 만큼의 0.6배 위로 든다(벽 가까이서도 내 등에 붙지 않게).
 * 높이는 둘레 천장(가장 낮은 곳) 아래.
 */
export function constrainCafeCamera(cam: { x: number; y: number; z: number }, px: number, pz: number) {
  const max = FLOOR_R - 0.4
  const r = Math.hypot(cam.x, cam.z)
  if (r > max) {
    const h0 = Math.hypot(cam.x - px, cam.z - pz)
    cam.x *= max / r
    cam.z *= max / r
    const h1 = Math.hypot(cam.x - px, cam.z - pz)
    if (h1 < h0) cam.y += (h0 - h1) * 0.6
  }
  // 계단을 내려가는 사람을 따라 아래로도 (계단실 바닥 높이 + 0.8)
  cam.y = Math.max(Math.min(0.8, cafeFloorY(px, pz) + 0.8), Math.min(CEIL.out - 0.35, cam.y))
}
