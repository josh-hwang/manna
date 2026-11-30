/**
 * B2주차장 배치 데이터 — 지하2층 도면도.png + 10. 지하 2층 주차장...mp4 재현.
 */
import type { Box } from '../../../config/church'
import { PALETTE as P } from '../../palette'
import { constrainRectCamera } from '../b2/roomKit'

export const HALF_W = 17
export const HALF_D = 13
export const FLOOR = { x: 0, z: 0, w: HALF_W * 2, d: HALF_D * 2 }
export const CEIL = 4.2

export const DOOR = { pair: 'b2-parking', at: [0, -11.4] as [number, number], land: [0, -9.2] as [number, number], face: 0 }
export const DOOR_S = { pair: 'b2-parking-s', at: [-15.7, 2.5] as [number, number], land: [-13.0, 2.5] as [number, number], face: Math.PI / 2 }
export const PILLARS: [number, number][] = [
  [-9, -4], [9, -4],
  [-9, 4], [9, 4],
]
export const CARS: { x: number; z: number; ry: number; color: string }[] = [
  { x: -12.5, z: 9.5, ry: Math.PI, color: P.carSilver },
  { x: -6.5, z: 9.5, ry: Math.PI, color: P.carNavy },
  { x: 6.5, z: 9.5, ry: Math.PI, color: P.carBeige },
  { x: 12.5, z: 9.5, ry: Math.PI, color: P.carGrey },
  { x: -13.5, z: -8.5, ry: Math.PI / 2, color: P.carRed },
  { x: 13.5, z: -8.5, ry: -Math.PI / 2, color: P.carMint },
]
export const LIGHTS: [number, number, number, number, number][] = [
  [-9, 3.8, -5, 0.46, 20],
  [9, 3.8, -5, 0.46, 20],
  [-9, 3.8, 5, 0.46, 20],
  [9, 3.8, 5, 0.46, 20],
  [0, 3.8, 0, 0.4, 22],
]

const centered = (x: number, z: number, w: number, d: number): Box => ({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 })

export const B2_PARKING_OBSTACLES: Box[] = [
  ...PILLARS.map(([x, z]) => centered(x, z, 1.0, 1.0)),
  ...CARS.map((c) => centered(c.x, c.z, c.ry === Math.PI ? 2.1 : 4.5, c.ry === Math.PI ? 4.5 : 2.1)),
]

export const constrainB2ParkingCamera = (cam: { x: number; y: number; z: number }, px: number, pz: number) =>
  constrainRectCamera(cam, px, pz, HALF_W, HALF_D, CEIL)
