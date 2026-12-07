/**
 * B2 시온홀 배치 데이터 — 교회 동선.mp4 (02:37~03:03) 재현.
 *  - 신발을 벗고 들어가는 공간 (입구 우측 칸막이 신발장 + 원목 마루 바닥)
 *  - 앞벽 스크린 2개 · 원목 수납장 · 사인 · 서쪽 사물함 · 동쪽 무지개 블라인드
 */
import type { Box } from '../../../config/church'
import { constrainRectCamera } from '../b2/roomKit'

export const HALF_W = 8.5
export const HALF_D = 7.0
export const FLOOR = { x: 0, z: 0, w: HALF_W * 2, d: HALF_D * 2 }
export const CEIL = 3.8

export const DOOR = { pair: 'b2-zion', at: [2.0, 5.8] as [number, number], land: [2.0, 3.6] as [number, number], face: Math.PI }
export const SHOE_RACK = { x: 5.4, z: 4.6, w: 2.6, h: 2.05, d: 0.52 }

/** 테이블 없이 원목 마루 바닥 방석에 둥글게 둘러앉는 소그룹 자리 */
const circleSeats = (cx: number, cz: number, r: number, count: number, offset = 0.25): [number, number][] =>
  Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2 + offset
    return [+(cx + Math.sin(a) * r).toFixed(2), +(cz + Math.cos(a) * r).toFixed(2)]
  })

export const ZION_CIRCLE = {
  x: -1.4,
  z: -0.6,
  r: 1.8,
  seats: circleSeats(-1.4, -0.6, 1.8, 6, 0.35),
}

export const LIGHTS: [number, number, number, number, number][] = [
  [-4.2, 3.4, -3.0, 0.32, 15],
  [4.2, 3.4, -3.0, 0.32, 15],
  [-4.2, 3.4, 3.0, 0.28, 15],
  [4.2, 3.4, 3.0, 0.28, 15],
]

const centered = (x: number, z: number, w: number, d: number): Box => ({
  x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2,
})

export const ZION_OBSTACLES: Box[] = [
  centered(SHOE_RACK.x, SHOE_RACK.z, SHOE_RACK.w, SHOE_RACK.d),
  centered(0.2, 4.9, 1.4, 0.5),
]

export const constrainZionCamera = (cam: { x: number; y: number; z: number }, px: number, pz: number) =>
  constrainRectCamera(cam, px, pz, HALF_W, HALF_D, CEIL)
