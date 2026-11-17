/**
 * 1층 로비 배치 데이터 — docs/reference/phase2/lobby-layout.html (사용자 승인 시안).
 * 좌표계: x 서(-)↔동(+), z 북(-)=사랑홀 문 ↔ 남(+)=유리 커튼월, 바닥 y=0.
 * 바닥 36×28 (x -18..18, z -14..14). 순수 데이터라 three 없이 테스트한다.
 */
import type { Box } from '../../../config/church'

export const FLOOR = { x: 0, z: 0, w: 36, d: 28 }
export const HALF_W = FLOOR.w / 2
export const HALF_D = FLOOR.d / 2

/** 복층(서쪽·남쪽) 천장 높이 */
export const WEST_H = 9
/** 동쪽 2층 발코니 밑 천장 높이 */
export const BALCONY_H = 4.6
/** 2층 바닥 윗면 (발코니 띠 두께 포함) */
export const BALCONY_TOP = 5.4

/**
 * 2층 발코니 앞선: 북벽에서 x=2 선을 따라 내려오다 (8,-3) 중심 반지름 6으로 둥글게 돌아 z=3 선으로 동벽까지.
 * 발코니 = 이 선의 북동쪽.
 */
export const BALCONY = { x: 2, z: 3, cx: 8, cz: -3, r: 6 }

export function underBalcony(x: number, z: number): boolean {
  const b = BALCONY
  if (x <= b.x || z >= b.z) return false
  if (x < b.cx && z > b.cz) return Math.hypot(x - b.cx, z - b.cz) <= b.r
  return true
}

/** 발코니 앞선 점들 (북벽 → 동벽) */
export function balconyEdge(seg = 24): [number, number][] {
  const b = BALCONY
  const pts: [number, number][] = [[b.x, -HALF_D], [b.x, b.cz]]
  for (let i = 1; i < seg; i++) {
    const a = Math.PI - (i / seg) * (Math.PI / 2)
    pts.push([b.cx + Math.cos(a) * b.r, b.cz + Math.sin(a) * b.r])
  }
  pts.push([b.cx, b.z], [HALF_W, b.z])
  return pts
}

/** 사랑홀 나무 양문 x (가운데가 정문) — 북벽 z=-14 */
export const HALL_DOORS_X = [-10, 0, 10]
export const DOOR_Z = -13.2

/** 바닥 가운데 고동 둥근 무늬 (지름 7m) */
export const MEDALLION = { x: -2, z: 0.5, r: 3.5 }

/** 세로 홈 나무 원기둥 [x, z] */
export const COLUMNS: [number, number][] = [
  [-12.5, 2],
  [-2, 9.5],
  [3.4, -7.5],
  [5.2, 0.6],
  [11, -6],
  [-13, -6.5],
]
export const COLUMN_R = 0.6

/** 문 사이 나무 장(위에 TV) x — 북벽에 붙어 있다 */
export const CABINETS_X = [-6.6, -3.4, 3.4, 6.6]
export const CABINET = { w: 1.7, d: 0.95, h: 1.05 }
/** 주보·전단 꽂이 x */
export const RACKS_X = [-15.4, -14.4, 14.6, 15.6]
export const RACK = { w: 0.8, d: 0.55, h: 1.5 }
/** 정문 양옆 하얀 안내 테이블 [x, z] */
export const INFO_TABLES: [number, number][] = [[-3.2, -10], [3.2, -10]]
export const INFO_TABLE = { w: 2, d: 0.7, h: 0.76 }
/** 빨간 줄 차단봉 줄 (장식, 장애물 아님): 나무 장 앞 [x0, x1, z] */
export const STANCHION_LINES: [number, number, number][] = [
  [-7.6, -5.6, -12.4],
  [-4.4, -2.4, -12.4],
  [2.4, 4.4, -12.4],
  [5.6, 7.6, -12.4],
]

/** 창가 크림 1인 의자 줄 */
export const CHAIRS_X = [0.6, 1.9, 3.2, 4.5, 5.8, 7.1]
export const CHAIR_Z = 12.1

/** 회전문 (남쪽 유리벽에 반쯤 걸친 원통) */
export const REVOLVING = { x: -8, z: 14, r: 1.3 }
/** 회전문 자리만 유리벽을 터 둔다 (x 범위, 높이) */
export const REVOLVING_GAP = { x0: -9.4, x1: -6.6, h: 3.75 }

/** 위로 올라가는 큰 곡선 계단 (꼭대기 바깥 가장자리가 발코니 앞선 z=3 에 닿는다): 중심 (cx,cz), 반지름 rIn..rOut, 각도 a0(바닥) → a1(2층), 점 = (cx + r·cos a, cz + r·sin a) */
export const SPIRAL = { cx: 13, cz: 7.2, rIn: 2.1, rOut: 4.2, a0: (150 * Math.PI) / 180, a1: -Math.PI / 2, steps: 30 }

/** 아래(B1 원형커피숍)로 내려가는 계단 입구: 바닥에 뚫린 계단실 */
export const DOWN = { x0: 14.5, x1: 17.9, z0: 1.1, z1: 2.9, steps: 7, rise: 0.27 }
/** 계단실 안 걸을 수 있는 끝 x (이보다 깊은 계단은 막음): 구멍 위 걸을 수 있는 곳이 모두 문 반경 1m 안 */
const DOWN_WALK_X1 = 15.9
/** 계단 입구 표지 위치 */
export const STAIR_DOOR: [number, number] = [15.2, 2]

const box = (x0: number, x1: number, z0: number, z1: number): Box => ({ x0, x1, z0, z1 })
const centered = (x: number, z: number, w: number, d: number) => box(x - w / 2, x + w / 2, z - d / 2, z + d / 2)

export const LOBBY_OBSTACLES: Box[] = [
  // 정문 양옆 안내 테이블
  ...INFO_TABLES.map(([x, z]) => centered(x, z, INFO_TABLE.w, INFO_TABLE.d)),
  // 문 사이 나무 장 (북벽에 붙음)
  ...CABINETS_X.map((x) => box(x - CABINET.w / 2, x + CABINET.w / 2, -HALF_D, -HALF_D + CABINET.d)),
  // 주보·전단 꽂이
  ...RACKS_X.map((x) => box(x - RACK.w / 2, x + RACK.w / 2, -HALF_D, -HALF_D + RACK.d + 0.3)),
  // 나무 원기둥
  ...COLUMNS.map(([x, z]) => centered(x, z, COLUMN_R * 2, COLUMN_R * 2)),
  // 창가 의자 줄
  box(CHAIRS_X[0] - 0.5, CHAIRS_X[CHAIRS_X.length - 1] + 0.5, CHAIR_Z - 0.45, CHAIR_Z + 0.5),
  // 회전문 안쪽 반원
  box(REVOLVING.x - REVOLVING.r, REVOLVING.x + REVOLVING.r, REVOLVING.z - REVOLVING.r, HALF_D),
  // 올라가는 곡선 계단 몸체 (밑이 낮아 지나갈 수 없다; '2층은 준비 중')
  box(SPIRAL.cx - SPIRAL.rOut, HALF_W, SPIRAL.cz - SPIRAL.rOut, SPIRAL.cz + SPIRAL.rOut),
  // 내려가는 계단실: 양옆 유리 난간 + 깊은 쪽 계단. 구멍 위에서 걸을 수 있는 띠(x 14.5–15.9, z 1.4–2.6)는
  // 모두 계단 문 [15.2, 2] 반경 1m 안이라 구멍 위에 서면 바로 B1 로 내려간다
  box(DOWN.x0, HALF_W, DOWN.z0 - 0.2, DOWN.z0),
  box(DOWN.x0, HALF_W, DOWN.z1, SPIRAL.cz - SPIRAL.rOut),
  box(DOWN_WALK_X1 + 0.3, HALF_W, DOWN.z0, DOWN.z1),
]

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

/**
 * 로비 카메라: 네 벽 안쪽 0.4m 로 클램프.
 * 벽에 막혀 뒤로 못 간 만큼의 절반쯤 위로 올라가 벽 가까이 서도 내 캐릭터 등에 붙지 않는다.
 * 높이는 발코니 밑(카메라든 나든)이면 4.6 아래, 아니면 복층 9 아래.
 */
export function constrainLobbyCamera(cam: { x: number; y: number; z: number }, px: number, pz: number) {
  const h0 = Math.hypot(cam.x - px, cam.z - pz)
  cam.x = clamp(cam.x, -HALF_W + 0.4, HALF_W - 0.4)
  cam.z = clamp(cam.z, -HALF_D + 0.4, HALF_D - 0.4)
  const h1 = Math.hypot(cam.x - px, cam.z - pz)
  if (h1 < h0) cam.y += (h0 - h1) * 0.6
  const low = underBalcony(cam.x, cam.z) || underBalcony(px, pz)
  cam.y = clamp(cam.y, 0.8, low ? BALCONY_H - 0.35 : WEST_H - 0.5)
}
