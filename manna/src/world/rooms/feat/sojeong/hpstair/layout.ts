/**
 * 화평홀 옆 계단실 (소정 작업, 사용자 영상 '화평홀에서 사랑홀 가는길'):
 * B1 화평홀·기쁨홀 로비 북쪽 벽(믿음홀과 B2 계단 사이) 문 → 계단 1 → 돌음 계단(게시판) → 계단 2 → 유치부 층(노란 신발장 · 유치1·2·3부) →
 * 계단 3 → 쉼 단('B1 ↑ 1' 표지) → 계단 4 → 1F 쉼 단('1F 사랑홀 안내' 약도) → 1F 사랑홀 로비 북쪽 끝 문(예전 '꿈아이홀' 준비 중 문 자리).
 * 입구 왼쪽(서)은 내려가는 계단 (사용자 사진·요청: 점프 없이 내려가는 모습): 계단 D1 → 쉼 단 C → 계단 D2 → B2 쉼 단 → B2 시온홀·충성홀 앞 로비 문.
 *
 * 이동은 2D(x,z)라 같은 자리에 층을 겹칠 수 없다 → 꺾이는 계단을 옆으로 펼쳐 놓았다 (어느 두 구역도 위아래로 겹치지 않는다).
 * 구역 사이 0.4m 틈은 난간(걷지 못함). 좌표: x 서(-)↔동(+), z 북(-)↔남(+), 바닥 y 는 passFloorY 처럼 hpFloorY.
 */
import type { Box } from '../../../../../config/church'

/** 한 단 높이 · 곧은 계단 단 수 · 한 계단 길이(z) */
export const RISE = 0.19
export const STEPS = 9
export const RUN = 4 / STEPS
/**
 * 돌음 계단 (사용자 그림 '계단 구조': 층 사이 꺾이는 곳에 평평한 쉼 단 대신 부채꼴 단): 두 곧은 계단 사이 안쪽 기둥을 중심으로
 * 반 바퀴(180°)를 WIND 단으로 나눠 오른다. 한 층 = 곧은 9 + 돌음 6 + 곧은 9 = 24 단 (예전 12 + 12 와 층 높이 같다)
 */
export const WIND = 6
const FLIGHT_Z0_ = 1.5
const PER = 2 * STEPS + WIND
/** 층 높이: E(B1) 0 · A 돌음 계단 가운데 · M 유치부 층 · B 돌음 계단 가운데 · T(1F) · C 내려가는 돌음 계단 가운데 · D(B2) */
export const LEVEL = { E: 0, A: (PER / 2) * RISE, M: PER * RISE, B: 1.5 * PER * RISE, T: 2 * PER * RISE, C: (-PER / 2) * RISE, D: -PER * RISE }
/**
 * 돌음 계단 3곳: 안쪽 기둥(pivot, 두 계단 사이 틈의 북쪽 끝) · 들어오는 쪽(from: 곧은 계단이 기둥 서(-1)/동(+1)) ·
 * 시작 높이 lo(앞 계단 꼭대기) · 방향(오름 +1 / 내림 -1). 단 k(0..WIND-1) 높이 = lo + dir*(k+1)*RISE
 */
export const WINDERS = {
  A: { region: 'A', pivot: [0, FLIGHT_Z0_], from: -1, lo: LEVEL.E + STEPS * RISE, dir: 1 },
  B: { region: 'B', pivot: [6.0, FLIGHT_Z0_], from: -1, lo: LEVEL.M + STEPS * RISE, dir: 1 },
  C: { region: 'C', pivot: [-5.9, FLIGHT_Z0_], from: 1, lo: LEVEL.E - STEPS * RISE, dir: -1 },
} as const
/** 돌음 계단 끝 높이 (다음 곧은 계단이 시작하는 높이) */
export const windEnd = (w: { lo: number; dir: number }) => w.lo + w.dir * WIND * RISE
/** 기둥 기준 각도 θ (들어오는 쪽 0 → 북 π/2 → 나가는 쪽 π) */
export function windAngle(w: { pivot: readonly [number, number]; from: number }, x: number, z: number): number {
  const dx = (x - w.pivot[0]) * w.from, dz = w.pivot[1] - z // 들어오는 쪽(from)을 +, 북을 +
  return Math.min(Math.PI, Math.max(0, Math.atan2(dz, dx)))
}
/** 돌음 계단 위 (x,z) 의 단 번호 0..WIND-1 */
export const windStep = (w: { pivot: readonly [number, number]; from: number }, x: number, z: number) =>
  Math.min(WIND - 1, Math.floor(windAngle(w, x, z) / (Math.PI / WIND)))
/** 계단실 바깥 벽 (안쪽 면) */
export const SHAFT = { x0: -9, x1: 9, z0: 0, z1: 8.8, y0: LEVEL.D, h: LEVEL.T + 3.4 }
/** 계단 구간 z (아래 끝 FLIGHT_Z1 ↔ 위 끝 FLIGHT_Z0 이 계단마다 바뀐다) */
export const FLIGHT_Z0 = FLIGHT_Z0_
export const FLIGHT_Z1 = 5.5

type Region = { name: string; x0: number; x1: number; z0: number; z1: number }
/** 걸을 수 있는 구역 (바깥 벽에서 0.3m, 구역 사이 틈 0.4m) */
export const REGIONS: Record<'E' | 'F1' | 'A' | 'F2' | 'M' | 'F3' | 'B' | 'F4' | 'T' | 'D1' | 'C' | 'D2' | 'Z', Region> = {
  E: { name: 'B1 입구', x0: -5.7, x1: -0.2, z0: FLIGHT_Z1, z1: 7.6 },
  D1: { name: '내려가는 계단 1', x0: -5.7, x1: -3.1, z0: FLIGHT_Z0, z1: FLIGHT_Z1 },
  C: { name: '내려가는 돌음 계단', x0: -8.7, x1: -3.1, z0: 0.3, z1: FLIGHT_Z0 },
  D2: { name: '내려가는 계단 2', x0: -8.7, x1: -6.1, z0: FLIGHT_Z0, z1: FLIGHT_Z1 },
  Z: { name: 'B2 쉼 단', x0: -8.7, x1: -6.1, z0: FLIGHT_Z1, z1: 8.5 },
  F1: { name: '계단 1', x0: -2.7, x1: -0.2, z0: FLIGHT_Z0, z1: FLIGHT_Z1 },
  A: { name: '돌음 계단 1', x0: -2.7, x1: 2.8, z0: 0.3, z1: FLIGHT_Z0 },
  F2: { name: '계단 2', x0: 0.2, x1: 2.8, z0: FLIGHT_Z0, z1: FLIGHT_Z1 },
  M: { name: '유치부 층', x0: 0.2, x1: 5.8, z0: FLIGHT_Z1, z1: 8.5 },
  F3: { name: '계단 3', x0: 3.2, x1: 5.8, z0: FLIGHT_Z0, z1: FLIGHT_Z1 },
  B: { name: '돌음 계단 2', x0: 3.2, x1: 8.7, z0: 0.3, z1: FLIGHT_Z0 },
  F4: { name: '계단 4', x0: 6.2, x1: 8.7, z0: FLIGHT_Z0, z1: FLIGHT_Z1 },
  T: { name: '1F 쉼 단', x0: 6.2, x1: 8.7, z0: FLIGHT_Z1, z1: 8.5 },
}
const inR = (r: Region, x: number, z: number) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1
export function hpWalkable(x: number, z: number): boolean {
  return Object.values(REGIONS).some((r) => inR(r, x, z))
}

const up = (base: number, i: number) => base + Math.min(STEPS, Math.max(1, i)) * RISE
const down = (base: number, i: number) => base - Math.min(STEPS, Math.max(1, i)) * RISE
/** 서 있는 곳의 바닥 높이 */
export function hpFloorY(x: number, z: number): number {
  const R = REGIONS
  if (inR(R.E, x, z)) return LEVEL.E
  if (inR(R.M, x, z)) return LEVEL.M
  if (inR(R.T, x, z)) return LEVEL.T
  if (inR(R.Z, x, z)) return LEVEL.D
  // 돌음 계단: 기둥을 도는 각도로 단이 정해진다
  for (const w of Object.values(WINDERS)) if (inR(R[w.region], x, z)) return w.lo + w.dir * (windStep(w, x, z) + 1) * RISE
  // 내려가는 계단: D1 은 남에서 북으로, D2 는 북에서 남으로 내려간다
  if (inR(R.D1, x, z)) return down(LEVEL.E, Math.floor((FLIGHT_Z1 - z) / RUN) + 1)
  if (inR(R.D2, x, z)) return down(windEnd(WINDERS.C), Math.floor((z - FLIGHT_Z0) / RUN) + 1)
  // 계단 1·3 은 남(z 큰 쪽)에서 북으로, 2·4 는 북에서 남으로 오른다
  if (inR(R.F1, x, z)) return up(LEVEL.E, Math.floor((FLIGHT_Z1 - z) / RUN) + 1)
  if (inR(R.F2, x, z)) return up(windEnd(WINDERS.A), Math.floor((z - FLIGHT_Z0) / RUN) + 1)
  if (inR(R.F3, x, z)) return up(LEVEL.M, Math.floor((FLIGHT_Z1 - z) / RUN) + 1)
  if (inR(R.F4, x, z)) return up(windEnd(WINDERS.B), Math.floor((z - FLIGHT_Z0) / RUN) + 1)
  return 0
}

/** HUD 영역 이름 */
export function hpArea(x: number, z: number): string {
  const R = REGIONS
  if (inR(R.D1, x, z) || inR(R.C, x, z) || inR(R.D2, x, z) || inR(R.Z, x, z)) return 'B2 시온홀 · 충성홀 내려가는 계단'
  if (inR(R.M, x, z) || inR(R.F2, x, z)) return '유치부 층 계단'
  if (inR(R.T, x, z) || inR(R.F4, x, z) || inR(R.B, x, z) || inR(R.F3, x, z)) return '1F 사랑홀 가는 계단'
  return 'B1 화평홀 옆 계단'
}

/** B1 입구 문 (→ 화평홀·기쁨홀 로비, pair 'foyer-hpstair') · 1F 문 (→ 사랑홀 로비, pair 'lobby-hpstair') */
export const FOYER_DOOR: [number, number] = [(REGIONS.E.x0 + REGIONS.E.x1) / 2, 8.1]
export const FOYER_LANDING: [number, number] = [FOYER_DOOR[0], 6.2]
/** B1 입구 왼쪽 반 문 (→ 로비 계단실 입구 왼쪽, pair 'foyer-hpstair-down') — 들어오면 내려가는 계단 앞 */
export const FOYER_DOWN_DOOR: [number, number] = [(REGIONS.D1.x0 + REGIONS.D1.x1) / 2, 8.1]
export const FOYER_DOWN_LANDING: [number, number] = [FOYER_DOWN_DOOR[0], 6.2]
/** B2 쉼 단 문 (→ B2 시온홀·충성홀 앞 로비, pair 'hpstair-b2') */
export const B2_DOOR: [number, number] = [(REGIONS.Z.x0 + REGIONS.Z.x1) / 2, 9.0]
export const B2_LANDING: [number, number] = [B2_DOOR[0], 7.2]
/**
 * 남쪽 벽에 뚫린 입구 (사용자 요청: 문 없이 뚫린 입구, B1 은 로비 쪽 계단실 입구와 같은 크기).
 * B1: 오르내리는 계단 모두로 들어가는 넓은 입구 하나 · B2: 같은 높이의 입구 (아래 쉼 단 폭)
 */
export const OPENINGS = {
  B1: { x0: REGIONS.E.x0 + 0.2, x1: REGIONS.E.x0 + 0.2 + 5.0, y: LEVEL.E, h: 2.7 },
  B2: { x0: REGIONS.Z.x0 + 0.1, x1: REGIONS.Z.x1 - 0.1, y: LEVEL.D, h: 2.7 },
}
export const LOBBY_DOOR: [number, number] = [(REGIONS.T.x0 + REGIONS.T.x1) / 2, 9.0]
export const LOBBY_LANDING: [number, number] = [LOBBY_DOOR[0], 7.2]
/** 들어오면 계단 쪽(북)을 본다 */
export const LANDING_FACE = Math.PI

/** 방 바닥 사각형 (걷기는 hpWalkable 이 자른다; isWalkable 의 1m 여유 밖으로) */
export const FLOOR = { x: 0, z: 4.4, w: 21, d: 12.5 }
export const HP_OBSTACLES: Box[] = []

/** 점광원 [x, y, z, 세기, 거리] (≤ 6) */
export const HP_LIGHTS: [number, number, number, number, number][] = [
  [-1.4, LEVEL.E + 2.6, 4, 0.9, 8],
  [0, LEVEL.A + 2.6, 0.9, 0.9, 8],
  [3, LEVEL.M + 2.6, 7, 0.9, 8],
  [6, LEVEL.B + 2.6, 0.9, 0.9, 8],
  [7.4, LEVEL.T + 2.6, 7, 1.0, 8],
  [-6, LEVEL.C + 2.4, 3.5, 1.0, 9], // 내려가는 계단
]

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
/** 카메라: 계단실 벽 안, 그 자리 바닥 + 0.5 위, 내 발 + 3.6 아래 */
export function constrainHpCamera(cam: { x: number; y: number; z: number }, px: number, pz: number) {
  cam.x = clamp(cam.x, SHAFT.x0 + 0.2, SHAFT.x1 - 0.2)
  cam.z = clamp(cam.z, SHAFT.z0 + 0.2, SHAFT.z1 - 0.2)
  const fy = hpFloorY(px, pz)
  cam.y = clamp(cam.y, Math.max(fy, hpFloorY(cam.x, cam.z)) + 0.5, fy + 3.6)
}
