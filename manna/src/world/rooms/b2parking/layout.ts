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

/** 주차칸 한 칸 크기(폭·깊이) 및 주차선 두께 */
export const STALL = { w: 2.8, l: 5.0 }
export const LINE_W = 0.12

export interface ParkingBay { x: number; z: number; ry: number }

interface BayRow {
  x0: number
  z0: number
  n: number
  axis: 'x' | 'z'
  ry: number
}

/**
 * 북/남 출입구와 기둥 통로를 비운 구역별 주차 줄:
 * - 북쪽 벽 좌/우(4칸씩, 통로(+z)를 향함)
 * - 남쪽 벽 좌/우(4칸씩, 통로(-z)를 향함)
 * - 동쪽 벽 중앙(2칸, 서쪽 통로(-x)를 향함)
 */
const BAY_ROWS: BayRow[] = [
  { x0: -15.4, z0: -9.8, n: 4, axis: 'x', ry: 0 },
  { x0: 4.2, z0: -9.8, n: 4, axis: 'x', ry: 0 },
  { x0: -15.4, z0: 9.8, n: 4, axis: 'x', ry: Math.PI },
  { x0: 4.2, z0: 9.8, n: 4, axis: 'x', ry: Math.PI },
  { x0: 13.9, z0: -2.8, n: 2, axis: 'z', ry: -Math.PI / 2 },
]

export const BAYS: ParkingBay[] = BAY_ROWS.flatMap((row) =>
  Array.from({ length: row.n }, (_, i) =>
    row.axis === 'x'
      ? { x: row.x0 + STALL.w * (i + 0.5), z: row.z0, ry: row.ry }
      : { x: row.x0, z: row.z0 + STALL.w * (i + 0.5), ry: row.ry },
  ),
)

/** 흰 주차선 [x0, z0, x1, z1] (칸 구분선 + 뒤쪽 마감선) */
export const PARK_LINES: [number, number, number, number][] = BAY_ROWS.flatMap((row) => {
  const halfL = STALL.l / 2
  const halfLine = LINE_W / 2
  if (row.axis === 'x') {
    const zMin = row.z0 - halfL, zMax = row.z0 + halfL
    const backZ = row.ry === 0 ? zMin : zMax
    return [
      ...Array.from({ length: row.n + 1 }, (_, i): [number, number, number, number] => [
        row.x0 + i * STALL.w, zMin, row.x0 + i * STALL.w, zMax,
      ]),
      [row.x0 - halfLine, backZ, row.x0 + row.n * STALL.w + halfLine, backZ] as [number, number, number, number],
    ]
  }
  const xMin = row.x0 - halfL, xMax = row.x0 + halfL
  const backX = xMax
  return [
    ...Array.from({ length: row.n + 1 }, (_, i): [number, number, number, number] => [
      xMin, row.z0 + i * STALL.w, xMax, row.z0 + i * STALL.w,
    ]),
    [backX, row.z0 - halfLine, backX, row.z0 + row.n * STALL.w + halfLine] as [number, number, number, number],
  ]
})

/** 각 주차칸 뒤쪽 카스토퍼(차량 멈춤대) 좌표·방향 */
export const WHEEL_STOPS: { x: number; z: number; ry: number }[] = BAYS.map((b) => ({
  x: b.x - Math.sin(b.ry) * 1.4,
  z: b.z - Math.cos(b.ry) * 1.4,
  ry: b.ry,
}))

/** 주차칸(BAYS) 인덱스에 맞춰 선 중앙에 반듯하게 주차된 차량들 (일부 빈칸 유지) */
const CAR_SLOTS: { bayIndex: number; color: string }[] = [
  // 북서쪽 (0..3)
  { bayIndex: 0, color: P.carPink },
  { bayIndex: 2, color: P.carSky },
  { bayIndex: 3, color: P.carMint },
  // 북동쪽 (4..7)
  { bayIndex: 4, color: P.carLemon },
  { bayIndex: 6, color: P.carLilac },
  // 남서쪽 (8..11)
  { bayIndex: 8, color: P.carOrange },
  { bayIndex: 9, color: P.carSky },
  { bayIndex: 11, color: P.carPeach },
  // 남동쪽 (12..15)
  { bayIndex: 13, color: P.carBaby },
  { bayIndex: 15, color: P.carPink },
  // 동쪽 벽 (16..17)
  { bayIndex: 16, color: P.carMint },
]

export const CARS: { x: number; z: number; ry: number; color: string }[] = CAR_SLOTS.map(({ bayIndex, color }) => {
  const b = BAYS[bayIndex]
  return { x: b.x, z: b.z, ry: b.ry, color }
})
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
  ...CARS.map((c) => {
    const alongZ = Math.abs(Math.cos(c.ry)) > 0.5
    return centered(c.x, c.z, alongZ ? 2.0 : 4.0, alongZ ? 4.0 : 2.0)
  }),
]

export const constrainB2ParkingCamera = (cam: { x: number; y: number; z: number }, px: number, pz: number) =>
  constrainRectCamera(cam, px, pz, HALF_W, HALF_D, CEIL)
