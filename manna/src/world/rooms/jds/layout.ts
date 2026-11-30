/**
 * B2 JDS홀 배치 데이터 — 교회 동선.mp4 (04:20~04:50) 재현.
 *  - 홀 기준 뒤쪽(남쪽 벽)에 출입문 2개 ('b2-jds-1', 'b2-jds-2')
 *  - 하단 짙은 원목 마감 사각 기둥 2 · 앞면 원목 판넬 강단/스크린 · 모임 식탁/의자
 */
import type { Box } from '../../../config/church'
import { constrainRectCamera } from '../b2/roomKit'

export const HALF_W = 11.0
export const HALF_D = 9.0
export const FLOOR = { x: 0, z: 0, w: HALF_W * 2, d: HALF_D * 2 }
export const CEIL = 4.2

export const DOORS = [
  { pair: 'b2-jds-1', at: [-4.2, 7.6] as [number, number], land: [-4.2, 5.2] as [number, number], face: Math.PI },
  { pair: 'b2-jds-2', at: [4.2, 7.6] as [number, number], land: [4.2, 5.2] as [number, number], face: Math.PI },
]
export const PILLARS: [number, number][] = [[-5.2, -1.8], [5.2, -1.8]]
export const PODIUM = { x: 0, z: -7.5 }

export interface JdsTable { x: number; z: number; seats: [number, number][] }
export const TABLE_SIZE = { w: 2.0, d: 0.85, h: 0.74 }
const makeTable = (x: number, z: number): JdsTable => ({
  x,
  z,
  seats: [
    [x - 0.55, z - 0.78],
    [x + 0.55, z - 0.78],
    [x - 0.55, z + 0.78],
    [x + 0.55, z + 0.78],
  ],
})
export const JDS_TABLES: JdsTable[] = [
  makeTable(-6.2, -4.6),
  makeTable(0, -4.6),
  makeTable(6.2, -4.6),
  makeTable(-6.2, 1.4),
  makeTable(0, 1.4),
  makeTable(6.2, 1.4),
]

export const LIGHTS: [number, number, number, number, number][] = [
  [-6, 3.8, -4, 0.3, 16],
  [6, 3.8, -4, 0.3, 16],
  [-6, 3.8, 4, 0.28, 16],
  [6, 3.8, 4, 0.28, 16],
  [0, 3.8, 0, 0.3, 18],
]

const box = (x0: number, x1: number, z0: number, z1: number): Box => ({ x0, x1, z0, z1 })
const centered = (x: number, z: number, w: number, d: number) => box(x - w / 2, x + w / 2, z - d / 2, z + d / 2)

export const JDS_OBSTACLES: Box[] = [
  box(-4.0, 4.0, -9.0, -7.2),
  ...PILLARS.map(([x, z]) => centered(x, z, 0.95, 0.95)),
  ...JDS_TABLES.map((t) => centered(t.x, t.z, TABLE_SIZE.w, TABLE_SIZE.d)),
]

export const constrainJdsCamera = (cam: { x: number; y: number; z: number }, px: number, pz: number) =>
  constrainRectCamera(cam, px, pz, HALF_W, HALF_D, CEIL)
