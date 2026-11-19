/**
 * B1 화평홀·기쁨홀 로비 배치 데이터 — 실제 교회 영상 + 교회 약도(docs/reference/phase2/floor-b1.jpg).
 * 사용자가 약도에 그린 노란 길(IMG_6867) 그대로: 서쪽 벽 커피숍 계단을 내려와 동쪽으로 걸으며 왼쪽(북쪽 벽)에 화평홀 옆문,
 * 이어 기쁨홀을 지나고, 오른쪽(남쪽 벽 동쪽 끝)으로 꺾으면 Information 데스크와 바깥 유리 양문(남동 로비), 그 옆 동쪽에 자모실.
 * 좌표계: x 서(-)=커피숍 계단 ↔ 동(+)=자모실, z 북(-)=화평홀·기쁨홀 ↔ 남(+)=철제 계단(1F)·바깥 유리 양문, 바닥 y=0.
 * 바닥 32×26 (x -16..16, z -13..13). 순수 데이터라 three 없이 테스트한다.
 */
import type { Box } from '../../../config/church'

export const FLOOR = { x: 0, z: 0, w: 32, d: 26 }
export const HALF_W = FLOOR.w / 2
export const HALF_D = FLOOR.d / 2
/** 천장 높이 (매입등 평천장) */
export const CEIL = 3.7

/** 둥근 우물천장 (가장자리에 빛 고리): 가운데 대기석 위 큰 것 + 남동 로비(유리 양문 앞) 작은 것 */
export const COVES: { x: number; z: number; r: number; h: number }[] = [
  { x: 1.5, z: -1, r: 4.6, h: 4.25 },
  { x: 10.5, z: 7.4, r: 2.4, h: 4.15 },
]

/**
 * 커피숍에서 내려오는 넓은 계단 (짙은 원목 디딤판·스테인리스 난간·베이지 석재 벽): 서쪽 벽을 뚫고 바깥(서)으로 올라간다.
 * z 중심, 폭 w, 한 칸 깊이 run, 높이 rise. 계단 발치 = 커피숍으로 가는 문.
 */
export const STAIRS = { z: 6.5, w: 3.8, steps: 14, run: 0.32, rise: 0.19, openH: 3.0 }
/**
 * 커피숍 카운터 양옆 통로에서 내려오는 계단 2개 (서쪽 벽): 남쪽 's' = 카운터 오른편 (노란 길), 북쪽 'n' = 카운터 왼편.
 * door 계단 발치(커피숍으로), arrival 막 내려와 서는 자리 (복도 동쪽을 본다)
 */
export interface CafeStair { side: 'n' | 's'; pair: string; z: number; door: [number, number]; arrival: [number, number] }
const cafeStair = (side: 'n' | 's', z: number): CafeStair => ({
  side, pair: `cafe-foyer-${side}`, z, door: [-HALF_W + 1.2, z], arrival: [-HALF_W + 4.4, z],
})
export const CAFE_STAIRS: CafeStair[] = [cafeStair('s', STAIRS.z), cafeStair('n', -6.5)]
export const STAIR_DOOR: [number, number] = CAFE_STAIRS[0].door
export const CAFE_ARRIVAL: [number, number] = CAFE_STAIRS[0].arrival
/** 바깥(지상주차장 · 두란노 서점 앞 지붕길)으로 나가는 유리 양문 — 약도의 남동 로비, 남쪽 벽 동쪽 끝 (빨간 천 감은 손잡이) */
export const GLASS_DOOR: [number, number] = [10.5, 11.8]
export const GLASS_DOOR_W = 2.8
/** 바깥에서 들어오면 서는 자리 (유리 양문 안쪽, 홀을 본다) */
export const PLAZA_ARRIVAL: [number, number] = [10.5, 9.0]
/** 나무 문 (장식): 철제 계단 옆 (남벽) */
export const WOOD_DOORS: { x: number; z: number; ry: number }[] = [{ x: -6.6, z: HALF_D, ry: Math.PI }]

/**
 * 홀 문: 다가가면 '준비 중'. wall 은 북(n)·동(e) 벽, at 은 벽을 따라 문 가운데 (북벽이면 x, 동벽이면 z),
 * spot 은 문 앞 걸을 수 있는 자리, a0..a1 그 홀 벽 구간 (벽을 따라).
 */
export type FoyerHallName = '화평홀' | '기쁨홀' | '자모실'
export interface FoyerHall { name: FoyerHallName; wall: 'n' | 'e'; at: number; spot: [number, number]; a0: number; a1: number }
export const HALLS: FoyerHall[] = [
  // 화평홀: 북쪽 벽 서쪽 구역, 가로 나무 띠 — 계단을 내려오자마자 왼쪽의 옆문
  { name: '화평홀', wall: 'n', at: -6, spot: [-6, -11.6], a0: -HALF_W, a1: -0.4 },
  // 기쁨홀 / Joy Hall: 북쪽 벽 동쪽 구역, 크림 벽 + 위 높은 창 띠
  { name: '기쁨홀', wall: 'n', at: 6.5, spot: [6.5, -11.6], a0: 1.8, a1: HALF_W },
  // 자모실: 동쪽 벽 남쪽 끝 (남동 로비, 유리 양문 옆)
  { name: '자모실', wall: 'e', at: 9.6, spot: [14.6, 9.6], a0: 6.4, a1: HALF_D },
]
/**
 * 화평홀과 기쁨홀 사이 복도 (약도: 두 홀 사이 좁고 긴 남북 복도 → 믿음홀·온유홀·화장실). 북쪽 벽에 뚫린 입구 x0..x1, 깊이 depth.
 * 지금은 들여다보기만 하고, 입구 앞 spot 에서 '준비 중'.
 */
export const CORRIDOR = { x0: -0.4, x1: 1.8, depth: 16, label: '믿음홀 · 온유홀', spot: [0.7, -11.6] as [number, number] }
export const HALL_DOOR = { w: 2.3, h: 2.6 }
/** 기쁨홀 벽(북) 위 높은 창 띠 (y, x 구간) */
export const CLERESTORY = { y0: 2.95, y1: 3.5, x0: 2.6, x1: 14.4 }

/** 서쪽(화평홀) 벽 앞 물건: 자판기, 포스터 게시판, 접이식 테이블 */
export const VENDING = { z: -10.8, w: 1.0, d: 0.8, h: 1.85 }
export const POSTER_BOARD = { z: -1.9, w: 0.9, h: 2.1 }
export const FOLD_TABLE = { z: 0.2, w: 1.8, d: 0.6, h: 0.72 }

/** 원기둥: 아래 짙은 갈색, 위 금빛 */
export const COLUMN_R = 0.45
export const COLUMN_SPLIT = 1.5
export const COLUMNS: [number, number][] = [
  [-6, 3.5],
  [5.5, 3.2],
  [-3.4, -5.4],
  [9.5, -3.4],
]

/** 나무 팔걸이 대기 의자 줄: 첫 의자 x0, z, n개, 간격 0.62, facing(+z 쪽을 보면 0, 북쪽 π) */
export interface ChairRow { x0: number; z: number; n: number; ry: number }
export const CHAIR_STEP = 0.62
export const CHAIR = { w: 0.56, d: 0.58 }
export const CHAIR_ROWS: ChairRow[] = [
  // 가운데 우물천장 밑 (북쪽 유리문 쪽을 본다)
  { x0: -0.6, z: -2.3, n: 7, ry: Math.PI },
  { x0: -0.6, z: -1.0, n: 7, ry: Math.PI },
  { x0: -0.6, z: 0.3, n: 7, ry: Math.PI },
  // 동쪽 기둥 옆 (서쪽을 본다 — 영상 f4)
  { x0: 11.6, z: -1.6, n: 5, ry: -Math.PI / 2 },
  { x0: 12.9, z: -1.6, n: 5, ry: -Math.PI / 2 },
]
/** 의자 줄의 각 의자 자리 (ry 가 ±π/2 면 z 를 따라 늘어선다) */
export function chairSeats(r: ChairRow): [number, number][] {
  const alongZ = Math.abs(Math.sin(r.ry)) > 0.5
  return Array.from({ length: r.n }, (_, i) => (alongZ ? [r.x0, r.z + i * CHAIR_STEP] : [r.x0 + i * CHAIR_STEP, r.z]))
}

/** 나무 Information 안내데스크 (남동 로비, 유리 양문 서쪽 옆 — 영상 f8→f9, 앞면이 북쪽 홀을 본다) */
export const DESK = { x0: 5.4, x1: 8.6, z0: 9.6, z1: 10.5, h: 1.05 }
/** 데스크 뒤 일하는 자리 (남벽까지) */
const DESK_BACK = { x0: 5.4, x1: 8.6, z0: 10.5, z1: HALF_D }

/** 검은 철제 계단 (위로 1F, 막힘): 약도의 남쪽 계단 — 남쪽 벽을 따라 서쪽으로 올라간다. 홀 쪽(z0) 나무 판 난간 */
export const STEEL_STAIR = { x0: -14.6, x1: -8.6, z0: 11.6, z1: HALF_D, steps: 14, rise: 0.22 }

/** 계단 발치 오른쪽 하얀 테이블(초록 덮개) + 안내 게시판 (영상 f1) */
export const GREEN_TABLE = { x: 0.6, z: 11.9, w: 1.6, d: 0.7, h: 0.76 }
export const NOTICE_BOARD = { x: 2.4, z: 12.2, w: 0.8, h: 1.6 }

/** 반들거리는 짙은 원목 바닥 구역 (다각형, [x, z]) — 회색 카펫 사이. 영상 f1·f2·f3·f6 */
export const WOOD_ZONES: [number, number][][] = [
  // 서쪽 벽 앞 길 (화평홀·기쁨홀 앞)
  [[-HALF_W, -HALF_D], [-13.4, -HALF_D], [-13.4, HALF_D], [-HALF_W, HALF_D]],
  // 계단 발치 왼쪽 비스듬한 띠
  [[-11.5, HALF_D], [-6.2, HALF_D], [-6.2, 10.6], [-9.2, 7.6], [-12.6, 7.6], [-13.4, 8.4], [-13.4, 10.2]],
  // 계단 발치 오른쪽 좁은 띠
  [[-1.8, HALF_D], [-0.8, HALF_D], [-0.8, 9.2], [-1.8, 9.2]],
  // 기둥 오른쪽 넓은 마름모 구역 (f2)
  [[3.2, 5.6], [8.8, 5.6], [11.6, 2.6], [8.4, 1.4], [4.6, 1.4]],
  // 남동 로비: Information 데스크·유리 양문 앞 (f6)
  [[3.8, HALF_D], [HALF_W, HALF_D], [HALF_W, 6.6], [12.6, 5.8], [3.8, 8.6]],
]
/** 유리 양문 앞 짙은 회색 매트 (f7) */
export const MAT = { x: GLASS_DOOR[0], z: 10.9, w: 3.6, d: 2.6 }

/** 점광원 (x, y, z, 세기, 거리) — 6개 이하 */
export const FOYER_LIGHTS: [number, number, number, number, number][] = [
  [1.5, 3.5, -1, 0.42, 14],
  [-11.5, 3.3, 6, 0.36, 12],
  [-11.5, 3.3, -5, 0.36, 12],
  [10.5, 3.4, 8, 0.38, 12],
  [-5, 3.3, -9, 0.36, 11],
  [9.5, 3.3, 5.5, 0.32, 12],
]

const box = (x0: number, x1: number, z0: number, z1: number): Box => ({ x0, x1, z0, z1 })
const centered = (x: number, z: number, w: number, d: number) => box(x - w / 2, x + w / 2, z - d / 2, z + d / 2)

/** 의자 줄 하나를 감싸는 상자 */
function rowBox(r: ChairRow): Box {
  const s = chairSeats(r)
  const xs = s.map((p) => p[0]), zs = s.map((p) => p[1])
  const alongZ = Math.abs(Math.sin(r.ry)) > 0.5
  const hw = (alongZ ? CHAIR.d : CHAIR.w) / 2, hd = (alongZ ? CHAIR.w : CHAIR.d) / 2
  return box(Math.min(...xs) - hw, Math.max(...xs) + hw, Math.min(...zs) - hd, Math.max(...zs) + hd)
}

export const FOYER_OBSTACLES: Box[] = [
  ...COLUMNS.map(([x, z]) => centered(x, z, COLUMN_R * 2, COLUMN_R * 2)),
  ...CHAIR_ROWS.map(rowBox),
  // Information 데스크 + 뒤 자리
  box(DESK.x0, DESK.x1, DESK.z0, DESK.z1),
  DESK_BACK,
  // 검은 철제 계단 몸체
  box(STEEL_STAIR.x0, STEEL_STAIR.x1, STEEL_STAIR.z0, STEEL_STAIR.z1),
  // 서쪽 벽 앞: 자판기 · 포스터 게시판 · 접이식 테이블
  box(-HALF_W, -HALF_W + VENDING.d, VENDING.z - VENDING.w / 2, VENDING.z + VENDING.w / 2),
  box(-HALF_W, -HALF_W + 0.25, POSTER_BOARD.z - POSTER_BOARD.w / 2, POSTER_BOARD.z + POSTER_BOARD.w / 2),
  box(-HALF_W, -HALF_W + FOLD_TABLE.d + 0.1, FOLD_TABLE.z - FOLD_TABLE.w / 2, FOLD_TABLE.z + FOLD_TABLE.w / 2),
  // 계단 발치 하얀 테이블 · 안내 게시판
  centered(GREEN_TABLE.x, GREEN_TABLE.z, GREEN_TABLE.w, GREEN_TABLE.d),
  centered(NOTICE_BOARD.x, NOTICE_BOARD.z, NOTICE_BOARD.w, 0.4),
]

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

/** 로비 카메라: 네 벽 안쪽 0.4m 로 붙잡고, 벽에 막혀 못 물러난 만큼의 0.6배 위로. 높이는 천장 아래 */
export function constrainFoyerCamera(cam: { x: number; y: number; z: number }, px: number, pz: number) {
  const h0 = Math.hypot(cam.x - px, cam.z - pz)
  cam.x = clamp(cam.x, -HALF_W + 0.4, HALF_W - 0.4)
  cam.z = clamp(cam.z, -HALF_D + 0.4, HALF_D - 0.4)
  const h1 = Math.hypot(cam.x - px, cam.z - pz)
  if (h1 < h0) cam.y += (h0 - h1) * 0.6
  cam.y = clamp(cam.y, 0.8, CEIL - 0.35)
}
