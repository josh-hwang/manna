/**
 * B2 충성홀(유치부) 배치 데이터 — 교회 동선.mp4 (03:04~03:40) 재현.
 *  - 신발을 벗고 들어가는 공간 (유치2부 7세 표지 칸막이 신발장 + 연한 민트/회록 안전 바닥)
 *  - 유치부 예배 무대(원목 단 · 일러스트 배경벽) + 천장 풍선 다발 + 서쪽 긴 사물함 줄
 */
import type { Box } from '../../../config/church'
import { constrainRectCamera } from '../b2/roomKit'

export const HALF_W = 8.0
export const HALF_D = 10.5
export const FLOOR = { x: 0, z: 0, w: HALF_W * 2, d: HALF_D * 2 }
export const CEIL = 4.0

export const DOOR = { pair: 'b2-chungseong', at: [6.8, 7.2] as [number, number], land: [4.6, 7.2] as [number, number], face: -Math.PI / 2 }
export const SHOE_RACK = { x: 4.5, z: 3.8, w: 0.54, h: 1.55, d: 3.6 }
export const STAGE = { x0: -7.6, x1: 4.0, z0: -10.5, z1: -7.8, h: 0.28 }
export const PILLAR = { x: -2.0, z: 2.2, w: 0.85, d: 0.85 }

/** 파란 테이프 안쪽 바닥 방석에 둥글게 둘러앉는 자리 (테이블 없음) */
const circleSeats = (cx: number, cz: number, r: number, count: number, offset = 0): [number, number][] =>
  Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2 + offset
    return [+(cx + Math.sin(a) * r).toFixed(2), +(cz + Math.cos(a) * r).toFixed(2)]
  })

export const CHUNGSEONG_CIRCLE = {
  x: -1.6,
  z: -2.2,
  r: 1.75,
  seats: circleSeats(-1.6, -2.2, 1.75, 6, 0.25),
}

export const BALLOON_CLUSTERS: [number, number, number][] = [
  [-4.2, 3.25, -6.0],
  [0.5, 3.3, -5.8],
  [4.4, 3.25, -4.8],
  [-4.0, 3.25, -1.5],
  [1.2, 3.3, -1.0],
  [-3.8, 3.25, 3.2],
  [1.5, 3.3, 3.5],
]

export const LIGHTS: [number, number, number, number, number][] = [
  [-4, 3.6, -5, 0.32, 16],
  [4, 3.6, -5, 0.32, 16],
  [-4, 3.6, 3, 0.28, 16],
  [4, 3.6, 5, 0.28, 16],
]

const box = (x0: number, x1: number, z0: number, z1: number): Box => ({ x0, x1, z0, z1 })
const centered = (x: number, z: number, w: number, d: number) => box(x - w / 2, x + w / 2, z - d / 2, z + d / 2)

export const CHUNGSEONG_OBSTACLES: Box[] = [
  { ...box(STAGE.x0, STAGE.x1, STAGE.z0, STAGE.z1), top: STAGE.h }, // 유치부 무대: 걸어서·점프로 올라선다
  centered(SHOE_RACK.x, SHOE_RACK.z, SHOE_RACK.w, SHOE_RACK.d),
  centered(PILLAR.x, PILLAR.z, PILLAR.w, PILLAR.d),
]

export const constrainChungseongCamera = (cam: { x: number; y: number; z: number }, px: number, pz: number) =>
  constrainRectCamera(cam, px, pz, HALF_W, HALF_D, CEIL)
