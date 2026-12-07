/**
 * 1F → B1 선교동 · 두란노홀 — 사용자가 보낸 영상 '사랑홀에서 큐티나눔방 두란노홀 가는길' 재현 (초 = 영상 시각).
 * 광장 통로 끝(7s) → 부채꼴 돌 안뜰(8~10s) → 안뜰 오른쪽 안쪽 둥근 단·나무 차양 유리문(11~12s) → 나무 살 기둥 로비·게시판(13s)
 * → 오른쪽에 난간이 있는 내려가는 계단(14s) → 둥근 벽 계단참(15s) → 흰 문(16s) → B1 노란 벽 공간 → 흰 문 큐티나눔방(17s) · 유리문 두란노홀(19~21s).
 * 좌표계: x 서(-) ↔ 동(+), z 북(-) ↔ 남(+). 남쪽 끝이 광장 쪽. 1층 y=0, 지하 y=B1_Y. 순수 데이터라 three 없이 테스트한다.
 */
import type { Box } from '../../../config/church'

export const B1_Y = -3.6
export const CEIL = 4.2
export const B1_CEIL = B1_Y + 3.3
/** 바깥(안뜰) 카메라 천장 */
export const SKY_CEIL = 9
export const PASS_CEIL = 4.5
/** 내려가는 계단: 동쪽으로 x0(1층) → x1(지하) */
export const STAIR = { x0: 23, x1: 31, z0: 0, z1: 3.2, n: 20 }
/** 둥근 벽 계단참 (중심에서 r 안, 중심의 북동쪽 1/4) */
export const TURN = { x: 31, z: 3.2, r: 3.4 }

/** 걸을 수 있는 칸. 서로 겹치는 곳으로 이어진다. ceil = 그 칸의 천장 */
export interface Area { name: string; x0: number; x1: number; z0: number; z1: number; indoor: boolean; ceil: number }
export const AREAS: Area[] = [
  { name: '연결 통로', x0: -3.2, x1: 3.4, z0: 27.8, z1: 36, indoor: true, ceil: PASS_CEIL },
  { name: '안뜰', x0: -8.6, x1: 8.6, z0: 1, z1: 28, indoor: false, ceil: SKY_CEIL },
  { name: '선교동 입구', x0: 8, x1: 9.8, z0: 1.9, z1: 5.1, indoor: true, ceil: 3.4 },
  { name: '선교동 로비', x0: 9.4, x1: 22.6, z0: -4.6, z1: 8.6, indoor: true, ceil: CEIL },
  { name: '내려가는 계단', x0: 22.4, x1: 31.2, z0: 0.35, z1: 2.8, indoor: true, ceil: CEIL },
  { name: '계단참', x0: 31, x1: 34.1, z0: 0.1, z1: 3.2, indoor: true, ceil: CEIL },
  { name: 'B1 출입문', x0: 31.6, x1: 33.6, z0: 2.6, z1: 4.2, indoor: true, ceil: B1_CEIL },
  { name: '두란노홀 · 큐티나눔방 앞', x0: 27.9, x1: 40.6, z0: 3.9, z1: 12.7, indoor: true, ceil: B1_CEIL },
  { name: '두란노홀 문', x0: 40.2, x1: 42, z0: 7.2, z1: 9.8, indoor: true, ceil: B1_CEIL },
  { name: '큐티나눔방 문', x0: 35.2, x1: 36.8, z0: 12.3, z1: 14, indoor: true, ceil: B1_CEIL },
  { name: '두란노홀', x0: 41.6, x1: 54.6, z0: 2.4, z1: 14.6, indoor: true, ceil: B1_CEIL },
  { name: '큐티나눔방', x0: 28.4, x1: 40.8, z0: 13.6, z1: 23.6, indoor: true, ceil: B1_CEIL },
]
export const FLOOR = { x: 23, z: 15, w: 68, d: 44 }

const inArea = (a: Area, x: number, z: number) =>
  x >= a.x0 && x <= a.x1 && z >= a.z0 && z <= a.z1 && (a.name !== '계단참' || Math.hypot(x - TURN.x, z - TURN.z) <= TURN.r - 0.3)
export const areaAt = (x: number, z: number): Area | undefined => {
  const hits = AREAS.filter((a) => inArea(a, x, z))
  // 문·계단보다 방 이름이 먼저
  return hits.find((a) => a.name === '두란노홀' || a.name === '큐티나눔방') ?? hits[0]
}
export const seongyoWalkable = (x: number, z: number) => AREAS.some((a) => inArea(a, x, z))

/** 바닥 높이: 1층 0, 계단은 한 단씩, 계단 동쪽과 그 남쪽 방들은 지하 */
export function seongyoFloorAt(x: number, z: number): number {
  if (z > STAIR.z1 && x > 25) return B1_Y
  if (x <= STAIR.x0) return 0
  if (x >= STAIR.x1) return B1_Y
  return (B1_Y * Math.min(STAIR.n, Math.floor(((x - STAIR.x0) / (STAIR.x1 - STAIR.x0)) * STAIR.n) + 1)) / STAIR.n
}

export const ENTRY_DOOR: [number, number] = [0, 35.4]
export const ENTRY_LAND: [number, number] = [0, 32.6]

/** 보이는 벽 (걷기는 AREAS 가 막는다) */
export type WallKind = 'white' | 'cream' | 'yellow' | 'beige' | 'brown' | 'glass'
export interface Wall { b: Box; y0: number; y1: number; kind: WallKind }
const wall = (kind: WallKind, x0: number, x1: number, z0: number, z1: number, y0: number, y1: number): Wall => ({ b: { x0, x1, z0, z1 }, y0, y1, kind })
const b1 = (kind: WallKind, x0: number, x1: number, z0: number, z1: number, up = 0) => wall(kind, x0, x1, z0, z1, B1_Y + up, B1_CEIL)
export const WALLS: Wall[] = [
  // 안뜰: 왼쪽 건물 · 오른쪽 4층 건물 (입구 문 z 1.7..5.3) · 통로 건물 · 북쪽 안쪽 건물
  wall('beige', -20, -9, 6, 28, 0, 10),
  wall('beige', 9, 9.3, 5.3, 28, 0, 14),
  wall('beige', 9, 9.3, 1.7, 5.3, 3.2, 14),
  wall('beige', 9, 9.3, -14, 1.7, 0, 14),
  wall('beige', -20, -3.6, 28, 28.3, 0, 10),
  wall('beige', 3.8, 9.3, 28, 28.3, 0, 10),
  wall('beige', -3.6, 3.8, 28, 28.3, PASS_CEIL, 10),
  wall('beige', -16, 9, -14.5, -14, 0, 13),
  // 통로 왼쪽 돌벽 · 오른쪽 짙은 유리
  wall('cream', -3.9, -3.6, 28, 37, 0, PASS_CEIL),
  wall('glass', 3.8, 4, 28, 37, 0, PASS_CEIL),
  // 로비 (동쪽 벽에 계단 입구 z 0..3.2)
  wall('cream', 9, 23, -5.3, -5, 0, CEIL),
  wall('cream', 9, 23, 9, 9.3, 0, CEIL),
  wall('brown', 23, 23.3, -5, 0, 0, CEIL),
  wall('brown', 23, 23.3, 3.2, 9, 0, CEIL),
  wall('brown', 23, 23.3, 0, 3.2, 3, CEIL),
  // 계단실 양옆 · 계단참 남벽 (흰 문 x 31.4..33.8)
  wall('cream', 23, 31, -0.3, 0, B1_Y, CEIL),
  wall('cream', 23, 31.4, 3.2, 3.6, B1_Y, CEIL),
  wall('cream', 33.8, 41, 3.2, 3.6, B1_Y, CEIL),
  wall('cream', 31.4, 33.8, 3.2, 3.6, B1_Y + 2.4, CEIL),
  // B1 노란 공간
  b1('yellow', 27.3, 31.4, 3.6, 3.66),
  b1('yellow', 33.8, 41, 3.6, 3.66),
  b1('yellow', 31.4, 33.8, 3.6, 3.66, 2.4),
  b1('yellow', 27.2, 27.5, 3.6, 13.3),
  b1('yellow', 41, 41.3, 2, 6.9),
  b1('yellow', 41, 41.3, 10.1, 15),
  b1('yellow', 41, 41.3, 6.9, 10.1, 2.6),
  b1('yellow', 27.2, 35, 13, 13.3),
  b1('yellow', 37, 41, 13, 13.3),
  b1('yellow', 35, 37, 13, 13.3, 2.4),
  // 두란노홀 · 큐티나눔방
  b1('white', 41.3, 55, 1.7, 2),
  b1('white', 41.3, 55, 15, 15.3),
  b1('white', 55, 55.3, 2, 15),
  b1('white', 27.7, 28, 13.3, 24),
  b1('white', 41.2, 41.5, 15.3, 24),
  b1('white', 27.7, 41.5, 24, 24.3),
]

/**
 * 베이지 건물 창문: 벽 무늬에 그리면 모서리·입구에서 잘리므로 벽면마다 폭에 맞춰 따로 놓는다 (사용자 요청).
 * 벽면 = 고정 좌표 at (axis 'x' 면은 u=z, 'z' 면은 u=x), 바깥 방향 out, 보이는 범위 u0..u1, 높이 h, 비울 곳 holes(문·통로·차양).
 */
export const WINDOW = 1.5
export const WINDOW_ROWS = [1.75, 5.5, 8.7, 11.9]
export interface Facade { axis: 'x' | 'z'; at: number; out: 1 | -1; u0: number; u1: number; h: number; pitch?: number; holes?: { u0: number; u1: number; y1: number }[] }
export const FACADES: Facade[] = [
  // 안뜰: 남쪽(연결 통로) · 왼쪽 건물 · 오른쪽 4층 건물(입구와 차양) · 북쪽 · 왼쪽 건물 옆면
  { axis: 'z', at: 28, out: -1, u0: -9, u1: 9, h: 10, holes: [{ u0: -3.6, u1: 3.8, y1: PASS_CEIL }] },
  { axis: 'x', at: -9, out: 1, u0: 6, u1: 28, h: 10 },
  { axis: 'x', at: 9, out: -1, u0: -14, u1: 28, h: 14, holes: [{ u0: -1.5, u1: 7.5, y1: 3.75 }] },
  { axis: 'z', at: -14, out: 1, u0: -16, u1: 9, h: 13 },
  { axis: 'z', at: 6, out: -1, u0: -20, u1: -9, h: 10 },
  // 선교동 로비 안쪽: 입구 문 양옆
  { axis: 'x', at: 9.3, out: 1, u0: -5, u1: 1.7, h: CEIL, pitch: 3 },
  { axis: 'x', at: 9.3, out: 1, u0: 5.3, u1: 9, h: CEIL, pitch: 3 },
]
/** 창문 가운데들: 벽 폭을 고르게 나눠 놓고, 비울 곳에 걸치는 자리는 건너뛴다 */
export function facadeWindows(f: Facade): { u: number; y: number }[] {
  const len = f.u1 - f.u0, n = Math.max(1, Math.floor(len / (f.pitch ?? 3.4))), half = WINDOW / 2
  const out: { u: number; y: number }[] = []
  for (const y of WINDOW_ROWS) {
    if (y + half > f.h - 0.2) continue
    for (let i = 0; i < n; i++) {
      const u = f.u0 + ((i + 0.5) * len) / n
      if (f.holes?.some((o) => u + half > o.u0 - 0.2 && u - half < o.u1 + 0.2 && y - half < o.y1 + 0.2)) continue
      out.push({ u, y })
    }
  }
  return out
}

/** 로비 나무 살 기둥 (들어서면 왼쪽) */
export const PILLAR: [number, number] = [14.5, -0.6]
export const PILLAR_R = 1.3
/** 안뜰 북쪽 화단 나무 */
export const TREES: [number, number][] = [[-7, -1], [-3.5, -2], [0, -1.2], [3.5, -2], [-5, -5], [1.5, -6], [6, -5]]
/** 노란 함 (입구 왼쪽) · 흰 상자 (두란노홀 유리문 옆) */
export const YELLOW_BOX: [number, number] = [7.6, 0.2]
export const WHITE_BOX: [number, number] = [40.2, 11.2]
export const QT_TABLES: [number, number][] = [[31, 17], [38, 17], [31, 21], [38, 21]]
export const QT_TABLE = { w: 2.6, d: 1.6, h: 0.74 }
/** 두란노홀 의자: 동쪽 화면을 본다. x 줄, z 구역 (가운데 통로) */
export const HALL_ROWS = [45, 46.5, 48, 49.5]
export const HALL_SECTIONS: [number, number][] = [[2.9, 7.3], [9.7, 14.1]]

const around = ([x, z]: [number, number], w: number, d = w): Box => ({ x0: x - w, x1: x + w, z0: z - d, z1: z + d })
export const SEONGYO_OBSTACLES: Box[] = [
  around(PILLAR, PILLAR_R),
  around(WHITE_BOX, 0.4, 0.6),
  ...QT_TABLES.map((t) => around(t, QT_TABLE.w / 2, QT_TABLE.d / 2)),
  ...HALL_SECTIONS.map(([z0, z1]) => ({ x0: HALL_ROWS[0] - 0.4, x1: HALL_ROWS[3] + 0.3, z0, z1 })),
]

/** 점광원 [x, y, z, 세기, 거리] — 6개 */
export const LIGHTS: [number, number, number, number, number][] = [
  [0, 4, 32, 0.4, 14],
  [15, 3.8, 3, 0.6, 18],
  [29, 2.5, 1.6, 0.5, 14],
  [34, B1_CEIL - 0.4, 8, 0.6, 14],
  [48, B1_CEIL - 0.4, 8.5, 0.6, 16],
  [34.5, B1_CEIL - 0.4, 19, 0.6, 14],
]

export function seongyoArea(x: number, z: number): string {
  return areaAt(x, z)?.name ?? '두란노홀 가는 길'
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
/** 카메라: 서 있는 칸 안. 벽에 막힌 만큼 위로, 천장·바닥 사이 */
export function constrainSeongyoCamera(cam: { x: number; y: number; z: number }, px: number, pz: number) {
  const a = areaAt(px, pz)
  if (!a) return
  let { x0, x1, z0, z1 } = a
  // 좁은 칸에서는 이어진 쪽으로 카메라가 물러날 수 있다
  if (a.name === '연결 통로') z0 = 12
  if (a.name === '안뜰' && Math.abs(px) < 3) z1 = 35
  if (a.name === '선교동 입구') { x0 = 1; x1 = 15 }
  if (a.name === '내려가는 계단') { x0 = 15; x1 = 33.5 }
  if (a.name === '계단참') x0 = 25
  if (a.name === 'B1 출입문') { z0 = 1; z1 = 10 }
  if (a.name === '두란노홀 문') { x0 = 30; x1 = 48 }
  if (a.name === '큐티나눔방 문') { z0 = 6; z1 = 20 }
  const h0 = Math.hypot(cam.x - px, cam.z - pz)
  cam.x = clamp(cam.x, x0, x1)
  cam.z = clamp(cam.z, z0, z1)
  const h1 = Math.hypot(cam.x - px, cam.z - pz)
  if (h1 < h0) cam.y += (h0 - h1) * 0.4
  const top = a.name === '안뜰' && cam.z > 27.5 ? PASS_CEIL : a.ceil
  cam.y = clamp(cam.y, seongyoFloorAt(cam.x, cam.z) + 0.8, top - 0.35)
}
