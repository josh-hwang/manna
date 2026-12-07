/**
 * 사랑홀 배치 데이터 — docs/reference/sarang_hall.html 좌표계 그대로
 * (x 좌(-)↔우(+), z 강단(-)↔뒤(+), 바닥 y=0).
 * 순수 데이터라 three 없이 테스트한다.
 */
import type { Box } from '../../../config/church'

/** 뒤 발코니 하부 천장 높이 */
export const BAL = 5.4
/** 뒤 발코니 앞선(아치) z */
export const zf = (x: number) => 40 - Math.sqrt(Math.max(0, 784 - x * x))
/** 레퍼런스 underBalcony(): 측면 발코니(|x|>19.2) 또는 뒤 발코니 아래 */
/** 옆 발코니가 시작하는 z (그 앞은 옆 발코니 자리를 따라 1층으로 내려가는 흰 계단, 사용자 요청) */
export const SIDE_BALCONY_Z0 = 12.5
export const underBalcony = (x: number, z: number) => (Math.abs(x) > 19.2 && z >= SIDE_BALCONY_Z0) || z > zf(x) - 0.2

/** 뒷벽 안쪽 z (금색 문이 달린 벽) */
export const BACK_WALL_Z = 31.9
/**
 * 맨 뒤 장의자 줄은 이 z 앞에서 끝난다 — 뒷벽 문 앞에 두 사람이 나란히 지나갈 가로 통로를 남긴다 (사용자 요청)
 */
export const LAST_PEW_Z = 27
/** 장의자 줄 z (가로 통로 12.6~14.4 제외, 뒤 통로 앞까지) */
export const PEW_ROWS: number[] = []
for (let z = 2.6; z < LAST_PEW_Z; z += 1.05) if (!(z > 12.6 && z < 14.4)) PEW_ROWS.push(z)
/** 장의자 뒷면 (등받이 z+0.3) */
export const PEW_BACK_Z = PEW_ROWS[PEW_ROWS.length - 1] + 0.4
/** 측면 통로 놋쇠 난간·나무 칸막이 끝 z (마지막 의자 줄 뒷면) */
export const SIDE_RAIL_Z1 = PEW_BACK_Z
/** 뒷벽 금색 문 x 4곳 — 모두 1F 로비로 나간다. 문 지점은 벽 앞 (걷는 바닥 끝) */
export const BACK_DOOR_X = [-17, -7, 7, 17]
export const BACK_DOORS: [number, number][] = [...BACK_DOOR_X.map((x): [number, number] => [x, 30.4]), [0, 30.4]]
/** 장의자 섹션 [x0, x1]: 가운데 둘 + 양옆 둘 */
export const PEW_SECTIONS: [number, number][] = [[-8, -1], [1, 8], [-18.6, -10], [10, 18.6]]
/** 장의자 한 줄 [x0, x1, z] (강단 옆 흰 계단을 옆 발코니 자리로 옮겨 앞쪽 양옆 줄도 끝까지) */
export const PEWS: [number, number, number][] = PEW_ROWS.flatMap((z) => PEW_SECTIONS.map(([a, b]): [number, number, number] => [a, b, z]))
/** 실제 접속자가 앉도록 비워 두는 가운데 앞쪽 2줄 */
export const isReservedPew = (x0: number, z: number) => Math.abs(x0) < 9 && z < PEW_ROWS[2] - 0.01

/** 기둥 (반지름 .62) */
export const PILLARS: [number, number][] = [
  [-14, 18], [-6, 17], [6, 17], [14, 18], [-14, 27], [-6, 27], [6, 27], [14, 27],
  // (옆 발코니 밑 z 4 기둥 둘은 흰 계단 자리라 없앴고, 옆 통로 z 16 기둥 둘도 사용자 요청으로 없앴다)
]
export const PILLAR_R = 0.62

/**
 * 옆벽 안쪽 |x|. 흰 계단이 있는 앞쪽(z < SIDE_BALCONY_Z0)만 SIDE_WALL_X 까지 밀어 강단 옆 통로와 4.85m 계단이 함께 들어간다
 * (사용자 요청). 뒤쪽(2층 발코니)은 예전 그대로 BALCONY_WALL_X.
 */
export const BALCONY_WALL_X = 23.9
export const SIDE_WALL_X = 26.75
/** 흰 계단 안쪽(통로 쪽) 난간 |x| */
const STAIR_IN_X = 21.9
/**
 * 흰 계단 (사용자 요청): 옆(|x| 21.9 ~ SIDE_WALL_X)을 따라 2층 발코니 앞 계단참(z z1)에서 1층 강단 옆 바닥(z z0)까지 쭉 내려온다.
 * 가운데 |x| x, 폭 w — 강단 옆 통로를 넓게 두고 폭 4.85m (사용자 요청), n 단(한 단 높이 top/n). 걷는 띠 가운데 |x| walkX.
 * 1층은 upZ 문을 밟으면 2층 방의 같은 계단 위(land2fZ)로, 2층은 downZ 문을 밟으면 1층 같은 계단 위(land1fZ)로 이어진다.
 */
/** 옆 통로 끝 = 흰 계단실 끝 벽 (회중석 쪽 면) — 작은 화면을 붙이는 벽 */
export const SIDE_STAIR_WALL_Z = 12.65
export const SIDE_STAIR = { x: (STAIR_IN_X + SIDE_WALL_X) / 2, w: SIDE_WALL_X - STAIR_IN_X, walkX: 24.3, z0: -4.5, z1: 11, n: 20, top: 6, upZ: 9.8, land2fZ: 9.2, downZ: 7.0, land1fZ: 7.8 }
/** 흰 사선 계단 디딤판 위 (가운데 띠) */
export const onSideStair = (x: number, z: number) =>
  Math.abs(Math.abs(x) - SIDE_STAIR.x) <= SIDE_STAIR.w / 2 - 0.3 && z >= SIDE_STAIR.z0 && z <= SIDE_STAIR.z1
/** 흰 사선 계단 디딤판 윗면 높이 (1층 바닥 기준) */
export function sideStairY(z: number): number {
  if (z < SIDE_STAIR.z0) return 0
  const run = (SIDE_STAIR.z1 - SIDE_STAIR.z0) / SIDE_STAIR.n
  return (Math.min(SIDE_STAIR.n, Math.floor((z - SIDE_STAIR.z0) / run) + 1) * SIDE_STAIR.top) / SIDE_STAIR.n
}
/** 강단 앞 가장자리 z (사용자 요청: 강단을 회중석 쪽으로 1.2m 넓혀 성가대와 목사님 사이를 띄웠다, 예전 -1.5) */
export const STAGE_FRONT = -0.3
/** 강단 위 (사용자 요청: 양쪽 끝 계단으로 올라가 강단 위를 걸어 다닌다) — 강단 판 |x| 18, z 뒤 벽 ~ 앞 가장자리 */
export const STAGE_TOP = { x: 18, z0: -13.1, z1: STAGE_FRONT }
export const onStage = (x: number, z: number) => Math.abs(x) <= STAGE_TOP.x && z >= STAGE_TOP.z0 && z <= STAGE_TOP.z1
/** 강단 양쪽 끝 계단 위 디딤판 높이 (강단 바로 앞 단이 가장 높다) — 계단 위가 아니면 null */
export function stageStairY(x: number, z: number): number | null {
  const s = STAGE_STAIR
  if (Math.abs(x) < s.x0 || Math.abs(x) > s.x1 || z < s.z0 || z > s.z0 + s.n * s.run) return null
  const i = Math.min(s.n - 1, Math.floor((z - s.z0) / s.run))
  return (STAGE_H / (s.n + 1)) * (s.n - i)
}
/** 1층 바닥 높이: 흰 사선 계단 위면 그 단 높이, 강단 위면 강단 높이, 강단 계단 위면 그 단 높이 */
export const sarangFloorY = (x: number, z: number) =>
  onSideStair(x, z) ? sideStairY(z) : onStage(x, z) ? STAGE_H : stageStairY(x, z) ?? 0
/** 1층 계단 꼭대기 문 → 2층 / 2층에서 내려오면 서는 곳 (내려가는 쪽 -z 를 본다) */
export const SIDE_STAIR_UP: [number, number][] = [[-SIDE_STAIR.walkX, SIDE_STAIR.upZ], [SIDE_STAIR.walkX, SIDE_STAIR.upZ]]
export const SIDE_STAIR_1F_LAND: [number, number][] = [[-SIDE_STAIR.walkX, SIDE_STAIR.land1fZ], [SIDE_STAIR.walkX, SIDE_STAIR.land1fZ]]

const box = (x0: number, x1: number, z0: number, z1: number): Box => ({ x0, x1, z0, z1 })

/** 강단 높이 (사용자 요청으로 1.1 → 1.6 높였다) */
export const STAGE_H = 1.6
/**
 * 강단 오르는 계단: 가운데가 아니라 강단 앞 양쪽 끝에서 오른다 (사용자 요청). |x| x0..x1, 강단 앞 가장자리(z -1.5)에서 앞으로 n 단
 */
export const STAGE_STAIR = { x0: 14.6, x1: 17.8, z0: STAGE_FRONT, n: 5, run: 0.3 } // 넓힌 강단 앞 장의자까지 통로를 남기려고 한 단 깊이 0.3
export const STAGE_STAIR_Z1 = STAGE_STAIR.z0 + STAGE_STAIR.n * STAGE_STAIR.run

/**
 * 레퍼런스 block() 들 + 강단. 강단 위는 걸을 수 있다 (사용자 요청) — 양쪽 끝 계단으로만 오르내리도록
 * 강단 앞 가장자리(계단 자리 빼고)·옆 가장자리·계단 양옆을 얇게 막고, 강단 위 성가대 단·뒤 벽·밴드·피아노·찬양팀 자리를 막는다.
 */
/** 찬양팀 밴드 자리 (feat/sojeong/band.ts 와 같은 좌표): 드럼 부스 · 건반 · 기타 연주자 · 보면대 */
const BAND_BOXES: Box[] = [
  box(9.2, 12.4, -8.5, -5.9), box(12.9, 14.5, -4.95, -3.6),
  ...[[8.4, -3.7], [16.1, -3.9], [1.2, -3.6], [12.6, -3.5], [9.3, -3.0], [15.2, -3.2]].map(([x, z]) => box(x - 0.3, x + 0.3, z - 0.3, z + 0.3)),
]
/** 찬양팀 앞줄 가수 (crowd.ts 와 같은 좌표) */
const SINGERS: [number, number][] = [[-3.8, -3.6], [-1.6, -3.7], [3.6, -3.8], [6.8, -4.2], [10.6, -5.2], [11.8, -4]]
export const SARANG_OBSTACLES: Box[] = [
  // 강단 앞 가장자리 (양쪽 끝 계단 자리만 열림) · 옆 가장자리
  box(-STAGE_STAIR.x0, STAGE_STAIR.x0, STAGE_FRONT - 0.1, STAGE_FRONT + 0.05),
  box(-18.2, -STAGE_STAIR.x1, STAGE_FRONT - 0.1, STAGE_FRONT + 0.05), box(STAGE_STAIR.x1, 18.2, STAGE_FRONT - 0.1, STAGE_FRONT + 0.05),
  box(-18.2, -17.95, -14, STAGE_FRONT + 0.05), box(17.95, 18.2, -14, STAGE_FRONT + 0.05),
  // 강단 계단 양옆 (바닥과 높이가 달라 옆으로는 못 오르내린다)
  ...[-1, 1].flatMap((s) => [
    s < 0 ? box(-STAGE_STAIR.x0, -STAGE_STAIR.x0 + 0.05, STAGE_STAIR.z0, STAGE_STAIR_Z1) : box(STAGE_STAIR.x0 - 0.05, STAGE_STAIR.x0, STAGE_STAIR.z0, STAGE_STAIR_Z1),
    s < 0 ? box(-STAGE_STAIR.x1 - 0.05, -STAGE_STAIR.x1, STAGE_STAIR.z0, STAGE_STAIR_Z1) : box(STAGE_STAIR.x1, STAGE_STAIR.x1 + 0.05, STAGE_STAIR.z0, STAGE_STAIR_Z1),
  ]),
  // 강단 위: 성가대 단(사람들) · 흰 패널 벽 · 뒤 원목 벽 · 피아노 · 밴드 · 앞줄 가수
  box(-8.6, 8.6, -10, -4.5),
  box(-15, 15, -14, -9.5),
  box(-12.4, -9.6, -5.9, -3.2),
  ...BAND_BOXES,
  ...SINGERS.map(([x, z]) => box(x - 0.3, x + 0.3, z - 0.3, z + 0.3)),
  // 흰 계단 안쪽 유리 난간 (디딤판은 걸어 오른다) · 꼭대기 문 너머(2층 몫)
  ...[-1, 1].flatMap((s) => {
    const inner = SIDE_STAIR.x - SIDE_STAIR.w / 2
    return [
      s < 0 ? box(-inner, -inner + 0.15, SIDE_STAIR.z0, SIDE_STAIR.z1) : box(inner - 0.15, inner, SIDE_STAIR.z0, SIDE_STAIR.z1),
      s < 0 ? box(-SIDE_WALL_X, -inner, SIDE_STAIR.upZ + 0.9, SIDE_BALCONY_Z0) : box(inner, SIDE_WALL_X, SIDE_STAIR.upZ + 0.9, SIDE_BALCONY_Z0), // 계단 꼭대기 · 계단참 밑
      // 뒤쪽은 옆벽이 안쪽(BALCONY_WALL_X)에 있다
      s < 0 ? box(-28, -22.8, SIDE_BALCONY_Z0, 33) : box(22.8, 28, SIDE_BALCONY_Z0, 33),
    ]
  }),
  // 기둥
  ...PILLARS.map(([x, z]) => box(x - PILLAR_R, x + PILLAR_R, z - PILLAR_R, z + PILLAR_R)),
  // 장의자 섹션
  ...PEW_SECTIONS.flatMap(([a, b]) => {
    return [box(a, b, 2.2, 12.9), box(a, b, 14.3, PEW_BACK_Z)]
  }),
  // 측면 통로 놋쇠 난간 — 마지막 의자 줄까지만 (뒤 가로 통로는 옆 통로와 터 있다, 사용자 요청)
  box(-19.35, -19.0, 14.3, SIDE_RAIL_Z1),
  box(19.0, 19.35, 14.3, SIDE_RAIL_Z1),
]

/** 레퍼런스 SPOTS '자리에 앉아 예배드리기' */
export const SEAT_SPOT = { x: 0, z: 13.5 }
/** 레퍼런스 sitDown(): 앉는 자리 (px,pz) */
export const SEAT_POS: [number, number] = [-0.4, 10.5]

/** 레퍼런스 makeScreen 4개 [w, h, x, y, z] — 첫째가 Task 7 영상 자리 */
export const SCREENS: [number, number, number, number, number][] = [
  // 큰 스크린 둘은 성가대 맨 윗줄 머리 위로 (사용자 요청: 예배 화면이 성가대·목사님 앞을 가리지 않게)
  [7.2, 4.2, -13.2, 7.4, -12.4],
  [6.4, 3.6, 13.4, 7.2, -12.4],
  // 작은 화면 둘: 공중에 떠 보이지 않게 옆 통로 끝 벽(흰 계단실 끝 벽, z ≈ 12.65)에 붙였다 — 회중석(+z)을 본다 (사용자 요청)
  [2.4, 1.4, -21.45, 2.7, SIDE_STAIR_WALL_Z + 0.27],
  [2.4, 1.4, 21.45, 2.7, SIDE_STAIR_WALL_Z + 0.27],
]
export const SCREEN_ANCHOR: { position: [number, number, number]; width: number; height: number } = {
  position: [SCREENS[0][2], SCREENS[0][3], SCREENS[0][4]],
  width: SCREENS[0][0],
  height: SCREENS[0][1],
}

/** 큰 왼쪽 스크린 아래 강단 앞 통로: '설교 선택' 지점 (Task 7) */
export const SCREEN_SPOT = { x: -12, z: 0.8 }

/** 레퍼런스 seat 카메라: 자리 (px,pz) → camT(px,1.75,pz+.1), seatLook 0일 때 look = (+0, +7, -20) */
export function seatedCameraAt(px: number, pz: number): { position: [number, number, number]; lookAt: [number, number, number] } {
  return { position: [px, 1.75, Math.round((pz + 0.1) * 1e6) / 1e6], lookAt: [px, 8.75, Math.round((pz - 19.9) * 1e6) / 1e6] }
}
export const SEATED_CAMERA = seatedCameraAt(SEAT_POS[0], SEAT_POS[1])

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
/** 레퍼런스 loop()의 카메라 클램프: 벽 안쪽, 발코니 아래면 BAL-.35, 아니면 15 */
export function constrainSarangCamera(cam: { x: number; y: number; z: number }, px: number, pz: number) {
  const wx = (cam.z < SIDE_BALCONY_Z0 ? SIDE_WALL_X : BALCONY_WALL_X) - 0.5
  cam.x = clamp(cam.x, -wx, wx)
  cam.z = clamp(cam.z, -13.4, 31.6)
  cam.y = clamp(cam.y, 0.8, underBalcony(cam.x, cam.z) || underBalcony(px, pz) ? BAL - 0.35 : 15)
}
