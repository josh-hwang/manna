/**
 * 2층 로비 — 1F 둥근 홀 위를 도는 발코니 링. 좌표는 1F 와 같은 x·z,
 * 이 방의 바닥 y=0 은 1F 링 윗면(BALCONY_TOP 5.4). 가운데(반지름 RING_IN 안)는 뚫려 1F 가 내려다보인다.
 * 순수 데이터라 three 없이 테스트한다.
 */
import { BALCONY_TOP, R, RING_IN, SPIRALS, WEST_H, deg, faceCenter, polar, spiralT } from '../lobby/layout'

/** 2F 바닥에서 천장(1F 복층 천장 9m)까지 */
export const H = WEST_H - BALCONY_TOP
/** 1F 로비를 이 방 좌표로 내려 놓는 높이 */
export const LOWER = -BALCONY_TOP
/** 유리 난간에서 이만큼 안쪽까지만 걷는다 */
export const RAIL_M = 0.6
/** 계단이 올라오는 구멍: 계단 rIn 에서 이만큼 안쪽에 난간 */
export const WELL_IN = SPIRALS[0].rIn - 0.3

/** 2F 바닥 위인가 (링 + 계단 구멍 제외) */
export function on2F(x: number, z: number): boolean {
  const r = Math.hypot(x, z)
  if (r < RING_IN + RAIL_M) return false
  if (r >= WELL_IN - RAIL_M)
    for (const s of SPIRALS) {
      const t = spiralT(s, x, z)
      const clt = RAIL_M / WELL_IN / Math.abs(s.a1 - s.a0)
      if (t >= -clt && t <= 1) return false
    }
  return true
}

/** 동쪽 양 끝 사랑홀 문 → (1F) 사랑홀 */
export const SARANG_DEG_2F = [-45, 45]
export const SARANG_DOORS_2F: [number, number][] = SARANG_DEG_2F.map((d) => polar(14.3, deg(d)))
/** 계단 꼭대기 바로 너머 문 → 1F 로비 */
export const DOWN_N = polar(13.15, deg(-115 + 2))
export const DOWN_S = polar(13.15, deg(115 - 2))
/** 계단을 올라와 도착하는 곳 (꼭대기에서 링을 따라 조금 더) */
export const HEAD_N = polar(12.5, deg(-105))
export const HEAD_S = polar(12.5, deg(105))
export const HEAD_FACE_N = faceCenter(HEAD_N)
export const HEAD_FACE_S = faceCenter(HEAD_S)
/** 처음(다른 길 없이) 들어오면: 동쪽 링 가운데 (사랑홀 쪽) */
export const SPAWN: [number, number] = polar(11.5, 0)

/** 점광원 [x, y, z, 세기, 거리] — 이 방 좌표 (y<0 은 아래 1F 로비를 비춘다) */
export const LIGHTS_2F: [number, number, number, number, number][] = [
  [11.5, 3.1, 0, 0.5, 14],
  [-6, 3.1, -10.4, 0.45, 14],
  [-6, 3.1, 10.4, 0.45, 14],
  [0, 0.5, 0, 0.55, 20],
  [0, -2.5, 0, 0.5, 20],
]

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

/** 카메라: 둥근 벽 안쪽 0.4m, 벽에 막혀 뒤로 못 간 만큼 위로, 높이는 2F 천장 아래 */
export function constrainLobby2FCamera(cam: { x: number; y: number; z: number }, px: number, pz: number) {
  const h0 = Math.hypot(cam.x - px, cam.z - pz)
  const r = Math.hypot(cam.x, cam.z)
  if (r > R - 0.4) {
    cam.x *= (R - 0.4) / r
    cam.z *= (R - 0.4) / r
  }
  const h1 = Math.hypot(cam.x - px, cam.z - pz)
  if (h1 < h0) cam.y += (h0 - h1) * 0.6
  cam.y = clamp(cam.y, 0.8, H - 0.35)
}
