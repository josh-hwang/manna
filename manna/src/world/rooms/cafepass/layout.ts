/**
 * B1 원형커피숍 남쪽 유리문 밖 통로 — 사용자 영상 IMG_7580.
 *  - 남북 화강암 복도: 북끝 = 커피숍 남쪽 유리 자동문(노란 점자 블록), 남끝 = 문장 유리문(→ 바깥 계단 왼쪽 파란 유리 지붕길 → 지상주차장), 문 안쪽에 자판기
 *  - 복도 서쪽 벽 입구 → 안쪽 계단(서쪽으로 오른다) → 쉼 단 → 유리 지붕 큰 계단(북쪽으로 오른다, 둥근 스테인리스 난간)
 *    → 꼭대기 유리문 → 바깥 사랑홀 앞 광장(TORCH TRINITY 입구, '정숙' 안내판 옆)
 * 좌표계: x 서(-)↔동(+), z 북(-)↔남(+). 바닥 y=0 (B1 = 주차장 높이), 꼭대기 y=TOP_Y (= 광장 높이 4).
 * 순수 데이터라 three 없이 테스트한다.
 */
import type { Box } from '../../../config/church'

/** 복도 (벽 안쪽 면) */
export const CORRIDOR = { x0: -1.8, x1: 1.8, z0: 0, z1: 16 }
/** 복도 천장 높이 */
export const CEIL = 3.2
/** 안쪽 계단 1 (복도 서쪽 벽 입구 → 서쪽으로 오른다): x1 = 복도 서쪽 벽, x0 = 쉼 단 */
export const FLIGHT1 = { x0: -7.8, x1: CORRIDOR.x0, z0: 5, z1: 7.8, steps: 10 }
/** 쉼 단 높이 */
export const MID_Y = 2
/** 계단실 (쉼 단 + 유리 지붕 큰 계단 + 꼭대기) 벽 안쪽 면 */
export const HALL = { x0: -13, x1: FLIGHT1.x0, z0: -8, z1: 9.6 }
/** 유리 지붕 큰 계단 (쉼 단 북쪽 끝 z1 → 꼭대기 z0 으로 오른다) */
export const FLIGHT2 = { x0: -12.4, x1: -8.4, z0: -4, z1: 3.2, steps: 12 }
/** 꼭대기 높이 (= 바깥 광장) */
export const TOP_Y = 4
/** 계단실 유리 지붕 높이 */
export const ROOF_Y = 9.5

/** 커피숍 남쪽 유리문 (← → 커피숍, pair 'cafe-pass') */
export const CAFE_DOOR: [number, number] = [0, 0.5]
export const CAFE_LANDING: [number, number] = [0, 2.6]
/** 남쪽 끝 TORCH TRINITY 문장 유리문 → 바깥 계단 왼쪽 파란 유리 지붕길 → 지상주차장 (pair 'pass-parking', 영상 IMG_7579) */
export const TUNNEL_DOOR: [number, number] = [0, CORRIDOR.z1 - 0.5]
export const TUNNEL_LANDING: [number, number] = [-0.4, CORRIDOR.z1 - 2.2]
/** 꼭대기 유리문 → 사랑홀 앞 광장 (pair 'pass-plaza') */
export const PLAZA_DOOR: [number, number] = [(FLIGHT2.x0 + FLIGHT2.x1) / 2, HALL.z0 + 0.5]
export const PLAZA_LANDING: [number, number] = [(FLIGHT2.x0 + FLIGHT2.x1) / 2, HALL.z0 + 2.4]

/** 방 바닥 사각형 (걷기는 passWalkable 이 자른다) */
export const FLOOR = { x: -5, z: 4, w: 24, d: 28 }

/** 벽에서 떨어져 걷는 여유 */
const IN = 0.35
const inRect = (x: number, z: number, x0: number, x1: number, z0: number, z1: number) => x >= x0 && x <= x1 && z >= z0 && z <= z1
const inCorridor = (x: number, z: number) => inRect(x, z, CORRIDOR.x0 + IN, CORRIDOR.x1 - IN, CORRIDOR.z0 + 0.3, CORRIDOR.z1 - 0.3)
const inFlight1 = (x: number, z: number) => inRect(x, z, FLIGHT1.x0, FLIGHT1.x1 + IN, FLIGHT1.z0 + IN, FLIGHT1.z1 - IN)
/** 쉼 단 (계단 1 끝 ~ 계단실 남쪽 벽) */
const inLanding = (x: number, z: number) => inRect(x, z, HALL.x0 + IN, HALL.x1, FLIGHT2.z1, HALL.z1 - IN)
const inFlight2 = (x: number, z: number) => inRect(x, z, FLIGHT2.x0 + IN, FLIGHT2.x1 - IN, FLIGHT2.z0, FLIGHT2.z1)
/** 꼭대기 (계단 위 ~ 광장 유리문) */
const inTop = (x: number, z: number) => inRect(x, z, HALL.x0 + IN, HALL.x1 - IN, HALL.z0 + 0.3, FLIGHT2.z0)

export function passWalkable(x: number, z: number): boolean {
  return inCorridor(x, z) || inFlight1(x, z) || inLanding(x, z) || inFlight2(x, z) || inTop(x, z)
}

const RISE1 = MID_Y / FLIGHT1.steps
const RUN1 = (FLIGHT1.x1 - FLIGHT1.x0) / FLIGHT1.steps
const RISE2 = (TOP_Y - MID_Y) / FLIGHT2.steps
const RUN2 = (FLIGHT2.z1 - FLIGHT2.z0) / FLIGHT2.steps

/** 서 있는 곳의 바닥 높이: 복도 0 → 계단 1 → 쉼 단 MID_Y → 큰 계단 → 꼭대기 TOP_Y */
export function passFloorY(x: number, z: number): number {
  if (x > FLIGHT1.x1) return 0
  if (x > FLIGHT1.x0) {
    const i = Math.min(FLIGHT1.steps, Math.floor((FLIGHT1.x1 - x) / RUN1) + 1)
    return i * RISE1
  }
  if (z >= FLIGHT2.z1) return MID_Y
  if (z <= FLIGHT2.z0) return TOP_Y
  const i = Math.min(FLIGHT2.steps, Math.floor((FLIGHT2.z1 - z) / RUN2) + 1)
  return MID_Y + i * RISE2
}

/** 계단 디딤판 [x 가운데, 디딤판 윗면 y, z 가운데] — build 에서 쓴다 */
export function flight1Treads(): { x: number; top: number }[] {
  return Array.from({ length: FLIGHT1.steps }, (_, k) => ({ x: FLIGHT1.x1 - RUN1 * (k + 0.5), top: (k + 1) * RISE1 }))
}
export function flight2Treads(): { z: number; top: number }[] {
  return Array.from({ length: FLIGHT2.steps }, (_, k) => ({ z: FLIGHT2.z1 - RUN2 * (k + 0.5), top: MID_Y + (k + 1) * RISE2 }))
}
export const TREAD = { run1: RUN1, run2: RUN2 }

/** HUD 영역 이름 */
export function passArea(x: number, _z: number): string {
  if (x > FLIGHT1.x1) return '원형커피숍 앞 통로'
  return '사랑홀 가는 계단'
}

/** 남쪽 문 안쪽 동쪽 벽의 자판기 (영상 IMG_7579) */
export const VENDING = { x: CORRIDOR.x1 - 0.38, z: CORRIDOR.z1 - 3.4, w: 0.95, d: 0.72, h: 1.85 }
/** 걸을 수 없는 물체: 자판기 (벽은 passWalkable 이 자른다) */
export const PASS_OBSTACLES: Box[] = [
  { x0: VENDING.x - VENDING.d / 2, x1: VENDING.x + VENDING.d / 2, z0: VENDING.z - VENDING.w / 2, z1: VENDING.z + VENDING.w / 2 },
]

/** 천장 등 [x, y, z, 세기, 거리] (점광원 ≤ 6) */
export const PASS_LIGHTS: [number, number, number, number, number][] = [
  [0, CEIL - 0.3, 3, 1.1, 9],
  [0, CEIL - 0.3, 11, 1.1, 9],
  [-4.8, 4.4, 6.4, 0.9, 8],
  [-10.4, 6, 6, 0.9, 12],
  [-10.4, 8, -4, 0.9, 14],
]

/**
 * 카메라: 복도·계단 1 통로·계단실 세 공간 중 카메라와 가장 가까운 곳 안에 붙잡는다 (벽 너머 검은 곳을 보지 않게).
 * 높이는 그 공간 천장 아래, 그 자리 바닥 + 0.5 위.
 */
const SPACES = [
  { x0: CORRIDOR.x0 + 0.2, x1: CORRIDOR.x1 - 0.2, z0: CORRIDOR.z0 + 0.2, z1: CORRIDOR.z1 - 0.2, top: CEIL - 0.2 },
  { x0: FLIGHT1.x0, x1: FLIGHT1.x1 + 0.2, z0: FLIGHT1.z0 + 0.2, z1: FLIGHT1.z1 - 0.2, top: MID_Y + 2.8 },
  { x0: HALL.x0 + 0.2, x1: HALL.x1 - 0.2, z0: HALL.z0 + 0.2, z1: HALL.z1 - 0.2, top: ROOF_Y - 0.4 },
]
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
export function constrainPassCamera(cam: { x: number; y: number; z: number }, px: number, pz: number) {
  let best = SPACES[0], bx = 0, bz = 0, bd = Infinity
  for (const s of SPACES) {
    const x = clamp(cam.x, s.x0, s.x1), z = clamp(cam.z, s.z0, s.z1)
    const d = Math.hypot(x - cam.x, z - cam.z)
    if (d < bd) [best, bx, bz, bd] = [s, x, z, d]
  }
  cam.x = bx
  cam.z = bz
  const fy = passFloorY(px, pz)
  cam.y = clamp(cam.y, Math.max(passFloorY(cam.x, cam.z), fy) + 0.5, Math.max(best.top, fy + 1.2))
}
