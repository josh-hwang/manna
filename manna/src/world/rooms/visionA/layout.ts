/**
 * B2 비전홀A 배치 데이터 — 지하2층 비전홀A.mp4 재현.
 */
import type { Box } from '../../../config/church'
import { constrainRectCamera } from '../b2/roomKit'

export const HALF_W = 8
export const HALF_D = 11
export const FLOOR = { x: 0, z: 0, w: HALF_W * 2, d: HALF_D * 2 }
export const CEIL = 4.0

export const DOOR = { pair: 'b2-vision-a', at: [6.4, 6.0] as [number, number], land: [4.2, 6.0] as [number, number], face: -Math.PI / 2 }
export const PILLAR = { x: 0, z: -1.0, w: 0.9, d: 0.9 }
export const PODIUM = { x: -1.6, z: -9.2 }
export const PIANO = { x: 4.5, z: -9.6 }
export const TABLES: [number, number][] = [
  [-4.0, -5.2], [-4.0, -1.6], [-4.0, 2.0],
  [3.6, -5.2], [3.6, -1.6], [3.6, 2.0],
]
export const LIGHTS: [number, number, number, number, number][] = [
  [-4, 3.6, -5, 0.48, 16],
  [4, 3.6, -5, 0.48, 16],
  [-4, 3.6, 4, 0.46, 16],
  [4, 3.6, 4, 0.46, 16],
]

const box = (x0: number, x1: number, z0: number, z1: number): Box => ({ x0, x1, z0, z1 })
const centered = (x: number, z: number, w: number, d: number) => box(x - w / 2, x + w / 2, z - d / 2, z + d / 2)

export const VISION_A_OBSTACLES: Box[] = [
  centered(PILLAR.x, PILLAR.z, PILLAR.w, PILLAR.d),
  centered(PODIUM.x, PODIUM.z, 0.9, 0.7),
  centered(PIANO.x, PIANO.z, 1.6, 0.8),
  ...TABLES.map(([x, z]) => centered(x, z, 2.0, 0.7)),
]

export const constrainVisionACamera = (cam: { x: number; y: number; z: number }, px: number, pz: number) =>
  constrainRectCamera(cam, px, pz, HALF_W, HALF_D, CEIL)
