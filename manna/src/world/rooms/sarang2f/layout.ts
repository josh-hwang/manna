/**
 * 사랑홀 2층 — 사랑홀(본당) 뒤·양옆 발코니. 좌표는 사랑홀과 같은 x·z (x 좌↔우, z 강단(-)↔뒤(+)),
 * 이 방의 바닥 y=0 은 발코니 윗면(사랑홀 y=6). 2F 사랑홀 로비 남북 끝 입구에서 들어온다.
 * 로비 z(북-·남+) 는 사랑홀 x(좌-·우+)와 같은 방향 (로비 동쪽 벽 = 사랑홀 뒤 벽).
 * 순수 데이터라 three 없이 테스트한다.
 */
import { zf } from '../sarang/layout'

/** 사랑홀 발코니 윗면 높이 (사랑홀 build 의 발코니 판 y 6) */
export const BALCONY_FLOOR_Y = 6
/** 사랑홀 천장(16.84)까지 */
export const H = 16.84 - BALCONY_FLOOR_Y
/** 발코니 앞 난간(흰 패러핏)에서 이만큼 안쪽까지만 걷는다 */
export const RAIL_M = 0.6
/** 옆 발코니 앞선 |x|, 시작 z */
export const SIDE_X = 19
export const SIDE_Z0 = -6

/** 발코니 위인가 */
export function onSarangBalcony(x: number, z: number): boolean {
  if (Math.abs(x) >= SIDE_X + RAIL_M && z >= SIDE_Z0 + RAIL_M) return true
  // 뒤 발코니 (옆 발코니와 만나는 모서리는 x=±SIDE_X 의 앞선 높이로 이어 붙인다)
  return z >= zf(Math.min(Math.abs(x), SIDE_X)) + RAIL_M
}

/** 뒤 벽 출입문 → 2F 사랑홀 로비 (pair: 로비 북쪽 끝 = 사랑홀 왼쪽) */
export const DOOR_N: [number, number] = [-15.5, 30.4]
export const DOOR_S: [number, number] = [15.5, 30.4]
/** 로비에서 들어와 서는 곳: 문 앞, 강단 쪽(-z)을 본다 */
export const LAND_N: [number, number] = [-15.5, 28]
export const LAND_S: [number, number] = [15.5, 28]
export const SPAWN: [number, number] = [0, 26]

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
/** 카메라: 사랑홀 벽 안쪽, 천장 아래 (발코니 앞으로 나가 회중석 위를 내려다볼 수 있다) */
export function constrainSarang2FCamera(cam: { x: number; y: number; z: number }, _px: number, _pz: number) {
  cam.x = clamp(cam.x, -23.4, 23.4)
  cam.z = clamp(cam.z, -13.4, 31.6)
  cam.y = clamp(cam.y, 0.8, H - 0.5)
}
