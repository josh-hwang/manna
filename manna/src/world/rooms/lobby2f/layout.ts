/**
 * 2층 로비 — 1F 사랑홀 로비 바로 위, 바닥이 로비 전체를 덮는다 (남북 끝 곡선 계단 자리만 난간 두른 반원 구멍).
 * 좌표는 1F 와 같은 x·z, 이 방의 바닥 y=0 은 1F 위층 바닥 윗면(BALCONY_TOP 5.4). 서쪽은 광장 쪽 유리벽.
 * 순수 데이터라 three 없이 테스트한다.
 */
import type { Box } from '../../../config/church'
import { BALCONY_TOP, EAST_X, END_Z, SPIRALS, STAIR_DOOR_2F, STAIR_SWAP_UP, WEST_H, facadeX, onStair, overStairHole, spiralR, spiralT, stairAt, stairFloor, stairUpFacing } from '../lobby/layout'

/** 2F 바닥에서 천장(1F 복층 천장 9m)까지 */
export const H = WEST_H - BALCONY_TOP
/** 1F 로비를 이 방 좌표로 내려 놓는 높이 */
export const LOWER = -BALCONY_TOP
/** 유리 난간에서 이만큼 안쪽까지만 걷는다 */
export const RAIL_M = 0.6

/** 2F 바닥 위인가 (유리벽 안쪽, 계단 구멍 제외) */
export function on2F(x: number, z: number): boolean {
  if (x < facadeX(z) + 0.6) return false
  for (const s of SPIRALS) {
    const r = spiralR(s, x, z)
    if (r > s.rOut + RAIL_M) continue
    const t = spiralT(s, x, z)
    const clt = RAIL_M / Math.max(r, 1) / Math.abs(s.a1 - s.a0)
    if (t >= -clt && t <= 1 + clt) return false
  }
  return true
}

/** 사랑홀 쪽 벽 문 → 사랑홀 2층 가로 통로 옆벽 출입구 (사용자 요청 — 예전 남북 끝 입구 ±15.5 는 없앴다) / 사랑홀에서 나오면 서는 곳 (광장 쪽 서를 본다) */
export const SARANG_SIDE_DOORS_2F: [number, number][] = [[EAST_X - 0.8, -12.5], [EAST_X - 0.8, 12.5]]
export const SARANG_SIDE_LANDINGS_2F: [number, number][] = [[EAST_X - 3, -12.5], [EAST_X - 3, 12.5]]
/**
 * 곡선 계단을 걸어서 내려간다: 2F 에서는 계단 윗부분(t STAIR_DOOR_2F..1)을 걷고(바닥 높이는 1F 디딤판 - BALCONY_TOP),
 * t STAIR_DOOR_2F 문을 밟으면 1F 의 같은 계단 위로 이어진다. 1F 에서 꼭대기까지 올라오면 여기 t STAIR_SWAP_UP 에 이어서 선다.
 */
export const DOWN_N = stairAt(SPIRALS[0], STAIR_DOOR_2F)
export const DOWN_S = stairAt(SPIRALS[1], STAIR_DOOR_2F)
/** 1F 에서 계단을 올라와 이어지는 자리 (계단 위, 올라가는 쪽을 본다) */
export const HEAD_N: [number, number] = stairAt(SPIRALS[0], STAIR_SWAP_UP)
export const HEAD_S: [number, number] = stairAt(SPIRALS[1], STAIR_SWAP_UP)
export const HEAD_FACE_N = stairUpFacing(SPIRALS[0], STAIR_SWAP_UP)
export const HEAD_FACE_S = stairUpFacing(SPIRALS[1], STAIR_SWAP_UP)
/** 2F 계단 위 (t 0.5..1) 또는 2F 바닥 위 */
export const onStair2F = (x: number, z: number) => onStair(x, z, STAIR_DOOR_2F - 0.1, 1.06)
export function lobby2FWalkable(x: number, z: number): boolean {
  return on2F(x, z) || !!onStair2F(x, z)
}
/** 2F 바닥 높이: 계단 위면 (1F 디딤판 높이 - 2F 바닥 높이), 아니면 0 */
export function lobby2FFloorY(x: number, z: number): number {
  const o = onStair2F(x, z)
  return o && o.t < 1 ? stairFloor(o.s, o.t) - BALCONY_TOP : 0
}
/** 처음(다른 길 없이) 들어오면: 사랑홀 쪽 띠 가운데 */
export const SPAWN: [number, number] = [5, 0]

// ===== 영상(2F 사랑홀 로비) 기준 가구 — 이 방 좌표, 바닥 y=0 =====
/**
 * 모임 자리는 로비 가운데가 아니라 양쪽 옆(남·북)에 하나씩 (사용자 지적): 사랑홀 쪽 벽에 큰 TV + 그 밑 나무 장 + 옆 나무 강대상.
 * 가운데('사랑홀 2층' 간판 밑)는 비워 둔다.
 */
export const GATHER_Z = [-9, 9]
export const TV_2F = { y: 1.6, w: 2.0, h: 1.13 }
export const TV_CABINET_2F = { w: 2.4, d: 0.55, h: 0.8 }
/** 강대상: 나무 장 옆, 로비 가운데 쪽 */
export const LECTERNS_2F: [number, number][] = GATHER_Z.map((z) => [EAST_X - 0.5, z - Math.sign(z) * 1.8])
/**
 * 모임 의자 줄: TV(동) 를 본다. 맨 앞줄은 나무 팔걸이 의자, 뒤는 은빛 접이식 의자.
 * TV 장과 맨 앞줄 사이는 사람이 지나다니는 통로 (4m 넘게)
 */
export const CHAIR_ROWS_X = [2.8, 1.8, 0.8, -0.2]
export const CHAIR_COL_DZ = Array.from({ length: 8 }, (_, i) => -2.45 + i * 0.7)
export const CHAIR_BLOCKS: Box[] = GATHER_Z.map((z) => ({
  x0: CHAIR_ROWS_X[CHAIR_ROWS_X.length - 1] - 0.32, x1: CHAIR_ROWS_X[0] + 0.32, z0: z - 2.8, z1: z + 2.8,
}))
/** 세로 홈 나무 원기둥 (2F 에만, 계단 구멍 동쪽) */
export const COLUMNS_2F: [number, number][] = [[0.6, -14.6], [0.6, 14.6]]
export const COLUMN_2F_R = 0.55
/** 사랑홀 쪽 중앙(동상 뒤) 벽 흰 접이식 칸막이 (z0..z1) */
export const PARTITION_Z: [number, number] = [-5.4, 5.4]
export const PARTITION_H = 3.6
/** 세족 청동 조각상 받침: 사랑홀 쪽 벽 가운데 '사랑홀 2층' 간판 밑 (사용자 요청으로 북쪽 끝에서 옮김). 폭 w(x)·길이 d(z), 벽을 따라 옆모습이 보이게 ry */
export const STATUE_2F = { x: EAST_X - 0.75, z: 0, w: 0.9, d: 2.0, ry: Math.PI / 2 }
/** 검은 스탠딩 테이블 (둥근 상판) */
export const HIGH_TABLES_2F: [number, number][] = [[4.7, -END_Z + 0.8], [2, END_Z - 0.8]]
export const HIGH_TABLE_R = 0.35

const centered = ([x, z]: [number, number], w: number, d: number): Box => ({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 })
export const LOBBY2F_OBSTACLES: Box[] = [
  ...CHAIR_BLOCKS,
  ...GATHER_Z.map((z) => ({ x0: EAST_X - TV_CABINET_2F.d, x1: EAST_X, z0: z - TV_CABINET_2F.w / 2, z1: z + TV_CABINET_2F.w / 2 })),
  ...LECTERNS_2F.map((p) => centered(p, 0.55, 0.6)),
  ...COLUMNS_2F.map((p) => centered(p, COLUMN_2F_R * 2, COLUMN_2F_R * 2)),
  centered([STATUE_2F.x, STATUE_2F.z], STATUE_2F.w, STATUE_2F.d),
  ...HIGH_TABLES_2F.map((p) => centered(p, HIGH_TABLE_R * 2, HIGH_TABLE_R * 2)),
]

/** 점광원 [x, y, z, 세기, 거리] — 이 방 좌표 */
export const LIGHTS_2F: [number, number, number, number, number][] = [
  [5, 4.3, -9, 0.45, 14],
  [5, 4.3, 9, 0.45, 14],
  [-3, 4.3, -15, 0.4, 10],
  [-3, 4.3, 15, 0.4, 10],
  [-5, 4.3, -5, 0.4, 14],
  [-5, 4.3, 5, 0.4, 14],
]

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

/** 카메라: 벽·유리벽 안쪽 0.4m, 막혀서 뒤로 못 간 만큼 위로, 높이는 2F 천장 아래 */
export function constrainLobby2FCamera(cam: { x: number; y: number; z: number }, px: number, pz: number) {
  const h0 = Math.hypot(cam.x - px, cam.z - pz)
  cam.z = clamp(cam.z, -END_Z + 0.4, END_Z - 0.4)
  cam.x = clamp(cam.x, facadeX(cam.z) + 0.4, EAST_X - 0.4)
  const h1 = Math.hypot(cam.x - px, cam.z - pz)
  if (h1 < h0) cam.y += (h0 - h1) * 0.6
  // 계단 구멍 위에서는 아래로도 (계단을 내려가는 모습을 따라간다), 그 밖은 2F 바닥 위
  cam.y = clamp(cam.y, overStairHole(cam.x, cam.z) ? 0.8 - BALCONY_TOP : 0.8, H - 0.35)
}
