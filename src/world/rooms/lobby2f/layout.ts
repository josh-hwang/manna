/**
 * 2층 로비 — 1F 사랑홀 로비 위 ㄷ자 발코니 (사랑홀 쪽 띠 + 남북 끝 띠). 좌표는 1F 와 같은 x·z,
 * 이 방의 바닥 y=0 은 1F 발코니 윗면(BALCONY_TOP 5.4). 유리문 쪽은 뚫려 있어 1F 로비와 광장 유리벽이 보인다.
 * 순수 데이터라 three 없이 테스트한다.
 */
import { BALCONY, BALCONY_TOP, EAST_X, END_Z, SPIRALS, WEST_H, deg, facadeX, faceTo, spiralR, spiralT } from '../lobby/layout'

/** 2F 바닥에서 천장(1F 복층 천장 9m)까지 */
export const H = WEST_H - BALCONY_TOP
/** 1F 로비를 이 방 좌표로 내려 놓는 높이 */
export const LOWER = -BALCONY_TOP
/** 유리 난간에서 이만큼 안쪽까지만 걷는다 */
export const RAIL_M = 0.6

/** 2F 바닥 위인가 (발코니 + 계단 구멍 제외) */
export function on2F(x: number, z: number): boolean {
  if (x < facadeX(z) + 0.6) return false
  if (!(x >= BALCONY.x + RAIL_M || Math.abs(z) >= BALCONY.z + RAIL_M)) return false
  for (const s of SPIRALS) {
    const r = spiralR(s, x, z)
    if (r > s.rOut + RAIL_M) continue
    const t = spiralT(s, x, z)
    const clt = RAIL_M / Math.max(r, 1) / Math.abs(s.a1 - s.a0)
    if (t >= -clt && t <= 1 + clt) return false
  }
  return true
}

/** 사랑홀 쪽 벽 남북 끝 사랑홀 입구 → (1F) 사랑홀 */
export const SARANG_DOORS_2F: [number, number][] = [[EAST_X - 0.8, -15.5], [EAST_X - 0.8, 15.5]]
/** 곡선 계단 꼭대기 바로 너머 문 → 1F 로비 */
const top = (s: (typeof SPIRALS)[number], extra: number): [number, number] => {
  const a = s.a1 + Math.sign(s.a1 - s.a0) * deg(extra)
  const r = (s.rIn + s.rOut) / 2
  return [s.cx + r * Math.cos(a), s.cz + r * Math.sin(a)]
}
export const DOWN_N = top(SPIRALS[0], 18)
export const DOWN_S = top(SPIRALS[1], 18)
/** 계단을 올라와 도착하는 곳 (꼭대기에서 끝 띠를 따라 사랑홀 쪽으로 조금), 2F 가운데 쪽을 본다 */
export const HEAD_N: [number, number] = [1.5, -END_Z + 2.5]
export const HEAD_S: [number, number] = [1.5, END_Z - 2.5]
export const HEAD_FACE_N = faceTo(HEAD_N, [5, 0])
export const HEAD_FACE_S = faceTo(HEAD_S, [5, 0])
/** 처음(다른 길 없이) 들어오면: 사랑홀 쪽 띠 가운데 */
export const SPAWN: [number, number] = [5, 0]

/** 점광원 [x, y, z, 세기, 거리] — 이 방 좌표 (y<0 은 아래 1F 로비를 비춘다) */
export const LIGHTS_2F: [number, number, number, number, number][] = [
  [5, 3.1, -9, 0.45, 14],
  [5, 3.1, 9, 0.45, 14],
  [-3, 3.1, -15, 0.4, 10],
  [-3, 3.1, 15, 0.4, 10],
  [-4, 0.5, 0, 0.5, 20],
  [0, -2.5, 0, 0.5, 18],
]

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

/** 카메라: 벽·유리벽 안쪽 0.4m, 막혀서 뒤로 못 간 만큼 위로, 높이는 2F 천장 아래 */
export function constrainLobby2FCamera(cam: { x: number; y: number; z: number }, px: number, pz: number) {
  const h0 = Math.hypot(cam.x - px, cam.z - pz)
  cam.z = clamp(cam.z, -END_Z + 0.4, END_Z - 0.4)
  cam.x = clamp(cam.x, facadeX(cam.z) + 0.4, EAST_X - 0.4)
  const h1 = Math.hypot(cam.x - px, cam.z - pz)
  if (h1 < h0) cam.y += (h0 - h1) * 0.6
  cam.y = clamp(cam.y, 0.8, H - 0.35)
}
