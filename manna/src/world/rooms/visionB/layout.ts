/**
 * B2 비전홀B 배치 데이터 — 지하2층 비전홀B.mp4 재현.
 */
import type { Box } from '../../../config/church'
import { constrainRectCamera } from '../b2/roomKit'

export const HALF_W = 8
export const HALF_D = 10
export const FLOOR = { x: 0, z: 0, w: HALF_W * 2, d: HALF_D * 2 }
export const CEIL = 4.0

export const DOOR = { pair: 'b2-vision-b', at: [6.4, 5.0] as [number, number], land: [4.2, 5.0] as [number, number], face: -Math.PI / 2 }
export const CHAIR_ROWS_Z = [-5.0, -3.4, -1.8, -0.2, 1.4]
export const CABINETS = { x0: -7.9, x1: -7.1, z0: -6.0, z1: 6.0 }
export const LIGHTS: [number, number, number, number, number][] = [
  [-4, 3.6, -4, 0.48, 16],
  [4, 3.6, -4, 0.48, 16],
  [-4, 3.6, 4, 0.46, 16],
  [4, 3.6, 4, 0.46, 16],
]

const box = (x0: number, x1: number, z0: number, z1: number): Box => ({ x0, x1, z0, z1 })

export const VISION_B_OBSTACLES: Box[] = [
  box(CABINETS.x0, CABINETS.x1, CABINETS.z0, CABINETS.z1),
  box(-5.2, -1.0, CHAIR_ROWS_Z[0] - 0.35, CHAIR_ROWS_Z[CHAIR_ROWS_Z.length - 1] + 0.35),
  box(1.0, 5.2, CHAIR_ROWS_Z[0] - 0.35, CHAIR_ROWS_Z[CHAIR_ROWS_Z.length - 1] + 0.35),
]

export const constrainVisionBCamera = (cam: { x: number; y: number; z: number }, px: number, pz: number) =>
  constrainRectCamera(cam, px, pz, HALF_W, HALF_D, CEIL)
