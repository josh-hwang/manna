/**
 * 화평홀 옆 계단실 (소정 작업, 사용자 영상 '화평홀에서 사랑홀 가는길' · 사용자 그림 '계단 구조'):
 * 1F 사랑홀 로비 ↔ 유치부 층 ↔ B1 화평홀·기쁨홀 로비 ↔ B2 시온홀·충성홀·JDS홀 을 잇는 U자 계단 — 두 줄 계단이 층마다 위로 겹쳐 쌓인다.
 *
 *   북(z 작음)  ┌──────── 반층 쉼 단 (C · A · B) ────────┐
 *               │  서 줄(W): 남→북으로 오른다 │ 동 줄(E): 북→남으로 오른다 │
 *   남(z 큼)    └──────── 층 바닥 (B2 · B1 · 유치부 · 1F) ─┘  ← 남쪽 벽에 B2·B1 입구, 1F 문
 *
 * 같은 (x,z) 에 층이 여럿 겹치므로 바닥 높이는 '지금 높이에 가장 가까운 층' (hpFloorY 의 nearY). 문은 그 층 높이(y)에서만 열린다.
 * 좌표: x 서(-)↔동(+), z 북(-)↔남(+).
 */
import type { Box } from '../../../../../config/church'

/** 한 단 높이 · 한 계단 단 수 · 한 계단 길이(z) */
export const RISE = 0.19
export const STEPS = 12
export const RUN = 4 / STEPS
/** 층 높이: D(B2) · E(B1) · M(유치부) · T(1F) / 반층 쉼 단: C(B2~B1) · A(B1~유치부) · B(유치부~1F) */
export const LEVEL = { D: -2 * STEPS * RISE, C: -STEPS * RISE, E: 0, A: STEPS * RISE, M: 2 * STEPS * RISE, B: 3 * STEPS * RISE, T: 4 * STEPS * RISE }
/** 층 바닥(남쪽) · 반층 쉼 단(북쪽) 높이들 */
export const FLOORS = [LEVEL.D, LEVEL.E, LEVEL.M, LEVEL.T]
export const HALVES = [LEVEL.C, LEVEL.A, LEVEL.B]
/** 계단실 벽 안쪽 (두 줄 계단 폭) */
export const SHAFT = { x0: -3, x1: 3, z0: 0, z1: 8.8, y0: LEVEL.D, h: LEVEL.T + 3.4 }
/** 계단 구간 z */
export const FLIGHT_Z0 = 1.5
export const FLIGHT_Z1 = 5.5

type Region = { name: string; x0: number; x1: number; z0: number; z1: number }
/** 걸을 수 있는 구역 (벽에서 0.3m, 두 줄 사이 0.4m 틈은 난간) — 위아래 층이 모두 같은 평면 모양 */
export const REGIONS: Record<'N' | 'W' | 'E' | 'S', Region> = {
  N: { name: '반층 쉼 단', x0: -2.7, x1: 2.7, z0: 0.3, z1: FLIGHT_Z0 },
  W: { name: '서 줄 계단 (북쪽으로 오름)', x0: -2.7, x1: -0.2, z0: FLIGHT_Z0, z1: FLIGHT_Z1 },
  E: { name: '동 줄 계단 (남쪽으로 오름)', x0: 0.2, x1: 2.7, z0: FLIGHT_Z0, z1: FLIGHT_Z1 },
  S: { name: '층 바닥', x0: -2.7, x1: 2.7, z0: FLIGHT_Z1, z1: 8.5 },
}
const inR = (r: Region, x: number, z: number) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1
export function hpWalkable(x: number, z: number): boolean {
  return Object.values(REGIONS).some((r) => inR(r, x, z))
}

const stepOf = (along: number) => Math.min(STEPS, Math.max(1, Math.floor(along / RUN) + 1))
/** 그 자리에 있을 수 있는 바닥 높이들 (아래층부터) */
export function hpLevelsAt(x: number, z: number): number[] {
  const R = REGIONS
  if (inR(R.S, x, z)) return FLOORS
  if (inR(R.N, x, z)) return HALVES
  // 서 줄: 층 바닥(D·E·M)에서 북쪽으로 한 단씩 → 위 반층 쉼 단
  if (inR(R.W, x, z)) return [LEVEL.D, LEVEL.E, LEVEL.M].map((f) => f + stepOf(FLIGHT_Z1 - z) * RISE)
  // 동 줄: 반층 쉼 단(C·A·B)에서 남쪽으로 한 단씩 → 위 층 바닥
  if (inR(R.E, x, z)) return HALVES.map((h) => h + stepOf(z - FLIGHT_Z0) * RISE)
  return [LEVEL.E]
}
/** 마지막으로 정해진 내 높이 (nearY 를 모르는 호출 — 다른 접속자 · 표시 · 카메라 — 은 이 층 기준) */
let lastY = LEVEL.E
/** 문으로 들어올 때 도착한 층 (Room.onArrive) */
export const hpSetLevel = (y: number) => {
  lastY = y
}
/** 서 있는 곳의 바닥 높이: 겹친 층 가운데 nearY(지금 높이)에 가장 가까운 것 */
export function hpFloorY(x: number, z: number, nearY?: number): number {
  const ref = nearY ?? lastY
  let best = LEVEL.E, bd = Infinity
  for (const y of hpLevelsAt(x, z)) {
    const d = Math.abs(y - ref)
    if (d < bd) {
      bd = d
      best = y
    }
  }
  if (nearY !== undefined) lastY = best
  return best
}

/** HUD 영역 이름 (지금 높이로) */
export function hpArea(x: number, z: number): string {
  const y = hpFloorY(x, z)
  if (y < LEVEL.E - 0.05) return 'B2 시온홀 · 충성홀 내려가는 계단'
  if (y > LEVEL.M + LEVEL.A * 0.5) return '1F 사랑홀 가는 계단'
  if (y > LEVEL.A + 0.05) return '유치부 층 계단'
  return 'B1 화평홀 옆 계단'
}

/** 남쪽 벽 문 (z 8.1) — 층마다 높이(y)가 있다. 도착은 그 층 바닥 가운데쯤 (z 6.2) */
const DOOR_Z = 8.1, LAND_Z = 6.2
/** B1 입구 (→ 화평홀·기쁨홀 로비, pair 'foyer-hpstair') · 왼쪽 반 (pair 'foyer-hpstair-down') */
export const FOYER_DOOR: [number, number] = [-1.2, DOOR_Z]
export const FOYER_LANDING: [number, number] = [-1.2, LAND_Z]
export const FOYER_DOWN_DOOR: [number, number] = [1.2, DOOR_Z]
export const FOYER_DOWN_LANDING: [number, number] = [1.2, LAND_Z]
/** B2 입구 (→ B2 시온홀·충성홀 앞 로비, pair 'hpstair-b2') */
export const B2_DOOR: [number, number] = [0, DOOR_Z]
export const B2_LANDING: [number, number] = [0, LAND_Z]
/** 1F 문 (→ 1F 사랑홀 로비, pair 'lobby-hpstair') */
export const LOBBY_DOOR: [number, number] = [0, DOOR_Z]
export const LOBBY_LANDING: [number, number] = [0, LAND_Z]
/**
 * 남쪽 벽에 뚫린 입구 (사용자 요청: 문 없이 뚫린 입구) — B1 · B2 는 층 바닥 폭 대부분
 */
export const OPENINGS = {
  B1: { x0: -2.5, x1: 2.5, y: LEVEL.E, h: 2.7 },
  B2: { x0: -2.5, x1: 2.5, y: LEVEL.D, h: 2.7 },
}
/** 들어오면 계단 쪽(북)을 본다 */
export const LANDING_FACE = Math.PI

/** 방 바닥 사각형 (걷기는 hpWalkable 이 자른다; isWalkable 의 1m 여유 밖으로) */
export const FLOOR = { x: 0, z: 4.4, w: 9, d: 12.5 }
export const HP_OBSTACLES: Box[] = []

/** 점광원 [x, y, z, 세기, 거리] (≤ 6) — 층 바닥 넷 + 반층 쉼 단 둘 */
export const HP_LIGHTS: [number, number, number, number, number][] = [
  [0, LEVEL.D + 2.6, 6.8, 0.9, 7],
  [0, LEVEL.E + 2.6, 6.8, 0.9, 7],
  [0, LEVEL.M + 2.6, 6.8, 0.9, 7],
  [0, LEVEL.T + 2.6, 6.8, 1.0, 7],
  [0, LEVEL.A + 2.4, 0.9, 0.8, 7],
  [0, LEVEL.B + 2.4, 0.9, 0.8, 7],
]

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
/** 카메라: 계단실 벽 안, 내 바닥 + 0.5 위, 위층 계단 밑(내 발 + 2.4) 아래 */
export function constrainHpCamera(cam: { x: number; y: number; z: number }, px: number, pz: number) {
  cam.x = clamp(cam.x, SHAFT.x0 + 0.2, SHAFT.x1 - 0.2)
  cam.z = clamp(cam.z, SHAFT.z0 + 0.2, SHAFT.z1 - 0.2)
  const fy = hpFloorY(px, pz)
  cam.y = clamp(cam.y, fy + 0.5, fy + 2.4)
}
