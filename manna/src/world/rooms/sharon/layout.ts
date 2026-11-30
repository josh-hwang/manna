/**
 * B2 샤론홀 배치 데이터 — 지하2층 샤론홀 실내.mp4 재현.
 */
import type { Box } from '../../../config/church'
import { constrainRectCamera } from '../b2/roomKit'

export const HALF_W = 5
export const HALF_D = 6
export const FLOOR = { x: 0, z: 0, w: HALF_W * 2, d: HALF_D * 2 }
export const CEIL = 3.8

export const DOOR = { pair: 'b2-sharon', at: [-3.4, 3.0] as [number, number], land: [-1.2, 3.0] as [number, number], face: Math.PI / 2 }
export const PODIUM = { x: 3.1, z: -5.0 }
export const TABLES: [number, number][] = [
  [-1.8, -2.2], [1.8, -2.2],
  [-1.8, 0.8], [1.8, 0.8],
]
export const LIGHTS: [number, number, number, number, number][] = [
  [-2, 3.4, -2, 0.5, 14],
  [2, 3.4, 2, 0.5, 14],
]

const centered = (x: number, z: number, w: number, d: number): Box => ({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 })

export const SHARON_OBSTACLES: Box[] = [
  centered(PODIUM.x, PODIUM.z, 0.7, 0.55),
  ...TABLES.map(([x, z]) => centered(x, z, 1.8, 0.75)),
]

export const constrainSharonCamera = (cam: { x: number; y: number; z: number }, px: number, pz: number) =>
  constrainRectCamera(cam, px, pz, HALF_W, HALF_D, CEIL)
