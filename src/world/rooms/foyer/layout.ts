/**
 * B1 화평홀·기쁨홀 로비 배치 데이터 — 교회 약도 B1 (docs/reference/phase2/floor-b1.jpg) + 실제 교회 영상의 재질.
 * 화평홀 동쪽을 따라 남북으로 긴 복도: 서쪽 벽 = 화평홀 (북서·남서 끝에 커피숍 계단), 동쪽 벽 = 기쁨홀·자모실,
 * 북쪽 = 믿음홀·온유홀, 남쪽 = 1F 로비 계단, 남동 = Information · 지상주차장 유리 양문(→ 두란노 서점 앞 길).
 * 좌표계: x 서(-) ↔ 동(+), z 북(-) ↔ 남(+), 바닥 y=0.
 * 바닥 32×26 (x -16..16, z -13..13). 순수 데이터라 three 없이 테스트한다.
 */
import type { Box } from '../../../config/church'

export const FLOOR = { x: 0, z: 0, w: 32, d: 26 }
export const HALF_W = FLOOR.w / 2
export const HALF_D = FLOOR.d / 2
/** 천장 높이 (매입등 평천장) */
export const CEIL = 3.7

/** 둥근 우물천장 (가장자리에 빛 고리): 가운데 대기석 위 큰 것 + 유리문 앞 작은 것 */
export const COVES: { x: number; z: number; r: number; h: number }[] = [
  { x: 1.5, z: -1, r: 4.6, h: 4.25 },
  { x: 5.5, z: -8.6, r: 2.6, h: 4.15 },
]

/**
 * 1F 로비(사랑홀 남동 계단)로 올라가는 넓은 계단 (짙은 원목 디딤판·스테인리스 난간·베이지 석재 벽): 남쪽 벽을 뚫고 바깥(남)으로 올라간다.
 * x 중심, 폭 w, 한 칸 깊이 run, 높이 rise. 계단 발치 = 1F 로비로 가는 문 (pair foyer-1f).
 */
export const STAIRS = { x: -4, w: 3.8, steps: 14, run: 0.32, rise: 0.19, openH: 3.0 }
export const STAIR_DOOR: [number, number] = [-4, 11.8]
export const STAIR_ARRIVAL: [number, number] = [-4, 9.3]
/** 커피숍(북동·남동 계단)에서 내려오는 계단 2개: 서쪽 벽을 뚫고 바깥(서)으로 올라간다. z 중심, 폭 w */
export const CAFE_STAIRS: { z: number; pair: string }[] = [
  { z: -9, pair: 'cafe-foyer-n' },
  { z: 9, pair: 'cafe-foyer-s' },
]
export const CAFE_STAIR = { w: 3.2, steps: 14, run: 0.32, rise: 0.19, openH: 3.0 }
export const cafeStairDoor = (z: number): [number, number] => [-HALF_W + 1.2, z]
export const cafeStairArrival = (z: number): [number, number] => [-HALF_W + 3.7, z]
/** 지상주차장(→ 두란노 서점 앞 지붕길)으로 나가는 유리 양문 (남동, 남쪽 벽, 빨간 천 감은 손잡이) */
export const GLASS_DOOR: [number, number] = [11, 11.8]
export const GLASS_DOOR_W = 2.8
export const GLASS_ARRIVAL: [number, number] = [11, 9.3]
/** 나무 문 (장식, 화장실 쪽) */
export const WOOD_DOORS: { x: number; z: number; ry: number }[] = [
  { x: -6.6, z: -HALF_D, ry: 0 }, // 철제 계단 옆 (북벽)
]
/** 약도의 다른 방 (작은 나무문 + 금속 글자, 다가가면 '준비 중'): 벽, 벽을 따른 위치 */
export interface ClosedDoor { name: string; wall: 'N' | 'E'; at: number }
export const CLOSED_DOORS: ClosedDoor[] = [
  { name: '믿음홀', wall: 'N', at: -2 },
  { name: '온유홀', wall: 'N', at: 5 },
  { name: '자모실', wall: 'E', at: 7 },
  { name: '러빙핸드 · 경찬홀', wall: 'E', at: 11 },
]
/** 준비 중 문 앞 걸을 수 있는 자리 */
export function closedSpot(d: ClosedDoor): [number, number] {
  return d.wall === 'N' ? [d.at, -HALF_D + 1.4] : [HALF_W - 1.4, d.at]
}

/** 큰 홀 문: 다가가면 '준비 중'. wallX 벽, z 문 가운데, spot 은 문 앞 걸을 수 있는 자리 */
export type FoyerHallName = '화평홀' | '기쁨홀'
export interface FoyerHall { name: FoyerHallName; wallX: number; z: number; spot: [number, number]; z0: number; z1: number }
export const HALLS: FoyerHall[] = [
  // 화평홀: 서쪽 벽 전체가 가로 나무 띠 (커피숍 계단 2곳만 뚫림)
  { name: '화평홀', wallX: -HALF_W, z: 0, spot: [-14.6, 0], z0: -HALF_D, z1: HALF_D },
  // 기쁨홀 / Joy Hall: 동쪽 벽 크림 블록 + 위 높은 창 띠
  { name: '기쁨홀', wallX: HALF_W, z: -3, spot: [14.6, -3], z0: -HALF_D, z1: HALF_D },
]
export const HALL_DOOR = { w: 2.3, h: 2.6 }
/** 기쁨홀 벽(동쪽) 위 높은 창 띠 (y) */
export const CLERESTORY = { y0: 2.95, y1: 3.5, z0: -11.6, z1: 4.4 }

/** 서쪽 벽 앞 물건 (커피숍 계단과 화평홀 문 사이): 자판기 · 포스터 게시판 (북쪽), 접이식 테이블 (남쪽) */
export const VENDING = { z: -4.6, w: 1.0, d: 0.8, h: 1.85 }
export const POSTER_BOARD = { z: -6.2, w: 0.9, h: 2.1 }
export const FOLD_TABLE = { z: 4.8, w: 1.8, d: 0.6, h: 0.72 }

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
  { x0: 11.6, z: 0.6, n: 5, ry: -Math.PI / 2 },
  { x0: 12.9, z: 0.6, n: 5, ry: -Math.PI / 2 },
]
/** 의자 줄의 각 의자 자리 (ry 가 ±π/2 면 z 를 따라 늘어선다) */
export function chairSeats(r: ChairRow): [number, number][] {
  const alongZ = Math.abs(Math.sin(r.ry)) > 0.5
  return Array.from({ length: r.n }, (_, i) => (alongZ ? [r.x0, r.z + i * CHAIR_STEP] : [r.x0 + i * CHAIR_STEP, r.z]))
}

/** 나무 Information 안내데스크 (남동 로비, 유리 양문 서쪽, 앞면이 북쪽 홀을 본다) */
export const DESK = { x0: 5, x1: 8.6, z0: 9.6, z1: 10.5, h: 1.05 }
/** 데스크 뒤 일하는 자리 (남벽까지) */
const DESK_BACK = { x0: 5, x1: 8.6, z0: 9.6, z1: HALF_D }

/** 검은 철제 계단 (위로, 막힘): 북쪽 벽을 따라 서쪽으로 올라간다. 나무 판 난간 */
export const STEEL_STAIR = { x0: -14.6, x1: -8.6, z0: -HALF_D, z1: -11.6, steps: 14, rise: 0.22 }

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
  // Information 데스크·유리 양문 앞 남동 로비 (f6)
  [[9.6, HALF_D], [HALF_W, HALF_D], [HALF_W, 4.6], [12.4, 6.6], [9.6, 8.6]],
]
/** 유리 양문 앞 짙은 회색 매트 (f7) */
export const MAT = { x: GLASS_DOOR[0], z: 10.9, w: 3.6, d: 2.6 }

/** 점광원 (x, y, z, 세기, 거리) — 6개 이하 */
export const FOYER_LIGHTS: [number, number, number, number, number][] = [
  [1.5, 3.5, -1, 0.42, 14],
  [-11.5, 3.3, 6, 0.36, 12],
  [-11.5, 3.3, -5, 0.36, 12],
  [6.5, 3.4, -8.5, 0.38, 12],
  [-4, 3.3, 8.5, 0.36, 11],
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
