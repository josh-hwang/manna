/**
 * 사랑홀 2층·3층 — 사랑홀(본당) 뒤·양옆 발코니 (사용자 영상 IMG_7576). 좌표는 사랑홀과 같은 x·z (x 좌↔우, z 강단(-)↔뒤(+)),
 * 이 방의 바닥 y=0 은 발코니 판 윗면(사랑홀 y=6). 계단식 단 높이·의자 줄은 sarang/balcony.ts (1층에서도 보여서 사랑홀이 같이 그린다).
 * 2F 사랑홀 로비 사랑홀 쪽 벽 문 → 2층 가로 통로 양끝 옆벽 출입구 계단으로 들어온다.
 * 로비 z(북-·남+) 는 사랑홀 x(좌-·우+)와 같은 방향 (로비 동쪽 벽 = 사랑홀 뒤 벽).
 * 순수 데이터라 three 없이 테스트한다.
 */
import type { Box } from '../../../config/church'
import {
  FOLDING_X, SEAT_ROWS, SIDE_EXIT, STONE_COLUMNS, STONE_COLUMN_R, UPPER_FLOOR_Z, WALL_Z, balconyY, seatBox,
} from '../sarang/balcony'
import { BALCONY_WALL_X, JOG_Z, SIDE_BALCONY_Z0, SIDE_FRONT_X, SIDE_STAIR, SIDE_WALL_X, sideStairY, zf } from '../sarang/layout'

/** 사랑홀 발코니 윗면 높이 (사랑홀 build 의 발코니 판 y 6) */
export const BALCONY_FLOOR_Y = 6
/** 사랑홀 천장(16.84)까지 */
export const H = 16.84 - BALCONY_FLOOR_Y
/** 발코니 앞 난간(흰 패러핏)에서 이만큼 안쪽까지만 걷는다 */
export const RAIL_M = 0.6
/** 옆 발코니 앞선 |x|, 시작 z */
export const SIDE_X = SIDE_FRONT_X
export const SIDE_Z0 = -6
/** 방 바닥 사각형 (뒤 벽 0.5m 앞까지 걷는다, 옆은 옆벽 출입구 계단 끝까지 — 옆벽 안쪽은 WALK_X 로 자른다) */
export const FLOOR = { x: 0, z: 9.55, w: 60.7, d: 45.7 }
/** 옆벽 안쪽 걷는 끝 |x| (옆벽 23.9 에서 1.4m) */
export const WALK_X = 22.5

/** 2층에서 걸어 내려가는 흰 계단 윗부분 (옆 발코니 자리, downZ 문 아래까지) */
export const onSideStair2F = (x: number, z: number) =>
  Math.abs(Math.abs(x) - SIDE_STAIR.x) <= SIDE_STAIR.w / 2 - 0.3 && z >= SIDE_STAIR.downZ - 0.6 && z < SIDE_STAIR.z1

/** 흰 계단 꼭대기와 옆 발코니 사이 계단참 */
export const onStairLanding = (x: number, z: number) =>
  Math.abs(x) >= SIDE_X + RAIL_M && Math.abs(x) <= SIDE_WALL_X - 0.3 && z >= SIDE_STAIR.z1 && z < SIDE_BALCONY_Z0

/** 발코니 위인가 (앞 난간 안쪽 · 옆벽 안쪽, 또는 옆벽 출입구 계단 · 흰 계단 윗부분) */
export function onSarangBalcony(x: number, z: number): boolean {
  if (onSideStair2F(x, z) || onStairLanding(x, z)) return true
  if (Math.abs(x) > WALK_X) {
    // 계단 꼭대기 ~ 튀어나온 벽 사이의 넓은 앞 공간, 그리고 2층 옆문 홈
    if (z >= SIDE_BALCONY_Z0 && z <= JOG_Z - 0.3 && Math.abs(x) <= SIDE_WALL_X - 0.3) return true
    return Math.abs(x) <= SIDE_EXIT.x1 - 0.3 && Math.abs(z - SIDE_EXIT.z) <= SIDE_EXIT.w / 2 - 0.3
  }
  // 옆 발코니는 SIDE_BALCONY_Z0 부터 (그 앞은 계단참과 1층으로 내려가는 흰 계단)
  if (Math.abs(x) >= SIDE_X + RAIL_M && z >= SIDE_BALCONY_Z0) return true
  // 뒤 발코니 (옆 발코니와 만나는 모서리는 x=±SIDE_X 의 앞선 높이로 이어 붙인다)
  return z >= zf(Math.min(Math.abs(x), SIDE_X)) + RAIL_M
}
/** 서 있는 곳 높이 (계단식 단 · 계단실 · 흰 사선 계단은 1층 디딤판 높이 - 발코니 높이) */
export const sarang2FFloorY = (x: number, z: number) =>
  onSideStair2F(x, z) ? sideStairY(z) - SIDE_STAIR.top : balconyY(x, z)
/** 흰 계단: 2층 문(내려가다 → 1층) · 1층에서 올라와 서는 곳 (올라가는 쪽 +z 를 본다) */
export const SIDE_STAIR_DOWN: [number, number][] = [[-SIDE_STAIR.walkX, SIDE_STAIR.downZ], [SIDE_STAIR.walkX, SIDE_STAIR.downZ]]
export const SIDE_STAIR_2F_LAND: [number, number][] = [[-SIDE_STAIR.walkX, SIDE_STAIR.land2fZ], [SIDE_STAIR.walkX, SIDE_STAIR.land2fZ]]

/** 2층 가로 통로 양끝 옆벽 출입구 계단 아래 문 → 2층 로비 (사랑홀 왼쪽 = 로비 북쪽) / 로비에서 들어오면 계단 위 가로 통로 끝, 안쪽을 본다 */
export const SIDE_DOOR_N: [number, number] = [-(SIDE_EXIT.x1 - 0.4), SIDE_EXIT.z]
export const SIDE_DOOR_S: [number, number] = [SIDE_EXIT.x1 - 0.4, SIDE_EXIT.z]
export const SIDE_LAND_N: [number, number] = [-(SIDE_WALL_X - 2), SIDE_EXIT.z]
export const SIDE_LAND_S: [number, number] = [SIDE_WALL_X - 2, SIDE_EXIT.z]
export const SIDE_LAND_FACE_N = Math.PI / 2
export const SIDE_LAND_FACE_S = -Math.PI / 2
/** 처음(다른 길 없이) 들어오면: 2층 가로 통로 가운데, 강단을 본다 */
export const SPAWN: [number, number] = [0, (25 + 23) / 2]

const box = (x0: number, x1: number, z0: number, z1: number): Box => ({ x0, x1, z0, z1 })
/** 막는 곳: 장의자·의자 줄, 돌기둥, 뒤 벽 접이식 의자 줄 */
export const SARANG2F_OBSTACLES: Box[] = [
  ...SEAT_ROWS.map((r) => { const b = seatBox(r); return box(b.x0, b.x1, b.z0, b.z1) }),
  ...STONE_COLUMNS.map(([x, z]) => box(x - STONE_COLUMN_R, x + STONE_COLUMN_R, z - STONE_COLUMN_R, z + STONE_COLUMN_R)),
  box(-FOLDING_X, FOLDING_X, WALL_Z - 0.8, WALL_Z),
]

/** HUD 영역: 3층 단·맨 뒤 통로 */
export function sarang2FArea(_x: number, z: number): string | undefined {
  return z >= UPPER_FLOOR_Z ? '사랑홀 3층' : undefined
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
/** 카메라: 사랑홀 벽 안쪽, 그 자리 단 위·천장 아래 (발코니 앞으로 나가 회중석 위를 내려다볼 수 있다) */
export function constrainSarang2FCamera(cam: { x: number; y: number; z: number }, px: number, pz: number) {
  const wx = (cam.z < JOG_Z ? SIDE_WALL_X : BALCONY_WALL_X) - 0.5
  cam.x = clamp(cam.x, -wx, wx)
  // 옆벽 출입구 계단 안이면 홈 안까지 (계단을 내려가는 모습을 따라간다)
  if (Math.abs(px) > SIDE_WALL_X - 0.3 && Math.abs(pz - SIDE_EXIT.z) <= SIDE_EXIT.w / 2) {
    cam.z = clamp(cam.z, SIDE_EXIT.z - SIDE_EXIT.w / 2 + 0.2, SIDE_EXIT.z + SIDE_EXIT.w / 2 - 0.2)
  }
  cam.z = clamp(cam.z, -13.4, WALL_Z - 0.3)
  // 흰 사선 계단을 내려가는 사람을 따라 발코니 아래로도
  const low = onSideStair2F(px, pz) ? Math.min(0, sarang2FFloorY(px, pz)) : balconyY(cam.x, cam.z)
  cam.y = clamp(cam.y, Math.min(low, balconyY(cam.x, cam.z)) + 0.8, H - 0.5)
}
