/**
 * 사랑홀 1층 로비 가는 계단 (남) — 소정 작업, 사용자 영상 IMG_7888 · 요청:
 * B1 화평홀·기쁨홀 로비 남쪽 복도 남벽(소파 줄 서쪽)의 뚫린 입구 → 흰 계단실(회색 돌 디딤판 · 스테인리스 난간 · 반층 쉼 단에서 U자로 꺾임,
 * 게시판 · '사랑홀 ↗' · 'B1 ↑ 1' 표지) → 1층 사랑홀 로비 남쪽 계단실('↓ B1 화평홀 가는 길'). 원형커피숍으로 가는 갈래는 없다.
 * 화평홀 옆 계단실(hpstair)과 같은 짜임: 두 줄 계단이 층마다 위로 겹친다 — 다만 거울 모양으로, B1 로비에서 보면 오르는 계단이 왼편 (사용자 요청).
 *
 *   북(z 작음)  ┌──── 반층 쉼 단 (A · B) ────┐
 *               │ 서 줄(W): 남→북으로 오름 │ 동 줄(E): 북→남으로 오름 │
 *   남(z 큼)    └──── 층 바닥 (B1 · 가운데 쉼 바닥 · 1F) ┘  ← 남쪽 벽 너머가 B1 로비(남쪽 복도), 1F 는 로비 계단실 문
 *
 * 이 방의 남쪽(z+) = B1 로비의 북쪽(z-) — 180° 돌려 붙는다: 로비 (x, z) = (SOUTH.x - x, SOUTH.zWall + 8.8 - z).
 */
import type { Box } from '../../../../../config/church'

export const RISE = 0.19
export const STEPS = 12
export const RUN = 4 / STEPS
/** 층 높이: E(B1) · A 반층 · M 가운데 쉼 바닥(게시판) · B 반층 · T(1F) */
export const LEVEL = { E: 0, A: STEPS * RISE, M: 2 * STEPS * RISE, B: 3 * STEPS * RISE, T: 4 * STEPS * RISE }
export const FLOORS = [LEVEL.E, LEVEL.M, LEVEL.T]
export const HALVES = [LEVEL.A, LEVEL.B]
export const SHAFT = { x0: -3, x1: 3, z0: 0, z1: 8.8, y0: LEVEL.E, h: LEVEL.T + 4.2 }
export const FLIGHT_Z0 = 1.5
export const FLIGHT_Z1 = 5.5

type Region = { name: string; x0: number; x1: number; z0: number; z1: number }
export const REGIONS: Record<'N' | 'W' | 'E' | 'S', Region> = {
  N: { name: '반층 쉼 단', x0: -2.7, x1: 2.7, z0: 0.3, z1: FLIGHT_Z0 },
  W: { name: '서 줄 계단 (북쪽으로 오름)', x0: -2.7, x1: -0.2, z0: FLIGHT_Z0, z1: FLIGHT_Z1 },
  E: { name: '동 줄 계단 (남쪽으로 오름)', x0: 0.2, x1: 2.7, z0: FLIGHT_Z0, z1: FLIGHT_Z1 },
  S: { name: '층 바닥', x0: -2.7, x1: 2.7, z0: FLIGHT_Z1, z1: 8.5 },
}
const inR = (r: Region, x: number, z: number) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1

/** B1 로비 쪽 통로 (B1 바닥에서만): 몇 걸음 걸어 나가 문을 밟으면 진짜 로비의 같은 자리로 (끊기지 않게) */
export const PASSAGE: Region = { name: 'B1 로비 쪽 통로', x0: -1.4, x1: 1.4, z0: 8.5, z1: 12.6 }
/** B1 로비 남벽의 이 계단실 입구 (로비 좌표): 가운데 x · 남벽 z · 폭 · 높이 */
export const SOUTH = { x: -16, zWall: 22, w: 3.0, h: 3.4 } // 입구 층고를 높였다 (사용자 요청)
/** 이 방 (x, z) → 로비 (x, z) */
export const toFoyer = (x: number, z: number): [number, number] => [SOUTH.x - x, SOUTH.zWall + SHAFT.z1 - z]

/** 마지막으로 정해진 내 높이 (nearY 를 모르는 호출은 이 층 기준) */
var lastY = LEVEL.E
export const ssSetLevel = (y: number) => {
  lastY = y
}
export function ssWalkable(x: number, z: number): boolean {
  if (inR(PASSAGE, x, z)) return Math.abs(lastY - LEVEL.E) < 1.2
  return Object.values(REGIONS).some((r) => inR(r, x, z))
}
const stepOf = (along: number) => Math.min(STEPS, Math.max(1, Math.floor(along / RUN) + 1))
/** 그 자리에 있을 수 있는 바닥 높이들 (아래층부터) */
export function ssLevelsAt(x: number, z: number): number[] {
  const R = REGIONS
  if (inR(PASSAGE, x, z)) return [LEVEL.E]
  if (inR(R.S, x, z)) return FLOORS
  if (inR(R.N, x, z)) return HALVES
  // 서 줄(B1 로비에서 보면 왼편, 사용자 요청): 층 바닥(E · M)에서 북쪽으로 → 위 반층 쉼 단
  if (inR(R.W, x, z)) return [LEVEL.E, LEVEL.M].map((f) => f + stepOf(FLIGHT_Z1 - z) * RISE)
  // 동 줄: 반층 쉼 단(A · B)에서 남쪽으로 → 위 층 바닥
  if (inR(R.E, x, z)) return HALVES.map((h) => h + stepOf(z - FLIGHT_Z0) * RISE)
  return [LEVEL.E]
}
/** 서 있는 곳의 바닥 높이: 겹친 층 가운데 nearY(지금 높이)에 가장 가까운 것 */
export function ssFloorY(x: number, z: number, nearY?: number): number {
  const ref = nearY ?? lastY
  let best = LEVEL.E, bd = Infinity
  for (const y of ssLevelsAt(x, z)) {
    const d = Math.abs(y - ref)
    if (d < bd) {
      bd = d
      best = y
    }
  }
  if (nearY !== undefined) lastY = best
  return best
}
export function ssArea(x: number, z: number): string {
  return ssFloorY(x, z) > LEVEL.M + 0.5 * LEVEL.A ? '1F 사랑홀 로비 가는 계단' : 'B1 화평홀 쪽 계단'
}

/** B1 로비 문 (통로 안 3.5m) · 도착 (통로 안 2m) — 로비 쪽과 같은 자리라 끊기지 않는다 */
export const FOYER_DOOR: [number, number] = [0, 12.3]
export const FOYER_LANDING: [number, number] = [0, 10.8]
/** 로비 쪽 문 · 도착 (로비 좌표) */
export const FOYER_SIDE_DOOR: [number, number] = [SOUTH.x, SOUTH.zWall - 1.0]
export const FOYER_SIDE_LANDING: [number, number] = toFoyer(...[0, 11.3] as [number, number])
/** 1F 문 (→ 1층 사랑홀 로비 남쪽 계단실, pair 'b1-stair-s') · 도착 */
export const LOBBY_DOOR: [number, number] = [0, 8.1]
export const LOBBY_LANDING: [number, number] = [0, 6.2]
/** 남쪽 벽 뚫린 곳: B1 (로비 쪽 통로) · 1F (로비 계단실로 나가는 문간) */
export const OPENINGS = {
  B1: { x0: -SOUTH.w / 2, x1: SOUTH.w / 2, y: LEVEL.E, h: SOUTH.h },
  T: { x0: -1.5, x1: 1.5, y: LEVEL.T, h: 2.8 }, // 넓힌 문간 너머로 1층 사랑홀 로비가 보인다 (사용자 요청)
}
export const LANDING_FACE = Math.PI

export const FLOOR = { x: 0, z: 6.5, w: 9, d: 15 }
export const SS_OBSTACLES: Box[] = []
/** 점광원 (≤ 6) */
export const SS_LIGHTS: [number, number, number, number, number][] = [
  [0, LEVEL.E + 2.6, 6.8, 0.9, 7],
  [0, LEVEL.M + 2.6, 6.8, 0.9, 7],
  [0, LEVEL.T + 2.6, 6.8, 1.0, 7],
  [0, LEVEL.A + 2.4, 0.9, 0.8, 7],
  [0, LEVEL.B + 2.4, 0.9, 0.8, 7],
]
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
export function constrainSsCamera(cam: { x: number; y: number; z: number }, px: number, pz: number) {
  cam.x = clamp(cam.x, SHAFT.x0 + 0.2, SHAFT.x1 - 0.2)
  cam.z = clamp(cam.z, SHAFT.z0 + 0.2, inR(PASSAGE, px, pz) ? PASSAGE.z1 : SHAFT.z1 - 0.2)
  const fy = ssFloorY(px, pz)
  cam.y = clamp(cam.y, fy + 0.5, fy + 2.4)
}
