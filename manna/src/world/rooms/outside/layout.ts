/**
 * 교회 바깥 — 사용자가 보낸 영상 (지상주차장 → 넓은 돌계단 → 둥근 광장 → 사랑홀 로비 유리문).
 * 좌표는 1F 사랑홀 로비(rooms/lobby)와 같은 x·z: 광장은 로비 유리문 줄을 둘레로 하는 원 (중심 FACADE.cx, 반지름 FACADE.r),
 * 로비 유리문은 광장 동쪽 호. 광장 남쪽 끝에서 넓은 돌계단이 남쪽 지상주차장으로 내려간다.
 * 주차장 동쪽은 큰 벽화(예수님과 양)가 있는 사랑홀 건물 벽, 계단 위 왼쪽(서)은 파란 세로창 돌 건물과 노란 현수막,
 * 광장 서쪽은 둥근 파란 유리 TORCH TRINITY 건물.
 * 높이: 광장 y = PLAZA_Y, 주차장 y = 0, 계단은 그 사이 (floorY). 순수 데이터라 three 없이 테스트한다.
 */
import type { Box } from '../../../config/church'
import { PLAZA_FACADE as FACADE, plazaFacadeX as facadeX } from '../lobby/layout'

export const PLAZA_Y = 4
/** 광장 (로비 유리문 줄과 같은 원) */
export const PLAZA = { cx: FACADE.cx, cz: 0, r: FACADE.r }
/** 광장에서 걸을 수 있는 반지름 (둘레 건물·유리문 앞 여유) */
export const PLAZA_WALK_R = PLAZA.r - 1.2
/**
 * 넓은 두 단 돌계단 (사진 IMG_7058·7059·6512): 광장 남쪽 → 주차장. 왼쪽(서)은 돌 건물, 오른쪽(동)은 벽화 건물 모서리에 바로 붙는다.
 * 위 계단 z0..zl0, 넓은 쉼 단 zl0..zl1 (높이 LANDING_Y), 아래 계단 zl1..z1. 가운데 돌 칸막이 (둥근 문장)가 좌우로 나눈다.
 */
export const STAIRS = { x0: FACADE.cx - 16, x1: FACADE.cx + 16, z0: 31, zl0: 36.5, zl1: 38.6, z1: 41, upper: 16, lower: 5 }
export const LANDING_Y = 1.0
/**
 * 정면(주차장·길 쪽, 남)에서 보면 건물 셋이 한 줄 (사용자 약도 정리): ① 원형홀동(계단 왼쪽 돌 건물) · ② 본당(벽화, 기쁨홀/2F 사랑홀) · ③ 별관(서점·러빙핸드·경찬홀).
 * 지상주차장은 세 건물 앞에 넓게, 그 남쪽 끝에 큰 길·횡단보도·울타리.
 */
export const PARKING = { x0: -100, x1: 60, z0: STAIRS.z1, z1: 100 }
/** ② 본당 (계단 오른쪽에 붙음): 벽화는 남쪽 면(주차장 정면) */
export const MURAL_BUILDING = { x0: STAIRS.x1, x1: 16, z0: 28, z1: 58, h: 24 }
/** 벽화 (실제 사진 IMG_7061 에서 잘라 낸 그림, 가로:세로 0.83) */
export const MURAL = { x0: -11.3, x1: 3.3, y0: 2.5, y1: 20.1 }
export const MURAL_IMAGE = '/textures/mural-good-shepherd.jpg'
/** 계단 왼쪽 큰 돌 건물 (TORCH TRINITY 돌 동: 큰 파란 세로 유리창 · 세로 현수막 · 자주색 띠) — 계단 왼쪽 끝에 붙는다 */
export const STONE_BUILDING = { x0: -100, x1: STAIRS.x0, z0: 26, z1: STAIRS.z1, h: 20 }
/**
 * 큰 돌계단 한가운데를 가르며 주차장 높이로 들어가는 파란 유리 지붕길 (사용자 영상 IMG_7579, 사용자 요청: 계단 가운데로):
 * 주차장 → 북쪽으로 → 광장 아래 TORCH TRINITY 문장 유리문 → 자판기 · 화강암 복도 → B1 원형커피숍.
 * 양옆 계단과는 돌 난간벽(두께 SUNKEN_WALL_T)으로 나뉘고, 유리 지붕은 계단 따라 비스듬히 내려온다. 계단은 그 좌우 두 갈래.
 */
export const SUNKEN = { x0: FACADE.cx - 1.6, x1: FACADE.cx + 1.6, z0: STAIRS.z0, z1: STAIRS.z1 }
export const SUNKEN_WALL_T = 0.45
/** 유리 지붕길 + 양옆 난간벽이 차지하는 x 범위 (계단 디딤판이 없는 곳) */
export const SUNKEN_BAND = { x0: SUNKEN.x0 - SUNKEN_WALL_T, x1: SUNKEN.x1 + SUNKEN_WALL_T }

/** 주차된 차 줄: x 시작·끝, z (차 한 대 2.0×4.6) */
/** 주차된 차 줄 — 사용자 요청으로 차는 모두 없앴다 (빈 주차장) */
export const CAR_ROWS: { x0: number; x1: number; z: number }[] = []
export const CAR = { w: 2.0, l: 4.6, h: 1.5, gap: 2.6 }
/** 노란 승합차 (벽화 앞) */
export const BUS = { x: STAIRS.x1 - 3.2, z: 50, w: 2.3, l: 7, show: false }
/** 라바콘 줄 [x, z] 시작 → 끝, 개수 */
export const CONE_LINES: [[number, number], [number, number], number][] = [
  [[STAIRS.x0 + 2, 44.5], [STAIRS.x1 - 2, 44.5], 10],
  [[-48, 47], [-48, 66], 7],
]
/** 하얀 천막 (돌 건물 앞) · 빨간 줄 차단선 */
/** 사랑홀 앞 광장 한가운데 큰 크리스마스트리 (사진, 사용자: 더 크게·광장 중앙): 밑동 반지름 r, 높이 h */
export const PLAZA_TREE = { x: PLAZA.cx, z: PLAZA.cz, r: 3.8, h: 16 }
/** 트리 반짝임: 트리 가운데에서 SPARKLE_FAR 안으로 들어오면 시작해 SPARKLE_NEAR 에서 가장 세다 (0..1) */
export const SPARKLE_NEAR = 8
export const SPARKLE_FAR = 18
export function sparkleLevel(x: number, z: number): number {
  const d = Math.hypot(x - PLAZA_TREE.x, z - PLAZA_TREE.z)
  return Math.max(0, Math.min(1, (SPARKLE_FAR - d) / (SPARKLE_FAR - SPARKLE_NEAR)))
}
export const TENT = { x: STAIRS.x0 - 12, z: 46.5, w: 4, d: 4 }
export const ROPE_LINE: [[number, number], [number, number]] = [[-96, 43.5], [STAIRS.x0 - 6, 43.5]]

/** 사랑홀 로비 가운데 유리문 (← → 로비, pair 'plaza-lobby') */
export const LOBBY_DOOR: [number, number] = [facadeX(0) - 1, 0]
export const LOBBY_LANDING: [number, number] = [facadeX(0) - 3.4, 0]
/**
 * 벽화 건물 오른쪽(남) 2층 돌 건물 (사용자 사진 IMG_7056): 두란노홀 복도로 들어가는 곳.
 * 서쪽 면(주차장 쪽) x0 에 가운데 큰 파란 유리 커튼월, 아래 유리 출입문 줄, 출입문 위 노란빛 차양·파란 간판, 갈색 띠,
 * 위층 작은 창, 오른쪽 큰 현수막, 둥근 안내판, 파란 분리수거함·노란 차단벽·둥근 관목. 앞에 차가 세워져 있다.
 * 출입문 (→ 두란노 서점 앞 지붕길, pair 'parking-bookstore')
 */
/**
 * ③ 별관은 '앞면이 -x' 인 로컬 좌표로 짓고(DURANNO_HALL·CURTAIN·ENTRY·BINS… 는 로컬 값), 돌려서 본당 오른쪽에 앞면이 남(주차장)을 보게 놓는다.
 * 세계 = (로컬 z + ANNEX_T.x, -로컬 x + ANNEX_T.z) — 앞면 로컬 x0 = -20 → 세계 z 57, 로컬 z 72..100 → 세계 x 18..46.
 */
export const DURANNO_HALL = { x0: -20, x1: 4, z0: 72, z1: 100, h: 10 }
export const ANNEX_T = { x: -54, z: 37 }
export const annexToWorld = ([lx, lz]: [number, number]): [number, number] => [lz + ANNEX_T.x, -lx + ANNEX_T.z]
export const ANNEX_FRONT_Z = -DURANNO_HALL.x0 + ANNEX_T.z
/** 유리 커튼월 (z 범위) · 출입문 (z 가운데, 폭) · 차양 */
export const CURTAIN = { z0: 80, z1: 91, y0: 1.6, y1: 8.6 }
export const ENTRY = { z: 83.5, w: 2.4 }
export const BOOKSTORE_DOOR: [number, number] = annexToWorld([DURANNO_HALL.x0 - 0.8, ENTRY.z])
export const BOOKSTORE_LANDING: [number, number] = annexToWorld([DURANNO_HALL.x0 - 3.4, ENTRY.z])
/** 주차 관리 부스(노란 지붕) · 차단기 · P 표지판 · 남쪽 큰 길과 횡단보도 · 울타리 */
export const BOOTH = { x: -2, z: 92, w: 2.4, d: 2.0, h: 2.6 }
export const P_SIGN: [number, number] = [-27, 97]
export const ROAD = { z0: PARKING.z1, z1: PARKING.z1 + 9 }
/** 건물 앞에 세운 차 (길이가 x 방향, 건물을 본다) */
export const FRONT_CARS: [number, number][] = []
/** 분리수거함 · 노란 차단벽 · 관목 (건물 앞 오른쪽) */
export const BINS: [number, number][] = [93.2, 94.3].map((z): [number, number] => [DURANNO_HALL.x0 - 0.7, z])
export const BARRIERS: [number, number][] = [96, 97.6].map((z): [number, number] => [DURANNO_HALL.x0 - 1, z])
export const BUSHES: [number, number][] = [[DURANNO_HALL.x0 - 1.4, 98.8], [DURANNO_HALL.x0 - 2.6, 99.6]]
/**
 * B1 원형커피숍 앞 통로로 바로 가는 문 두 곳 (사용자 영상 IMG_7579 · IMG_7580):
 *  - 지상주차장 → 계단 가운데 파란 유리 지붕길 끝, 광장 아래 TORCH TRINITY 문장 유리문 (pair 'pass-parking')
 *  - 광장 서북쪽 TORCH TRINITY 둥근 유리 바로 옆 유리문 + '정숙' 안내판 — 통로 유리 지붕 큰 계단 꼭대기 (pair 'pass-plaza')
 */
export const PARKING_PASS_DOOR: [number, number] = [(SUNKEN.x0 + SUNKEN.x1) / 2, SUNKEN.z0 + 0.6]
export const PARKING_PASS_LANDING: [number, number] = [(SUNKEN.x0 + SUNKEN.x1) / 2, SUNKEN.z0 + 3]
/** 광장 둘레 방위(도, x = cx + r·cos, z = cz + r·sin): TORCH TRINITY 유리(238..302) 바로 남쪽 돌벽 */
export const PLAZA_PASS_ANGLE = 232
const onPlaza = (a: number, r: number): [number, number] => [PLAZA.cx + r * Math.cos((a * Math.PI) / 180), PLAZA.cz + r * Math.sin((a * Math.PI) / 180)]
export const PLAZA_PASS_DOOR: [number, number] = onPlaza(PLAZA_PASS_ANGLE, PLAZA.r - 1.5)
export const PLAZA_PASS_LANDING: [number, number] = onPlaza(PLAZA_PASS_ANGLE, PLAZA.r - 4)
/** 통로에서 광장으로 나오면 트리 쪽을 본다 */
export const PLAZA_PASS_FACING = Math.atan2(PLAZA_TREE.x - PLAZA_PASS_LANDING[0], PLAZA_TREE.z - PLAZA_PASS_LANDING[1])

/** 처음 들어오면: 지상주차장 계단 아래, 계단(북쪽)을 본다 */
export const SPAWN: [number, number] = [FACADE.cx + 6, 47]

const inPlaza = (x: number, z: number) => Math.hypot(x - PLAZA.cx, z - PLAZA.cz) <= PLAZA_WALK_R
/**
 * 사랑홀 건물(북동 돌 건물)과 TORCH TRINITY 파란 유리 건물 사이 지붕 통로 (사용자 영상): 광장 둘레 각 a0..a1 사이가 열리고
 * 바깥으로 len 만큼 뻗는다. 흰 기둥 · 어두운 천장 매입등 · 오른쪽 어두운 유리. 끝에서 선교동 두란노홀로 이어진다.
 */
export const PASSAGE = { a0: 310, a1: 322, a: 316, len: 14, h: 4.5 }
const pAng = (x: number, z: number) => ((Math.atan2(z - PLAZA.cz, x - PLAZA.cx) * 180) / Math.PI + 360) % 360
export const inPassage = (x: number, z: number) => {
  const r = Math.hypot(x - PLAZA.cx, z - PLAZA.cz), a = pAng(x, z)
  return r >= PLAZA_WALK_R - 0.5 && r <= PLAZA.r + PASSAGE.len && a >= PASSAGE.a0 + 1.6 && a <= PASSAGE.a1 - 1.6
}
export const passagePoint = (r: number, a = PASSAGE.a): [number, number] => [PLAZA.cx + r * Math.cos((a * Math.PI) / 180), PLAZA.cz + r * Math.sin((a * Math.PI) / 180)]
const inStairs = (x: number, z: number) =>
  x >= STAIRS.x0 + 0.5 && x <= STAIRS.x1 - 0.5 && z >= 24 && z <= STAIRS.z1 + 0.3 &&
  // 가운데 유리 지붕길·난간벽 위로는 걷지 않는다 (광장 끝에서 떨어지지 않게 계단 위끝 조금 앞부터)
  !(x > SUNKEN_BAND.x0 - 0.3 && x < SUNKEN_BAND.x1 + 0.3 && z > STAIRS.z0 - 0.2)
/** 계단 가운데 파란 유리 지붕길 (주차장 높이) */
const inSunken = (x: number, z: number) => x >= SUNKEN.x0 + 0.4 && x <= SUNKEN.x1 - 0.4 && z >= SUNKEN.z0 + 0.3 && z <= SUNKEN.z1 + 0.3
const inParking = (x: number, z: number) => {
  if (x < PARKING.x0 + 1 || x > PARKING.x1 - 1 || z > PARKING.z1 - 1) return false
  if (x <= MURAL_BUILDING.x0 - 1) return z >= PARKING.z0 // ① 원형홀동·계단 앞
  if (x <= MURAL_BUILDING.x1 + 1) return z >= MURAL_BUILDING.z1 + 1 // ② 본당 앞
  return z >= ANNEX_FRONT_Z + 1 // ③ 별관 앞
}

/** 걸을 수 있는 곳: 광장 · 계단 · 계단 가운데 유리 지붕길 · 주차장 */
export function outsideWalkable(x: number, z: number): boolean {
  return inPlaza(x, z) || inStairs(x, z) || inSunken(x, z) || inParking(x, z) || inPassage(x, z)
}

/** 서 있는 곳의 바닥 높이: 광장 PLAZA_Y, 계단은 위끝 z0 → 아래끝 z1 로 내려간다, 주차장 0 */
export function outsideFloorY(x: number, z: number): number {
  if (z <= STAIRS.z0) return PLAZA_Y
  if (z >= STAIRS.z1) return 0
  if (x > SUNKEN_BAND.x0 && x < SUNKEN_BAND.x1) return 0 // 계단 가운데 유리 지붕길은 주차장 높이 (난간벽 위는 걷지 않는다)
  if (x >= STAIRS.x0 && x <= STAIRS.x1) {
    if (z < STAIRS.zl0) {
      const step = Math.min(STAIRS.upper - 1, Math.floor(((z - STAIRS.z0) / (STAIRS.zl0 - STAIRS.z0)) * STAIRS.upper))
      return PLAZA_Y - ((PLAZA_Y - LANDING_Y) * step) / STAIRS.upper
    }
    if (z < STAIRS.zl1) return LANDING_Y
    const step = Math.min(STAIRS.lower - 1, Math.floor(((z - STAIRS.zl1) / (STAIRS.z1 - STAIRS.zl1)) * STAIRS.lower))
    return LANDING_Y - (LANDING_Y * step) / STAIRS.lower
  }
  return inPlaza(x, z) ? PLAZA_Y : 0
}

/** 바깥 영역 이름 (HUD) */
export function outsideArea(x: number, z: number): string {
  if (z >= STAIRS.z1) return '지상주차장'
  if (z > STAIRS.z0 && x > SUNKEN_BAND.x0 && x < SUNKEN_BAND.x1) return '원형커피숍 가는 길'
  if (z > STAIRS.z0 && x >= STAIRS.x0 && x <= STAIRS.x1) return '광장 계단'
  if (inPassage(x, z)) return '두란노홀 가는 통로'
  return '사랑홀 앞 광장'
}

const box = (x0: number, x1: number, z0: number, z1: number): Box => ({ x0, x1, z0, z1 })
/**
 * ② 본당(벽화 건물, 동쪽 끝 x MURAL_BUILDING.x1) 과 ③ 별관(서점, 서쪽 끝 x ANNEX_FRONT…) 사이 틈을 메우는 벽 (사용자 요청: 두 건물이 틈 없이 이어져 보이게).
 * 별관 깊이(z)만큼, 별관 높이로. 걸을 수 없다.
 */
export const BUILDING_JOIN = (() => {
  const [ax0, az0] = annexToWorld([DURANNO_HALL.x1, DURANNO_HALL.z0])
  const [, az1] = annexToWorld([DURANNO_HALL.x0, DURANNO_HALL.z0])
  return { x0: MURAL_BUILDING.x1 - 0.05, x1: ax0 + 0.05, z0: Math.min(az0, az1), z1: Math.max(az0, az1), h: DURANNO_HALL.h }
})()
export const OUTSIDE_OBSTACLES: Box[] = [
  box(BUILDING_JOIN.x0, BUILDING_JOIN.x1, BUILDING_JOIN.z0, BUILDING_JOIN.z1),
  box(PLAZA_TREE.x - PLAZA_TREE.r, PLAZA_TREE.x + PLAZA_TREE.r, PLAZA_TREE.z - PLAZA_TREE.r, PLAZA_TREE.z + PLAZA_TREE.r),
  ...CAR_ROWS.map((r) => box(r.x0 - CAR.w / 2, r.x1 + CAR.w / 2, r.z - CAR.l / 2, r.z + CAR.l / 2)),
  ...(BUS.show ? [box(BUS.x - BUS.w / 2, BUS.x + BUS.w / 2, BUS.z - BUS.l / 2, BUS.z + BUS.l / 2)] : []),
  ...FRONT_CARS.map(([x, z]) => box(x - CAR.l / 2, x + CAR.l / 2, z - CAR.w / 2, z + CAR.w / 2)),
  box(TENT.x - TENT.w / 2, TENT.x + TENT.w / 2, TENT.z - TENT.d / 2, TENT.z + TENT.d / 2),
  box(BOOTH.x - BOOTH.w / 2, BOOTH.x + BOOTH.w / 2, BOOTH.z - BOOTH.d / 2, BOOTH.z + BOOTH.d / 2),
]

/** 바깥 전체 바닥 사각형 (걷기는 outsideWalkable 이 자른다) */
export const FLOOR = { x: -20, z: 34, w: 164, d: 140 }

/** 카메라 높이 한계: 내 발 높이 위로 이만큼 */
export const CAM_MAX_ABOVE = 9
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
/**
 * 카메라: 건물 안으로 들어가지 않게 — 광장 쪽이면 광장 원 안(유리문·건물 앞 0.4m), 주차장 쪽이면 벽화 건물·서쪽 끝 안.
 * 높이는 그 자리 바닥 + 0.8 ~ 발 높이 + CAM_MAX_ABOVE.
 */
export function constrainOutsideCamera(cam: { x: number; y: number; z: number }, px: number, pz: number) {
  const pr = Math.hypot(px - PLAZA.cx, pz - PLAZA.cz), pa = pAng(px, pz)
  if (pr > PLAZA.r - 4 && pa > PASSAGE.a0 && pa < PASSAGE.a1) {
    // 사랑홀 · TRINITY 사이 통로: 광장 원 밖이면 통로 폭 안, 천장 아래
    const r = Math.hypot(cam.x - PLAZA.cx, cam.z - PLAZA.cz)
    if (r > PLAZA.r - 0.4) {
      const p = passagePoint(Math.min(r, PLAZA.r + PASSAGE.len + 1), clamp(pAng(cam.x, cam.z), PASSAGE.a0 + 1.2, PASSAGE.a1 - 1.2))
      cam.x = p[0]
      cam.z = p[1]
    }
    cam.y = Math.min(cam.y, PLAZA_Y + PASSAGE.h - 0.5)
  } else if (cam.z < STAIRS.z0) {
    const dx = cam.x - PLAZA.cx, dz = cam.z - PLAZA.cz
    const r = Math.hypot(dx, dz), max = PLAZA.r - 0.4
    if (r > max) {
      cam.x = PLAZA.cx + (dx / r) * max
      cam.z = PLAZA.cz + (dz / r) * max
    }
  } else {
    cam.x = clamp(cam.x, PARKING.x0 + 0.4, PARKING.x1 - 0.4)
    cam.z = clamp(cam.z, STAIRS.z0, PARKING.z1 + 3)
    // 건물 안으로 들어가지 않게: ① 돌 건물 · ② 본당 · ③ 별관 앞면 앞까지
    if (cam.x < STAIRS.x0 + 0.4 && cam.z < STONE_BUILDING.z1 + 0.4) cam.z = STONE_BUILDING.z1 + 0.4
    if (cam.x > MURAL_BUILDING.x0 - 0.4 && cam.x <= MURAL_BUILDING.x1 + 1 && cam.z < MURAL_BUILDING.z1 + 0.4) cam.z = MURAL_BUILDING.z1 + 0.4
    if (cam.x > MURAL_BUILDING.x1 + 1 && cam.z < ANNEX_FRONT_Z + 0.4) cam.z = ANNEX_FRONT_Z + 0.4
  }
  const fy = outsideFloorY(px, pz)
  cam.y = clamp(cam.y, outsideFloorY(cam.x, cam.z) + 0.8, fy + CAM_MAX_ABOVE)
}

/** 사랑홀 · TRINITY 사이 통로 끝 → 선교동 두란노홀 (pair 'plaza-seongyo') */
export const SEONGYO_DOOR: [number, number] = passagePoint(PLAZA.r + PASSAGE.len - 0.6)
export const SEONGYO_LANDING: [number, number] = passagePoint(PLAZA.r + PASSAGE.len - 4)
