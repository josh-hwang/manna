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
export const CEIL = { out: 3.3, ring: 3.75, inner: 3.5 }
/** 원을 따라 도는 빛 천장 띠 (유리 조명판) 반지름 범위 */
export const LIGHT_RING = { r0: 7.5, r1: 11 }

const rad = (deg: number) => (deg * Math.PI) / 180
/** 방위각(도)·반지름 → [x, z] */
export function polar(bearing: number, r: number): [number, number] {
  return [r * Math.sin(rad(bearing)), -r * Math.cos(rad(bearing))]
}
/** [x, z] → 방위각(도, 0..360) */
export function bearingOf(x: number, z: number): number {
  return ((Math.atan2(x, -z) * 180) / Math.PI + 360) % 360
}

/** 1층 로비로 올라가는 계단 문 (원 반지름 14 안쪽 — Task 1 판단 P3) */
export const STAIR_DOOR: [number, number] = [7.9, -11.5]
/** 계단: 문 방위 그대로 벽을 뚫고 바깥으로 올라간다 (width m, run 한 칸 깊이, rise 한 칸 높이) */
export const STAIRS = { bearing: bearingOf(...STAIR_DOOR), width: 2.6, r0: 14.55, steps: 12, run: 0.42, rise: 0.3 }
/** 벽에서 계단 자리만 비워 두는 방위 범위 */
export const STAIR_GAP = { b0: STAIRS.bearing - 5.6, b1: STAIRS.bearing + 5.6 }

/** 둘레 홀 문 (지금은 문 + 간판만, 다가가면 '준비 중'). 벽 바로 안쪽 반지름 */
export const DOOR_R = 14.6
export type HallName = '도서관' | '열람실' | '화평홀' | '상담실 · 선교동' | '지상주차장'
export interface HallDoor { name: HallName; x: number; z: number }
/** 문 모양: 유리문 / 나무 양문 / 복도 입구(문 없음) */
export const HALL_DOOR_KIND: Record<HallName, 'glass' | 'wood' | 'corridor'> = {
  도서관: 'glass', 열람실: 'glass', 화평홀: 'wood', '상담실 · 선교동': 'corridor', 지상주차장: 'glass',
}
const hall = (name: HallName, bearing: number): HallDoor => {
  const [x, z] = polar(bearing, DOOR_R)
  return { name, x, z }
}
export const HALL_DOORS: HallDoor[] = [
  hall('상담실 · 선교동', 0),
  hall('화평홀', 90),
  hall('지상주차장', 180),
  hall('열람실', 252),
  hall('도서관', 292),
]
/** 문 폭 (벽을 따라) */
export const HALL_DOOR_W = 2.6

/** 문에서 원 중심 쪽으로 m 만큼 들어온 지점 */
export function doorFront(d: { x: number; z: number }, m: number): [number, number] {
  const r = Math.hypot(d.x, d.z)
  const k = (r - m) / r
  return [d.x * k, d.z * k]
}

/** 둥근 나무 커피 카운터 (벽을 따라 남서쪽): 앞면 반지름 r0, 상판 깊이 depth, 나무 부분 b0..bFridge, 진열 냉장고 bFridge..b1 */
export const COUNTER = { r0: 12, depth: 0.7, b0: 198, bFridge: 227, b1: 238, h: 1.05 }
/** 카운터 앞 '커피 받기' 지점 */
const [csx, csz] = polar(218, 10.6)
export const COUNTER_SPOT = { x: csx, z: csz }

/** 둘레 화강암 원기둥 (방위각) */
export const COLUMN_R = 0.42
export const COLUMN_RING = 14.45
export const COLUMN_BEARINGS = [20, 46, 120, 150, 166, 194, 244, 280, 340]
export const COLUMNS: [number, number][] = COLUMN_BEARINGS.map((b) => polar(b, COLUMN_RING))

/** "도서관" 금색 글씨 둥근 화강암 벽 (벽보다 조금 안쪽으로 튀어나온 곡면) + 앞 나무 장 */
export const LIB_WALL = { b0: 300, b1: 333, r: 14.55 }
export const LIB_CABINET = { bearing: 318, r: 14.05, w: 1.5, d: 0.6, h: 0.85 }
/** 선교 포스터 벽 (북동) */
export const POSTER = { b0: 52, b1: 82, y0: 0.35, y1: 2.85 }
/** 세로 안내 화면 (서쪽, 열람실과 도서관 사이) */
export const SIGNAGE = { bearing: 268, r: 14.3, w: 0.62, h: 1.8 }
/** 전단 꽂이 (북쪽 상담실 복도 옆) */
export const RACK = { bearing: 350, r: 14.25, w: 0.8, d: 0.45, h: 1.45 }

/** 하얀 둥근 테이블 반지름·높이, 의자는 테이블 중심에서 좌우로 SEAT_DX */
export const TABLE_R = 0.42
export const TABLE_H = 0.74
export const SEAT_DX = 0.82

/** QT 테이블 3개 (하얀 둥근 테이블 + 나무 의자 2) — 가운데 빛 천장 아래 */
export const QT_TABLES: { id: 1 | 2 | 3; x: number; z: number }[] = [
  { id: 1, x: -3.6, z: 0.6 },
  { id: 2, x: 3.4, z: 0.6 },
  { id: 3, x: -7, z: 4.6 },
]
/** QT 테이블 의자 자리 (테이블 서·동) */
export function qtSeats(t: { x: number; z: number }): [[number, number], [number, number]] {
  return [[t.x - SEAT_DX, t.z], [t.x + SEAT_DX, t.z]]
}

/** 양육 테이블 2개 (2인). seats[0]=양육자, seats[1]=동반자 — 테이블을 사이에 두고 마주본다 */
const mentor = (id: 1 | 2, x: number, z: number) => ({
  id, x, z, seats: [[x - SEAT_DX, z], [x + SEAT_DX, z]] as [[number, number], [number, number]],
})
export const MENTOR_TABLES: { id: 1 | 2; x: number; z: number; seats: [[number, number], [number, number]] }[] = [
  mentor(1, 4.6, 7.4),
  mentor(2, -0.6, 10),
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

export const CAFE_OBSTACLES: Box[] = [
  // 카운터 + 진열 냉장고 + 안쪽 일하는 자리
  ...arcBoxes(COUNTER.r0 - 0.05, DOOR_R, COUNTER.b0, COUNTER.b1),
  // 테이블 (의자는 앉는 자리라 막지 않는다)
  ...[...QT_TABLES, ...MENTOR_TABLES].map((t) => centered(t.x, t.z, TABLE_R * 2, TABLE_R * 2)),
  // 둘레 원기둥
  ...COLUMNS.map(([x, z]) => centered(x, z, COLUMN_R * 2, COLUMN_R * 2)),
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
  cam.y = Math.max(0.8, Math.min(CEIL.out - 0.35, cam.y))
}
