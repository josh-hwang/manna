/**
 * 1F 두란노 서점 앞 (바깥, 지붕 덮인 길) 배치 데이터 — 실제 교회 영상 f9–f12
 * + 사용자가 약도에 그린 노란 길(IMG_6867): B1 로비 유리 양문을 나서 몇 걸음 앞이 세로 나무 띠 외벽의 두란노 서점 입구,
 * 오른편(동쪽)에 금색 틀 지상주차장 출입문(지붕 기둥 사이 유리벽), 그 너머 부채꼴 돌바닥 주차 광장.
 * 좌표계: x 서(-)=건물 유리 커튼월 ↔ 동(+)=주차 광장·주택가, z 북(-)=서점 입구 ↔ 남(+)=B1 로비로 내려가는 유리문, 바닥 y=0.
 * 걸을 수 있는 곳은 지붕길 (x -3..4.4, z -7..1). 지상주차장 유리 양문은 닫혀 있어 광장·주택가는 보이기만 한다. 광장·주택가는 보이기만 한다. 순수 데이터라 three 없이 테스트한다.
 */
import type { Box } from '../../../config/church'

/** 서쪽 건물 유리 커튼월 면 */
export const BUILDING_X = -4
/** 서점 세로 나무 띠 외벽 (북) / B1 로비 유리문 벽 (남) */
export const FACADE_Z = -8
export const FOYER_WALL_Z = 2
/** 지붕(캐노피): 건물에서 광장 쪽으로 x1 까지, 밑면 높이 h, 두께 t */
export const CANOPY = { x0: BUILDING_X, x1: 5.2, z0: FACADE_Z, z1: FOYER_WALL_Z, h: 5, t: 0.55 }
/** 지붕 끝 쪽 짙은 나무 데크 띠 (그 바깥 끝에 노란 선) */
export const DECK_X0 = 3.6

/** 걷기 바닥: isWalkable 이 1m 안쪽만 허용 → x -3..7, z -7..1 */
export const PLAZA_FLOOR = { x: 2, z: -3, w: 12, d: 10 }
/** 걸을 수 있는 동쪽 끝 (광장 돌바닥 띠 1.8m) */
export const WALK_X1 = PLAZA_FLOOR.x + PLAZA_FLOOR.w / 2 - 1

/** 문: 남쪽 유리 양문 → B1 로비, 북쪽 서점 입구 → 두란노 서점 1F. 도착은 문에서 3.4m — 길이 짧아 등 뒤 벽에 카메라가 눌려 내려다보지 않게 */
export const FOYER_DOOR: [number, number] = [0, FOYER_WALL_Z - 0.4]
export const BOOK_DOOR: [number, number] = [0.5, FACADE_Z + 0.4]
export const FOYER_ARRIVAL: [number, number] = [0, -1.8]
export const BOOK_ARRIVAL: [number, number] = [0.5, -4.2]
/** 서점 입구 (나무 띠 외벽에 뚫린 자리) 폭·높이, 입구 안쪽 깊이 */
export const ENTRANCE = { w: 2.2, h: 2.7, depth: 2.6 }
/** 나무 띠 외벽 높이 (그 위는 유리 커튼월) */
export const SLAT_H = 3.3
export const GLASS_DOOR_W = 2.8

/** 지붕 끝 둥근 석재 기둥 */
export const COLUMN_R = 0.38
export const COLUMNS: [number, number][] = [
  [4.8, -5.4],
  [4.8, -0.4],
]
/**
 * 지상주차장 출입문: 지붕 기둥 사이 화강암 벽에 금색 틀 유리 양문 (빨간 천 손잡이, 닫혀 있음 — 주차장은 준비 중).
 * 나머지 기둥 사이는 유리벽. spot 은 문 앞 걸을 수 있는 자리
 */
export const PARKING_DOOR = { x: 4.8, z: -2.9, w: 2.2, h: 2.8, spot: [3.5, -2.9] as [number, number] }
/** 유리벽 구간 (z0..z1) — 서점 외벽부터 지붕길 끝까지, 기둥과 출입문 자리만 빼고 */
export const GLASS_WALLS: [number, number][] = [
  [FACADE_Z, -5.4 - 0.38],
  [-5.4 + 0.38, PARKING_DOOR.z - PARKING_DOOR.w / 2],
  [PARKING_DOOR.z + PARKING_DOOR.w / 2, -0.4 - 0.38],
  [-0.4 + 0.38, FOYER_WALL_Z],
]

/** 서점 입구 왼쪽: 흰 아이스크림 냉장고, 그 옆 택배 상자 더미 / 오른쪽: 책·소품 진열대 */
export const FREEZER = { x: -1.9, z: FACADE_Z + 0.42, w: 1.6, d: 0.75, h: 0.9 }
/** 택배 상자: 중심, 크기, 놓인 높이 y (쌓인 상자는 아래 상자 위) */
export const BOXES: { x: number; z: number; y: number; w: number; d: number; h: number; ry: number }[] = [
  { x: -3.25, z: -7.55, y: 0, w: 0.55, d: 0.42, h: 0.32, ry: 0.1 },
  { x: -3.3, z: -7.55, y: 0.32, w: 0.5, d: 0.4, h: 0.3, ry: -0.15 },
  { x: -3.25, z: -6.95, y: 0, w: 0.6, d: 0.45, h: 0.38, ry: 0.05 },
]
export const RACK = { x: 2.75, z: FACADE_Z + 0.3, w: 0.8, d: 0.45, h: 1.6 }
/** 나무 띠 외벽의 신간 포스터 [x, y, 폭, 높이] */
export const POSTERS: [number, number, number, number][] = [
  [-3.45, 2.05, 0.5, 0.72], [-2.85, 2.05, 0.5, 0.72], [-2.25, 2.05, 0.5, 0.72], [-1.6, 2.05, 0.5, 0.72],
  [-2.85, 1.25, 0.5, 0.72], [-2.25, 1.25, 0.5, 0.72],
  [2.25, 2.25, 0.55, 0.78], [3.6, 2.25, 0.55, 0.78],
]

/** 광장(돌바닥)이 그려지는 넓이 — 걷기 영역보다 훨씬 넓다 */
export const PLAZA_EXTENT = { x0: CANOPY.x1, x1: 46, z0: -42, z1: 42 }
/** 걷기 영역 끝 라바콘 줄 (광장 가장자리) */
export const EDGE_CONES: [number, number][] = [-6.6, -5, -3.4, -1.8, -0.2, 1.4].map((z) => [WALK_X1 + 0.8, z])
/** 광장에 흩어진 라바콘 */
export const PLAZA_CONES: [number, number][] = [
  [11.5, -3], [13, 5.5], [16.5, -9], [21, 2], [24, -12.5], [26, -11], [28, -12.5], [31.5, -6.5], [33, -6.5], [34.5, -6.5],
  [27, 9], [36, 4],
]
/** 흰 주차선: 칸 줄 (x0 에서 깊이 len, z 를 따라 간격 step 으로 n칸) */
export const PARKING_ROWS: { x0: number; len: number; z0: number; step: number; n: number }[] = [
  { x0: 14, len: 5, z0: -30, step: 2.5, n: 8 },
  { x0: 14, len: 5, z0: 10, step: 2.5, n: 8 },
  { x0: 40, len: 5, z0: -24, step: 2.5, n: 18 },
]
/** 작은 노란 관리소 + 노란 차단기 (팔은 z 를 따라) */
export const BOOTH = { x: 31, z: -14, w: 2.6, d: 2.0, h: 2.5 }
export const BARRIER = { x: 31, z: -10.5, len: 5 }
/** 광장 끝 낮은 담 (그 너머 주택가) */
export const PERIMETER_X = PLAZA_EXTENT.x1

/** 배경 주택 (박공지붕, 벽돌·크림 벽): 중심, 폭(x)·깊이(z)·벽 높이·지붕 높이, 벽 종류 */
export interface House { x: number; z: number; w: number; d: number; h: number; roof: number; wall: 'brick' | 'cream' }
export const HOUSES: House[] = [
  { x: 54, z: -30, w: 9, d: 12, h: 6.5, roof: 2.6, wall: 'brick' },
  { x: 56, z: -14, w: 10, d: 13, h: 7.5, roof: 3, wall: 'brick' },
  { x: 53, z: 1, w: 8, d: 11, h: 6, roof: 2.4, wall: 'cream' },
  { x: 57, z: 15, w: 11, d: 12, h: 7, roof: 2.8, wall: 'brick' },
  { x: 54, z: 30, w: 9, d: 10, h: 6, roof: 2.5, wall: 'cream' },
  { x: 68, z: -22, w: 9, d: 12, h: 8, roof: 3, wall: 'cream' },
  { x: 69, z: 6, w: 10, d: 14, h: 8.5, roof: 3.2, wall: 'brick' },
]
/** 배경 나무 (단풍): 위치, 줄기 높이, 잎 반지름, 색 */
export const TREES: { x: number; z: number; h: number; r: number; leaf: 'red' | 'orange' | 'green' }[] = [
  { x: 48.5, z: -38, h: 3, r: 3.2, leaf: 'orange' },
  { x: 49, z: -22, h: 2.6, r: 2.4, leaf: 'green' },
  { x: 48.5, z: -6, h: 3.2, r: 3.4, leaf: 'red' },
  { x: 49, z: 8, h: 2.4, r: 2.2, leaf: 'green' },
  { x: 48.5, z: 23, h: 3.4, r: 3.6, leaf: 'orange' },
  { x: 49.5, z: 38, h: 3, r: 3, leaf: 'red' },
  { x: 62, z: -5, h: 4, r: 4.2, leaf: 'orange' },
  { x: 63, z: 26, h: 4, r: 4, leaf: 'red' },
]

/** 점광원 (x, y, z, 세기, 거리) — 6개 이하. 지붕 밑 매입등 2 + 서점 입구 안 1 */
export const PLAZA_LIGHTS: [number, number, number, number, number][] = [
  [0.5, 4.6, -4.5, 0.45, 11],
  [0.5, 4.6, -0.5, 0.4, 11],
  [0.5, 2.4, FACADE_Z - 1.6, 0.6, 5],
]
/** 해 (방향광): 광장 남동쪽 하늘에서 */
export const SUN: [number, number, number] = [30, 26, 14]

const box = (x0: number, x1: number, z0: number, z1: number): Box => ({ x0, x1, z0, z1 })
const centered = (x: number, z: number, w: number, d: number) => box(x - w / 2, x + w / 2, z - d / 2, z + d / 2)

export const PLAZA_OBSTACLES: Box[] = [
  ...COLUMNS.map(([x, z]) => centered(x, z, COLUMN_R * 2, COLUMN_R * 2)),
  ...GLASS_WALLS.map(([z0, z1]) => box(PARKING_DOOR.x - 0.06, PARKING_DOOR.x + 0.06, z0, z1)),
  // 닫힌 지상주차장 유리 양문
  box(PARKING_DOOR.x - 0.06, PARKING_DOOR.x + 0.06, PARKING_DOOR.z - PARKING_DOOR.w / 2, PARKING_DOOR.z + PARKING_DOOR.w / 2),
  centered(FREEZER.x, FREEZER.z, FREEZER.w, FREEZER.d),
  box(-3.6, -2.95, -7.85, -6.7), // 택배 상자 더미
  centered(RACK.x, RACK.z, RACK.w, RACK.d),
]

/** 3인칭 카메라가 바라보는 아바타 눈높이 (camera.ts followCamera 의 1.4) */
const EYE_Y = 1.4
/** 지붕 밑 카메라 높이 한도 */
export const CAM_UNDER_CANOPY = 3.6

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

/**
 * 카메라: 건물(서쪽 커튼월·서점 외벽·로비 벽) 안쪽 0.3m 로 붙잡고, 밀린 만큼 낮춰 보는 각도를 유지한다
 * (지붕길이 짧아 문 앞 도착 때 카메라가 뒷벽에 막힌다 — 높이를 그대로 두면 발밑만 내려다본다).
 * 지붕 밑이면 3.6m 아래 (지붕 5m 까지 들면 내려다보기만 한다), 광장 위면 9m 아래.
 */
export function constrainPlazaCamera(cam: { x: number; y: number; z: number }, px: number, pz: number) {
  const h0 = Math.hypot(cam.x - px, cam.z - pz)
  cam.x = clamp(cam.x, BUILDING_X + 0.3, PLAZA_EXTENT.x1 - 2)
  cam.z = clamp(cam.z, FACADE_Z + 0.3, FOYER_WALL_Z - 0.3)
  const h1 = Math.hypot(cam.x - px, cam.z - pz)
  // 벽에 막혀 가까이 붙은 만큼 카메라도 낮춰, 아바타를 내려다보는 각도를 그대로 둔다 (눈높이 1.4 기준)
  if (h1 < h0 && h0 > 1e-6) cam.y = EYE_Y + (cam.y - EYE_Y) * (h1 / h0)
  cam.y = clamp(cam.y, 0.8, cam.x < CANOPY.x1 + 0.3 ? CAM_UNDER_CANOPY : 9)
}
