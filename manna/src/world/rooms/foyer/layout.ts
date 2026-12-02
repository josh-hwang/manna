/**
 * B1 화평홀·기쁨홀 로비 배치 데이터 — 교회 약도 B1 (사용자가 보낸 확대 약도) + 실제 교회 영상의 재질.
 * 원형커피숍 바로 동쪽에 화평홀(서쪽 덩어리), 그 동쪽에 기쁨홀(큰 덩어리)이 있고, 복도가 둘을 감싼다:
 *  - 북쪽 복도: 커피숍 북동 계단으로 들어온다. 믿음홀·온유홀 문, 철제 계단(위층, 준비 중)
 *  - 가운데 좁은 남북 복도: 화평홀과 기쁨홀 사이
 *  - 남쪽 복도: 커피숍 남동 계단으로 들어온다. 1F 사랑홀 로비로 가는 계단(남벽), Information, 남동 로비의 자모실·유리 양문(→ 지상주차장 · 두란노 서점)
 * 좌표계: x 서(-)=커피숍 ↔ 동(+), z 북(-) ↔ 남(+), 바닥 y=0.
 * 바닥 48×44 (x -24..24, z -22..22). 순수 데이터라 three 없이 테스트한다.
 */
import type { Box } from '../../../config/church'

/** 바닥 48×38 (사용자 요청: 화평홀·기쁨홀을 바깥에서도 크게, 복도가 길어져도 된다) */
/** (남·북 복도 폭 8m: 사용자 요청으로 넓혔다) */
export const FLOOR = { x: 0, z: 0, w: 48, d: 44 }
export const HALF_W = FLOOR.w / 2
export const HALF_D = FLOOR.d / 2
/** 천장 높이 (매입등 평천장) — 사용자 요청으로 높였다 (3.7 → 5) */
export const CEIL = 5

/** 화평홀 덩어리 (커피숍 바로 동쪽) / 기쁨홀 덩어리 (동쪽 벽까지) — 걸을 수 없는 방 */
/** 화평홀 덩어리 20×26 = 화평홀 안(hwapyeong) 크기 그대로 (안 x = 바깥 x + 14) */
export const HWAPYEONG_BLOCK = { x0: -HALF_W, x1: -4, z0: -13, z1: 13 }
/** 화평홀·기쁨홀 사이 남북 복도 폭 7.2m (사용자 요청: 4m 의 1.8배) */
export const JOY_BLOCK = { x0: 3.2, x1: HALF_W, z0: -14, z1: 14 }

/** 둥근 우물천장 (가장자리에 빛 고리): 북쪽 복도 대기석 위 + 남동 로비(유리 양문 앞) */
export const COVES: { x: number; z: number; r: number; h: number }[] = [
  { x: 5.5, z: -18, r: 2.2, h: CEIL + 0.55 },
  { x: 19, z: 18, r: 2.2, h: CEIL + 0.45 },
]

/**
 * 1F 로비(사랑홀 남동 계단)로 올라가는 넓은 계단 (짙은 원목 디딤판·스테인리스 난간·베이지 석재 벽): 남쪽 벽을 뚫고 바깥(남)으로 올라간다.
 * x 중심, 폭 w, 한 칸 깊이 run, 높이 rise. 계단 발치 = 1F 로비로 가는 문 (pair foyer-1f).
 */
export const STAIRS = { x: 8, w: 3.8, steps: 14, run: 0.32, rise: 0.19, openH: 3.0 }
export const STAIR_DOOR: [number, number] = [8, HALF_D - 1.2]
export const STAIR_ARRIVAL: [number, number] = [8, HALF_D - 3.7]
/** 커피숍(북동·남동 계단)에서 내려오는 계단 2개: 서쪽 벽(화평홀 덩어리 북·남)을 뚫고 바깥(서)으로 올라간다. z 중심, 폭 w */
/** inset: 계단 첫 단이 서쪽 벽에서 복도 안으로 나온 길이 (영상 IMG_7575: 북쪽 계단은 화평홀 나무 벽 끝에서 바로 시작해 벽을 따라 서쪽으로 오른다, 위는 트여 있다) */
export const CAFE_STAIRS: { z: number; pair: string; inset: number }[] = [
  { z: -14.6, pair: 'cafe-foyer-n', inset: 1.6 }, // 사용자 약도: 화평홀 덩어리 바로 북쪽 (꿈누리홀 남쪽 옆), 남쪽 끝이 화평홀 나무 벽에 붙는다
  { z: 17.5, pair: 'cafe-foyer-s', inset: 0 },
]
export const CAFE_STAIR = { w: 3.2, steps: 14, run: 0.32, rise: 0.19, openH: 3.0 }
const insetAt = (z: number) => CAFE_STAIRS.find((c) => Math.abs(c.z - z) < 0.01)?.inset ?? 0
export const cafeStairDoor = (z: number): [number, number] => [-HALF_W + Math.max(1.2, insetAt(z) - 0.2), z]
export const cafeStairArrival = (z: number): [number, number] => [-HALF_W + Math.max(3.7, insetAt(z) + 2.3), z]
/** 복도 안으로 나온 계단 단 (걸을 수 없다, 첫 단 앞 0.4m 는 문으로 비운다) */
export const CAFE_STAIR_INSETS: Box[] = CAFE_STAIRS.filter((c) => c.inset > 0).map((c) => ({ x0: -HALF_W, x1: -HALF_W + c.inset - 0.4, z0: c.z - CAFE_STAIR.w / 2, z1: c.z + CAFE_STAIR.w / 2 }))
/** 북쪽 복도 큰 나무 원기둥 (아래 짙은 세로 홈 띠, 영상 IMG_7575) */
export const ROUND_COLUMN = { x: -7.6, z: -17.2, r: 0.75, base: 1.6 }
/** 서쪽 벽 계단 북쪽 옆 검은 세로 판 · 북쪽 복도 서쪽 흰 벽 구간 (나무 띠, 영상) */
export const BLACK_PANEL = { z: -16.75, w: 0.55 }
export const WHITE_WALL_X1 = -9.6
/** B2(시온홀·충성홀·JDS홀 앞 복도)로 내려가는 계단: 북벽 믿음홀·온유홀 사이 */
/**
 * 화평홀 옆 계단실 입구 (사용자 사진): 북벽 문 하나(나무 틀 · 열린 방화문 두 짝 · 위 비상구 표시) 안으로 들어서면
 * 회색 쉼 바닥에서 오른쪽(동)은 1F 꿈아이홀·사랑홀로 올라가는 계단, 왼쪽(서)은 B2 JDS홀·충성홀로 내려가는 계단.
 * 문 오른쪽 반을 밟으면 위(→ hpstair), 왼쪽 반을 밟으면 아래(→ b2).
 */
export const STAIRWELL = { x: -14.5, w: 5.0, h: 2.7 } // 사용자 요청: 계단을 훨씬 넓게
/** B2(시온홀·충성홀·JDS홀 앞 복도)로 내려가는 계단: 계단실 입구 왼쪽 반 */
export const B2_STAIR = { x: STAIRWELL.x - STAIRWELL.w / 4, w: STAIRWELL.w / 2 - 0.1, steps: 14, run: 0.32, rise: 0.19, openH: STAIRWELL.h }
export const B2_STAIR_DOOR: [number, number] = [B2_STAIR.x, -HALF_D + 1.0]
export const B2_STAIR_ARRIVAL: [number, number] = [B2_STAIR.x, -HALF_D + 3.2]
/** 지상주차장(→ 두란노 서점 앞 지붕길)으로 나가는 유리 양문 (남동, 자모실과 같은 동쪽 벽 · 자모실 남쪽 옆, 빨간 천 감은 손잡이) — 사용자 표시 */
export const GLASS_DOOR_Z = 18.2
export const GLASS_DOOR: [number, number] = [HALF_W - 1.2, GLASS_DOOR_Z]
export const GLASS_DOOR_W = 2.8
/**
 * 바깥(두란노 서점 앞 지붕길)에서 유리 양문으로 들어오면: 문 바로 안쪽에서 복도(서쪽, 끝에 '↑ 원형커피숍')를 똑바로 본다.
 * 길게 늘린 Information 데스크가 화면 왼쪽 아래에 보인다 (사용자 요청)
 */
export const GLASS_ARRIVAL: [number, number] = [HALF_W - 3.4, GLASS_DOOR_Z]
export const GLASS_ARRIVE_FACE = -Math.PI / 2
/** 화평홀 옆 계단실(→ 1F 사랑홀 로비) 문: 북벽 믿음홀과 B2 계단 사이 (사용자 영상 '화평홀에서 사랑홀 가는길', pair 'foyer-hpstair') */
export const HPSTAIR_X = STAIRWELL.x + STAIRWELL.w / 4 // 계단실 입구 오른쪽 반 (사용자 사진)
/** 북벽을 뚫은 계단실 입구 (문 없이 계단이 바로 보인다): 폭 · 높이 */
export const HPSTAIR_OPEN = { w: STAIRWELL.w, h: STAIRWELL.h }
export const HPSTAIR_DOOR: [number, number] = [HPSTAIR_X, -HALF_D + 1.0]
export const HPSTAIR_ARRIVAL: [number, number] = [HPSTAIR_X, -HALF_D + 3.2]
/** 나무 문 (장식): 북쪽 복도 서쪽 끝 화장실 */
export const WOOD_DOORS: { x: number; z: number; ry: number }[] = [
  { x: -21.6, z: -HALF_D, ry: 0 }, // 화장실: 북벽 서쪽 끝 자판기 옆 (서쪽 벽은 꿈누리홀·커피숍 계단)
]
/** 약도의 다른 방 (작은 나무문 + 금속 글자, 다가가면 '준비 중'): 벽, 벽을 따른 위치 */
export interface ClosedDoor { name: string; wall: 'N' | 'E'; at: number }
export const CLOSED_DOORS: ClosedDoor[] = [
  { name: '자모실', wall: 'E', at: 15.1 },
]
/**
 * 실제로 들어가는 B1 홀 문 (북벽, 사용자 영상 '온유홀, 믿음홀, 꿈누리홀 내부'): 문 앞 1.2m 가 문, 3.2m 가 나왔을 때 서는 곳(복도·남을 본다).
 * 믿음홀(사용자 요청으로 서쪽 끝) · 그 서쪽 옆 노란 꿈누리홀 문 · 동쪽 끝 철제 계단 옆 온유홀.
 */
/** x: 벽을 따른 위치 (북벽이면 x, 동벽 wall 'E' 면 z) */
/** 북쪽 복도 동쪽을 가로막는 온유홀 벽 x (사용자 요청: 온유홀이 너무 멀어 복도 중간에 출입문) — 그 동쪽은 온유홀 */
export const ONYU_WALL_X = 16.5
export interface HallEntrance { room: 'mideum' | 'kumnuri' | 'onyu'; name: string; en: string; x: number; pair: string; yellow?: boolean; wall?: 'N' | 'E' | 'W'; wallX?: number }
export const HALL_ENTRANCES: HallEntrance[] = [
  { room: 'kumnuri', name: '꿈누리홀', en: '', x: -18.6, pair: 'foyer-kumnuri', yellow: true, wall: 'W' }, // 사용자 약도: 서쪽 벽 북쪽 끝 (예전 커피숍 계단 자리)
  { room: 'mideum', name: '믿음홀', en: 'Faith Hall', x: -19.9, pair: 'foyer-mideum' },
  { room: 'onyu', name: '온유홀', en: 'Gentleness Hall', x: -18, pair: 'foyer-onyu', wall: 'E', wallX: ONYU_WALL_X }, // 사용자 요청: 북쪽 복도를 가로막는 벽 가운데
]
export const hallEntranceDoor = (e: HallEntrance): [number, number] => e.wall === 'E' ? [(e.wallX ?? HALF_W) - 1.2, e.x] : e.wall === 'W' ? [-HALF_W + 1.2, e.x] : [e.x, -HALF_D + 1.2]
export const hallEntranceArrival = (e: HallEntrance): [number, number] => e.wall === 'E' ? [(e.wallX ?? HALF_W) - 3.2, e.x] : e.wall === 'W' ? [-HALF_W + 3.2, e.x] : [e.x, -HALF_D + 3.2]
/** 홀에서 나오면 벽 반대쪽(복도)을 본다 */
export const hallEntranceFace = (e: HallEntrance) => e.wall === 'E' ? -Math.PI / 2 : e.wall === 'W' ? Math.PI / 2 : 0
/** 준비 중 문 앞 걸을 수 있는 자리 */
export function closedSpot(d: ClosedDoor): [number, number] {
  return d.wall === 'N' ? [d.at, -HALF_D + 1.4] : [HALF_W - 1.4, d.at]
}

/**
 * 큰 홀 출입문 (덩어리 벽에 붙은 나무 양문): 다가가면 '준비 중'. (x, z) 문 가운데, ry 문이 보는 방향(복도 쪽), spot 문 앞 걸을 수 있는 자리.
 * 사용자가 약도에 노랗게 표시한 대로 (IMG_6885): 화평홀 4곳 (북쪽 면 1, 가운데 복도 쪽 동쪽 면 2, 남쪽 면 1),
 * 기쁨홀 3곳 (가운데 복도 쪽 서쪽 면).
 */
export type FoyerHallName = '화평홀' | '기쁨홀'
export interface FoyerHall { name: FoyerHallName; x: number; z: number; ry: number; spot: [number, number] }
const hpDoor = (x: number, z: number, ry: number): FoyerHall => ({
  name: '화평홀', x, z, ry, spot: [x + Math.round(Math.sin(ry)) * 1.3, z + Math.round(Math.cos(ry)) * 1.3],
})
const joyDoor = (z: number): FoyerHall => ({ name: '기쁨홀', x: JOY_BLOCK.x0, z, ry: -Math.PI / 2, spot: [JOY_BLOCK.x0 - 1.0, z] })
export const HALLS: FoyerHall[] = [
  hpDoor(-10.9, HWAPYEONG_BLOCK.z0, Math.PI), // 북쪽 면 (북쪽 복도)
  hpDoor(HWAPYEONG_BLOCK.x1, -7, Math.PI / 2), // 동쪽 면 위 (가운데 복도)
  hpDoor(HWAPYEONG_BLOCK.x1, 7.2, Math.PI / 2), // 동쪽 면 아래
  hpDoor(-10.9, HWAPYEONG_BLOCK.z1, 0), // 남쪽 면 (남쪽 복도)
  joyDoor(-10),
  joyDoor(-2),
  joyDoor(8),
]
export const HALL_DOOR = { w: 2.3, h: 2.6 }
/** 화평홀 출입문 4곳은 화평홀 안(hwapyeong)으로 들어간다: HALLS 의 화평홀 순서(북·동 위·동 아래·남)와 같은 pair */
export const HP_PAIRS = ['hp-n', 'hp-e1', 'hp-e2', 'hp-s']
const out = (h: FoyerHall, m: number): [number, number] => [h.x + Math.round(Math.sin(h.ry)) * m, h.z + Math.round(Math.cos(h.ry)) * m]
/** 화평홀 문 지점 (문 바로 앞) / 화평홀에서 나와 서는 곳 */
export const HP_DOORS = HALLS.filter((h) => h.name === '화평홀').map((h, i) => ({ pair: HP_PAIRS[i], at: out(h, 0.5), land: out(h, 2.2), face: h.ry }))
/** 기쁨홀 출입문 3곳은 기쁨홀 안(joy)으로: HALLS 의 기쁨홀 순서(북→남)와 같은 pair */
export const JOY_PAIRS = ['joy-1', 'joy-2', 'joy-3']
export const JOY_DOORS = HALLS.filter((h) => h.name === '기쁨홀').map((h, i) => ({ pair: JOY_PAIRS[i], at: out(h, 0.5), land: out(h, 2.2), face: h.ry }))

/** 북쪽 복도 자판기 (북벽, 화장실 옆) */
export const VENDING = { x: -23.2, w: 1.0, d: 0.8, h: 1.85 } // 꿈누리홀 노란 문 자리를 비워 서쪽 구석으로

/** 원기둥: 아래 짙은 갈색, 위 금빛 */
export const COLUMN_R = 0.45
export const COLUMN_SPLIT = 1.5
/** 복도 가운데 기둥은 없앴다 (사용자 요청: 복도를 넓게) */
export const COLUMNS: [number, number][] = []

/** 나무 팔걸이 대기 의자 줄: 첫 의자 x0, z, n개, 간격 0.62, facing(+z 쪽을 보면 0, 북쪽 π) */
export interface ChairRow { x0: number; z: number; n: number; ry: number }
export const CHAIR_STEP = 0.62
export const CHAIR = { w: 0.56, d: 0.58 }
/** 북쪽 복도 대기 의자 줄 — 사용자 요청으로 지움 (빈 목록) */
export const CHAIR_ROWS: ChairRow[] = []
/** 의자 줄의 각 의자 자리 (ry 가 ±π/2 면 z 를 따라 늘어선다) */
export function chairSeats(r: ChairRow): [number, number][] {
  const alongZ = Math.abs(Math.sin(r.ry)) > 0.5
  return Array.from({ length: r.n }, (_, i) => (alongZ ? [r.x0, r.z + i * CHAIR_STEP] : [r.x0 + i * CHAIR_STEP, r.z]))
}

/**
 * 벽을 등진 등받이 1인 소파 (사용자 표시): 2열 × 5 = 10개씩 두 곳.
 *  - 남쪽 벽 (화평홀 남쪽 복도): 북쪽(복도)을 본다
 *  - 북쪽 벽 (믿음홀 왼쪽): 남쪽(복도)을 본다
 * 앞줄은 뒷줄 사이사이에 엇갈려 놓아 앉은 사람 얼굴이 보이게.
 */
export const SOFA = { w: 1.0, d: 0.95, gap: 1.8 }
export interface SofaGroup { x0: number; wallZ: number; facing: number }
export const SOFA_GROUPS: SofaGroup[] = [
  { x0: -11.5, wallZ: HALF_D, facing: Math.PI },
  { x0: -4.8, wallZ: -HALF_D, facing: 0 }, // 사용자 요청: 화평홀·기쁨홀 사이 복도 끝에서 보이게 동쪽으로
]
export interface Sofa { x: number; z: number; facing: number }
export const sofasOf = (g: SofaGroup): Sofa[] => {
  const s = -Math.sign(g.wallZ) // 벽에서 방 안쪽으로
  return [
    ...[0, 1, 2, 3, 4].map((i) => ({ x: g.x0 + i * SOFA.gap, z: g.wallZ + s * 0.65, facing: g.facing })),
    ...[0, 1, 2, 3, 4].map((i) => ({ x: g.x0 + SOFA.gap / 2 + i * SOFA.gap, z: g.wallZ + s * 2.9, facing: g.facing })),
  ]
}
export const SOFAS: Sofa[] = SOFA_GROUPS.flatMap(sofasOf)

/** 나무 Information 안내데스크 (남쪽 복도, 유리 양문 서쪽, 앞면이 북쪽을 본다) */
/** 남동 구석(동쪽 벽·남쪽 벽이 만나는 곳)에 붙은 안내데스크 — 유리 양문 바로 남쪽 옆 (사용자 표시) */
/** (사용자 요청) 유리 양문으로 들어와 복도(서쪽)를 볼 때 화면 왼쪽 아래에 보이도록 서쪽으로 길게(3.4 → 7m), 조금 더 깊게 */
export const DESK = { x0: HALF_W - 7, x1: HALF_W, z0: HALF_D - 2.3, z1: HALF_D - 1.4, h: 1.05 }
/** 데스크 뒤 일하는 자리 (남벽까지) */
const DESK_BACK = { x0: DESK.x0, x1: DESK.x1, z0: DESK.z0, z1: HALF_D }

/** 검은 철제 계단 (위로, 막힘): 북쪽 복도 동쪽 끝, 북벽을 따라 서쪽으로 올라간다 (약도 믿음홀 옆 계단). 나무 판 난간 */
/** 사용자 요청으로 지움 — 그리지도 막지도 않는다 (SHOW_STEEL_STAIR false) */
export const SHOW_STEEL_STAIR = false
export const STEEL_STAIR = { x0: 16.5, x1: 22.5, z0: -HALF_D, z1: -HALF_D + 1.4, steps: 14, rise: 0.22 }

/** 계단 발치 오른쪽 하얀 테이블(초록 덮개) + 안내 게시판 (영상 f1) */
export const GREEN_TABLE = { x: 10.9, z: HALF_D - 1.1, w: 1.6, d: 0.7, h: 0.76 }
export const NOTICE_BOARD = { x: 12.6, z: HALF_D - 0.8, w: 0.8, h: 1.6 }

/** 반들거리는 짙은 원목 바닥 구역 (다각형, [x, z]) — 회색 카펫 사이 */
export const WOOD_ZONES: [number, number][][] = [
  // 가운데 남북 복도 (화평홀·기쁨홀 사이)
  [[-4, -13.6], [3.2, -13.6], [3.2, 13.6], [-4, 13.6]],
  // 남동 로비 (Information·유리 양문 앞)
  [[15, HALF_D], [HALF_W, HALF_D], [HALF_W, 14.6], [15, 14.6]],
]
/** 유리 양문 앞 짙은 회색 매트 (f7) */
export const MAT = { x: HALF_W - 2.1, z: GLASS_DOOR_Z, w: 2.6, d: 3.6 }

/** 점광원 (x, y, z, 세기, 거리) — 6개 이하 */
export const FOYER_LIGHTS: [number, number, number, number, number][] = [
  [-14, 4.6, -17.5, 0.44, 18],
  [5, 4.8, -18, 0.46, 20],
  [-0.4, 4.6, 0, 0.45, 18],
  [-14, 4.6, 16, 0.42, 16],
  [4, 4.6, 18, 0.46, 20],
  [19, 4.7, 18, 0.46, 16],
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
  // 온유홀 벽 너머 (북쪽 복도 동쪽 끝)는 걸을 수 없다
  { x0: ONYU_WALL_X, x1: HALF_W, z0: -HALF_D, z1: JOY_BLOCK.z0 },
  ...CAFE_STAIR_INSETS,
  centered(ROUND_COLUMN.x, ROUND_COLUMN.z, ROUND_COLUMN.r * 2, ROUND_COLUMN.r * 2),
  ...COLUMNS.map(([x, z]) => centered(x, z, COLUMN_R * 2, COLUMN_R * 2)),
  ...CHAIR_ROWS.map(rowBox),
  // 남쪽 벽 1인 소파 10개
  ...SOFAS.map(({ x, z }) => centered(x, z, SOFA.w, SOFA.d)),
  // Information 데스크 + 뒤 자리
  box(DESK.x0, DESK.x1, DESK.z0, DESK.z1),
  DESK_BACK,
  // 검은 철제 계단 몸체
  ...(SHOW_STEEL_STAIR ? [box(STEEL_STAIR.x0, STEEL_STAIR.x1, STEEL_STAIR.z0, STEEL_STAIR.z1)] : []),
  // 화평홀 · 기쁨홀 (방 덩어리)
  box(HWAPYEONG_BLOCK.x0, HWAPYEONG_BLOCK.x1, HWAPYEONG_BLOCK.z0, HWAPYEONG_BLOCK.z1),
  box(JOY_BLOCK.x0, JOY_BLOCK.x1, JOY_BLOCK.z0, JOY_BLOCK.z1),
  // 북쪽 복도 자판기 (북벽, 화장실 옆)
  box(VENDING.x - VENDING.w / 2, VENDING.x + VENDING.w / 2, -HALF_D, -HALF_D + VENDING.d),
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
