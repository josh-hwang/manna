/**
 * 사랑홀 2층·3층 발코니 (사용자 영상 IMG_7576) — 순수 데이터. 좌표는 사랑홀 x·z, 높이는 발코니 판 윗면(사랑홀 y 6) 기준.
 * 앞(강단 쪽, 낮은 z)에서 뒤로 갈수록 계단식으로 올라간다:
 *   2층 — 짙은 갈색 장의자 줄 RAKE (뒤 발코니는 앞 난간 곡선 zf 에서, 옆 발코니는 z RAKE.z0 부터)
 *   가로 통로 CROSS (큰 베이지 돌기둥 둘)
 *   3층 — 나무 단 위 주황 쿠션 의자 줄 UPPER
 *   맨 뒤 통로 BACK (회색 벽 + 접이식 의자 줄 + 비상구 문)
 * 2층 로비에서는 2층 가로 통로 양끝 옆벽 출입구 계단(SIDE_EXIT)으로 드나든다 (뒤 모서리 나무 계단실은 사용자 요청으로 없앴다).
 * three 없이 테스트한다.
 */
import { zf } from './layout'

/** 발코니 판 윗면 (사랑홀 좌표 y) */
export const SLAB_Y = 6
/** 뒤 벽 안쪽 z */
export const WALL_Z = 31.9

/** 2층 장의자 단: 첫 단 z0, 한 단 깊이 d · 높이 rise, 단 수 */
export const RAKE = { z0: 12.5, d: 1.05, rise: 0.3, rows: 10 }
/** 가로 통로 (2층 맨 위) */
export const CROSS = { z0: RAKE.z0 + RAKE.d * RAKE.rows, z1: RAKE.z0 + RAKE.d * RAKE.rows + 2, y: RAKE.rise * RAKE.rows }
/** 3층 나무 단 (주황 의자) */
export const UPPER = { z0: CROSS.z1, d: 1.2, rise: 0.4, rows: 3 }
/** 맨 뒤 통로 */
export const BACK = { z0: UPPER.z0 + UPPER.d * UPPER.rows, y: CROSS.y + UPPER.rise * (UPPER.rows + 1) }
/** 3층으로 치는 곳 (HUD 3F): 3층 단 + 맨 뒤 통로 */
export const UPPER_FLOOR_Z = UPPER.z0

/**
 * 2층 가로 통로 양끝 옆벽 출입구 (사용자 요청): 옆벽(|x| x0) 너머 홈으로 steps 단 내려가 끝 문 → 2층 사랑홀 로비.
 * 폭 w (z 가운데 z), 바닥 끝 |x| x1 (문이 달린 벽).
 */
export const SIDE_EXIT = { z: (CROSS.z0 + CROSS.z1) / 2, w: 1.6, x0: 23.9, steps: 6, run: 0.35, rise: 0.35, x1: 26.3 }
export const inSideExit = (x: number, z: number) =>
  Math.abs(x) > SIDE_EXIT.x0 && Math.abs(x) <= SIDE_EXIT.x1 && Math.abs(z - SIDE_EXIT.z) <= SIDE_EXIT.w / 2

/** 서 있는 곳 높이 (발코니 판 기준) */
export function balconyY(x: number, z: number): number {
  if (inSideExit(x, z)) {
    const k = Math.min(SIDE_EXIT.steps, Math.ceil((Math.abs(x) - SIDE_EXIT.x0) / SIDE_EXIT.run))
    return CROSS.y - k * SIDE_EXIT.rise
  }
  if (z < RAKE.z0) return 0
  if (z < CROSS.z0) return Math.floor((z - RAKE.z0) / RAKE.d) * RAKE.rise
  if (z < CROSS.z1) return CROSS.y
  if (z < BACK.z0) return CROSS.y + (Math.floor((z - UPPER.z0) / UPPER.d) + 1) * UPPER.rise
  return BACK.y
}

/** 앞 난간 (뒤 발코니는 곡선 zf, 옆 발코니 |x|>19 는 없음) */
export const frontZ = (x: number) => (Math.abs(x) <= 19 ? zf(x) : -Infinity)

/** 장의자·의자 묶음 x 범위 (사이가 통로: ±7.5 · ±15.5 · 옆 발코니 안쪽 ±19.95 — 흰 계단 꼭대기에서 가로 통로까지 걸어간다) */
export const SEAT_SPANS: [number, number][] = [
  [-23.2, -21.0], [-18.9, -16.2], [-14.8, -8.2], [-6.8, 6.8], [8.2, 14.8], [16.2, 18.9], [21.0, 23.2],
]
/** 통로 가운데 x (통로 계단 디딤판 그림) */
export const AISLE_X = [-15.5, -7.5, 7.5, 15.5]

/** 앞 난간에서 이만큼 뒤부터 의자를 놓는다 */
const FRONT_GAP = 0.6
/** z 줄이 앞 난간 곡선보다 뒤인 x 범위로 자른다 (앞 난간 곡선 안쪽은 1층 위 뚫린 곳) */
function clipToFront(x0: number, x1: number, z: number): [number, number] | null {
  if (Math.abs(x0) > 19 && Math.abs(x1) > 19 && Math.sign(x0) === Math.sign(x1)) return [x0, x1]
  const k = 40 - (z - FRONT_GAP)
  const lim = 784 - k * k
  if (lim <= 0) return null
  const xm = Math.sqrt(lim)
  const a = Math.max(x0, -xm), b = Math.min(x1, xm)
  return b - a >= 1.2 ? [a, b] : null
}

export interface SeatRow {
  /** 한 줄 묶음 x0..x1, 앞 z (단 앞선), 단 깊이, 단 윗면 높이, 장의자/주황 의자 */
  x0: number; x1: number; z: number; d: number; y: number; kind: 'pew' | 'chair'
}
/** 2층 장의자 줄 + 3층 주황 의자 줄 */
export const SEAT_ROWS: SeatRow[] = [
  ...Array.from({ length: RAKE.rows }, (_, k) => {
    const z = RAKE.z0 + k * RAKE.d
    return SEAT_SPANS.map((s) => {
      const c = clipToFront(s[0], s[1], z)
      return c && { x0: c[0], x1: c[1], z, d: RAKE.d, y: k * RAKE.rise, kind: 'pew' as const }
    })
  }).flat(),
  ...Array.from({ length: UPPER.rows }, (_, k) => {
    const z = UPPER.z0 + k * UPPER.d
    return SEAT_SPANS.map((s) => ({ x0: s[0], x1: s[1], z, d: UPPER.d, y: CROSS.y + (k + 1) * UPPER.rise, kind: 'chair' as const }))
  }).flat(),
].filter((r): r is SeatRow => !!r)

/** 장의자 자리 (단 앞선에서 등받이까지): 앉는 판 z+0.25..z+d-0.1 */
export const seatBox = (r: SeatRow) => ({ x0: r.x0, x1: r.x1, z0: r.z + 0.3, z1: r.z + r.d - 0.08 })

/** 가로 통로 큰 베이지 돌기둥 — 사용자 요청으로 없앴다 */
export const STONE_COLUMNS: [number, number][] = []
export const STONE_COLUMN_R = 0.8
/** 맨 뒤 통로 비상구 문 x (초록 표시, 지금은 보이기만) */
export const EXIT_X = [-6, 6]
/** 맨 뒤 회색 벽 앞 접이식 의자 줄 (|x| < 이 값, 비상구 문 앞은 비운다) */
export const FOLDING_X = 14.6
/** 천장에 매단 TV (발코니 사람들을 본다) */
export const HANGING_TVS: [number, number][] = [[-8.5, 15], [8.5, 15]]
