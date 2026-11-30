/**
 * B2 트리니티 학생식당 배치 데이터 — 원형카페에서 지하2층으로 내려가는 계단 및 식당.mp4 (00:44~) 재현.
 *  - 서쪽 입구(door pair 'b2-trinity'): 오크 프레임 불투명 가로 띠 유리벽 + 오렌지 사인 + 목문
 *  - 4인×2 짝 긴 크림 상판 사각 식탁 + 카멜/베이지 천 크롬 의자
 *  - 중앙 천장 원목 보 + 접이식 아코디언 칸막이(북쪽 수납), 뒤쪽 '일대일 상담센터' 배너 · 스탠드 에어컨
 *  - 오른쪽(남쪽) 벽 정수기 · 전자레인지 2대 테이블 · 블라인드 창 5곳
 * 순수 데이터라 three 없이 테스트한다.
 */
import type { Box } from '../../../config/church'
import { constrainRectCamera } from '../b2/roomKit'

export const HALF_W = 11.5
export const HALF_D = 9.5
export const FLOOR = { x: 0, z: 0, w: HALF_W * 2, d: HALF_D * 2 }
export const CEIL = 3.8

export const DOOR = {
  pair: 'b2-trinity',
  at: [-10.0, 0] as [number, number],
  land: [-7.8, 0] as [number, number],
  face: Math.PI / 2,
}

export const PARTITION_X = 1.5

export interface TrinityTable {
  x: number
  z: number
  w: number
  d: number
  seats: [number, number][]
}
export const TABLE_SIZE = { w: 2.6, d: 0.9, h: 0.74 }
const makeTable = (x: number, z: number): TrinityTable => ({
  x,
  z,
  w: TABLE_SIZE.w,
  d: TABLE_SIZE.d,
  seats: [
    [x - 0.65, z - 0.84],
    [x + 0.65, z - 0.84],
    [x - 0.65, z + 0.84],
    [x + 0.65, z + 0.84],
  ],
})

export const TRINITY_TABLES: TrinityTable[] = [
  makeTable(-4.2, -5.8),
  makeTable(-4.2, -2.6),
  makeTable(-4.2, 2.6),
  makeTable(-4.2, 5.8),
  makeTable(4.2, -5.8),
  makeTable(4.2, -2.6),
  makeTable(4.2, 2.6),
  makeTable(4.2, 5.8),
  makeTable(8.0, -4.4),
  makeTable(8.0, 4.4),
]

export const WATER_DISPENSER: [number, number] = [-1.6, 8.95]
export const MICROWAVE_TABLE = { x: 0.5, z: 8.95, w: 2.0, d: 0.75, h: 0.74 }
export const FLOOR_AC: [number, number] = [11.0, 0]
export const PARTITION_STACK = { x: PARTITION_X, z0: -9.5, z1: -8.3 }

/** 점광원 [x, y, z, 세기, 거리] — 5개 (<= 6) */
export const LIGHTS: [number, number, number, number, number][] = [
  [-6.0, 3.4, 0, 0.5, 18],
  [-4.0, 3.4, -5.0, 0.44, 16],
  [-4.0, 3.4, 5.0, 0.44, 16],
  [5.0, 3.4, -3.5, 0.5, 18],
  [5.0, 3.4, 3.5, 0.5, 18],
]

const centered = (x: number, z: number, w: number, d: number): Box => ({
  x0: x - w / 2,
  x1: x + w / 2,
  z0: z - d / 2,
  z1: z + d / 2,
})

export const TRINITY_OBSTACLES: Box[] = [
  ...TRINITY_TABLES.map((t) => centered(t.x, t.z, t.w, t.d)),
  centered(WATER_DISPENSER[0], WATER_DISPENSER[1], 0.55, 0.55),
  centered(MICROWAVE_TABLE.x, MICROWAVE_TABLE.z, MICROWAVE_TABLE.w, MICROWAVE_TABLE.d),
  centered(FLOOR_AC[0], FLOOR_AC[1], 0.65, 0.55),
  { x0: PARTITION_STACK.x - 0.3, x1: PARTITION_STACK.x + 0.3, z0: PARTITION_STACK.z0, z1: PARTITION_STACK.z1 },
]

export const constrainTrinityCamera = (cam: { x: number; y: number; z: number }, px: number, pz: number) =>
  constrainRectCamera(cam, px, pz, HALF_W, HALF_D, CEIL)
