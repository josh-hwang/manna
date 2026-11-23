/**
 * 교회 바깥 — 사용자가 보낸 영상 (지상주차장 → 넓은 돌계단 → 둥근 광장 → 사랑홀 로비 유리문).
 * 좌표는 1F 사랑홀 로비(rooms/lobby)와 같은 x·z: 광장은 로비 유리문 줄을 둘레로 하는 원 (중심 FACADE.cx, 반지름 FACADE.r),
 * 로비 유리문은 광장 동쪽 호. 광장 남쪽 끝에서 넓은 돌계단이 남쪽 지상주차장으로 내려간다.
 * 주차장 동쪽은 큰 벽화(예수님과 양)가 있는 사랑홀 건물 벽, 계단 위 왼쪽(서)은 파란 세로창 돌 건물과 노란 현수막,
 * 광장 서쪽은 둥근 파란 유리 TORCH TRINITY 건물.
 * 높이: 광장 y = PLAZA_Y, 주차장 y = 0, 계단은 그 사이 (floorY). 순수 데이터라 three 없이 테스트한다.
 */
import type { Box } from '../../../config/church'
import { FACADE, facadeX } from '../lobby/layout'

export const PLAZA_Y = 4
/** 광장 (로비 유리문 줄과 같은 원) */
export const PLAZA = { cx: FACADE.cx, cz: 0, r: FACADE.r }
/** 광장에서 걸을 수 있는 반지름 (둘레 건물·유리문 앞 여유) */
export const PLAZA_WALK_R = PLAZA.r - 1.2
/** 넓은 돌계단 (광장 남쪽 → 주차장): x 범위, z 위끝(광장 쪽)·아래끝(주차장 쪽), 단 수 */
export const STAIRS = { x0: FACADE.cx - 12, x1: FACADE.cx + 12, z0: 31, z1: 41, steps: 26 }
/** 지상주차장 (계단 아래) */
export const PARKING = { x0: -78, x1: -4, z0: STAIRS.z1, z1: 90 }
/** 주차장 동쪽 사랑홀 건물 (벽화 벽 = 서쪽 면 x0) */
export const MURAL_BUILDING = { x0: -2.5, x1: 40, z0: 18, z1: 96, h: 24 }
export const MURAL = { z0: 38, z1: 70, y0: 3, y1: 21 }
/** 계단 위 왼쪽 돌 건물 (파란 세로창 + 노란 현수막) */
export const STONE_BUILDING = { x0: -80, x1: FACADE.cx - 17, z0: 28, z1: STAIRS.z1, h: 17 }
/** 계단 왼쪽 파란 유리 지붕 (지하로 내려가는 길, 보이기만) */
export const GLASS_TUNNEL = { x: FACADE.cx - 15.5, z0: STAIRS.z0, z1: STAIRS.z1, r: 1.5 }

/** 주차된 차 줄: x 시작·끝, z, 앞을 보는 방향 (차 한 대 2.0×4.6) */
export const CAR_ROWS: { x0: number; x1: number; z: number }[] = [
  { x0: -74, x1: -30, z: 50 },
  { x0: -74, x1: -30, z: 56 },
  { x0: -74, x1: -30, z: 72 },
  { x0: -74, x1: -30, z: 78 },
]
export const CAR = { w: 2.0, l: 4.6, h: 1.5, gap: 2.6 }
/** 노란 승합차 (벽화 앞) */
export const BUS = { x: -9, z: 60, w: 2.3, l: 7 }
/** 라바콘 줄 [x, z] 시작 → 끝, 개수 */
export const CONE_LINES: [[number, number], [number, number], number][] = [
  [[-26, 44], [-6, 44], 9],
  [[-26, 44], [-26, 64], 8],
]

/** 사랑홀 로비 가운데 유리문 (← → 로비, pair 'plaza-lobby') */
export const LOBBY_DOOR: [number, number] = [facadeX(0) - 1, 0]
export const LOBBY_LANDING: [number, number] = [facadeX(0) - 3.4, 0]
/** 주차장 남쪽 끝 유리 출입문 (→ 두란노 서점 앞 지붕길, pair 'parking-bookstore') */
export const BOOKSTORE_ENTRY = { x0: -16, x1: -4, z0: PARKING.z1, z1: PARKING.z1 + 5, h: 4.5 }
export const BOOKSTORE_DOOR: [number, number] = [-10, PARKING.z1 - 1.4]
export const BOOKSTORE_LANDING: [number, number] = [-10, PARKING.z1 - 4]
/** 처음 들어오면: 지상주차장 계단 아래, 계단(북쪽)을 본다 */
export const SPAWN: [number, number] = [FACADE.cx, 47]

const inPlaza = (x: number, z: number) => Math.hypot(x - PLAZA.cx, z - PLAZA.cz) <= PLAZA_WALK_R
const inStairs = (x: number, z: number) => x >= STAIRS.x0 + 0.5 && x <= STAIRS.x1 - 0.5 && z >= 26 && z <= STAIRS.z1 + 0.3
const inParking = (x: number, z: number) => x >= PARKING.x0 + 1 && x <= PARKING.x1 - 1 && z >= PARKING.z0 && z <= PARKING.z1 - 1

/** 걸을 수 있는 곳: 광장 · 계단 · 주차장 */
export function outsideWalkable(x: number, z: number): boolean {
  return inPlaza(x, z) || inStairs(x, z) || inParking(x, z)
}

/** 서 있는 곳의 바닥 높이: 광장 PLAZA_Y, 계단은 위끝 z0 → 아래끝 z1 로 내려간다, 주차장 0 */
export function outsideFloorY(x: number, z: number): number {
  if (z <= STAIRS.z0) return PLAZA_Y
  if (z >= STAIRS.z1) return 0
  if (x >= STAIRS.x0 && x <= STAIRS.x1) {
    const t = (z - STAIRS.z0) / (STAIRS.z1 - STAIRS.z0)
    const step = Math.min(STAIRS.steps - 1, Math.floor(t * STAIRS.steps))
    return PLAZA_Y * (1 - step / STAIRS.steps)
  }
  return inPlaza(x, z) ? PLAZA_Y : 0
}

/** 바깥 영역 이름 (HUD) */
export function outsideArea(x: number, z: number): string {
  if (z >= STAIRS.z1) return '지상주차장'
  if (z > STAIRS.z0 && x >= STAIRS.x0 && x <= STAIRS.x1) return '광장 계단'
  return '사랑홀 앞 광장'
}

const box = (x0: number, x1: number, z0: number, z1: number): Box => ({ x0, x1, z0, z1 })
export const OUTSIDE_OBSTACLES: Box[] = [
  ...CAR_ROWS.map((r) => box(r.x0 - CAR.w / 2, r.x1 + CAR.w / 2, r.z - CAR.l / 2, r.z + CAR.l / 2)),
  box(BUS.x - BUS.w / 2, BUS.x + BUS.w / 2, BUS.z - BUS.l / 2, BUS.z + BUS.l / 2),
]

/** 바깥 전체 바닥 사각형 (걷기는 outsideWalkable 이 자른다) */
export const FLOOR = { x: -37, z: 28, w: 90, d: 126 }

/** 카메라 높이 한계: 내 발 높이 위로 이만큼 */
export const CAM_MAX_ABOVE = 9
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
/**
 * 카메라: 건물 안으로 들어가지 않게 — 광장 쪽이면 광장 원 안(유리문·건물 앞 0.4m), 주차장 쪽이면 벽화 건물·서쪽 끝 안.
 * 높이는 그 자리 바닥 + 0.8 ~ 발 높이 + CAM_MAX_ABOVE.
 */
export function constrainOutsideCamera(cam: { x: number; y: number; z: number }, px: number, pz: number) {
  if (cam.z < STAIRS.z0) {
    const dx = cam.x - PLAZA.cx, dz = cam.z - PLAZA.cz
    const r = Math.hypot(dx, dz), max = PLAZA.r - 0.4
    if (r > max) {
      cam.x = PLAZA.cx + (dx / r) * max
      cam.z = PLAZA.cz + (dz / r) * max
    }
  } else {
    cam.x = clamp(cam.x, PARKING.x0 + 0.4, MURAL_BUILDING.x0 - 0.4)
    cam.z = clamp(cam.z, STAIRS.z0, PARKING.z1 + 6)
  }
  const fy = outsideFloorY(px, pz)
  cam.y = clamp(cam.y, outsideFloorY(cam.x, cam.z) + 0.8, fy + CAM_MAX_ABOVE)
}
