/**
 * B2 드림홀 배치 데이터 — 지하2층 도면도 + 드림홀.mp4 재현.
 * B1 원형커피숍 바로 아래(원 중심 0,0, 반지름 15) 원형 다목적 홀.
 * 동쪽(+x) 원목 강단(대·소 강대상 2 · 스탠드 · 화이트보드 · 원목 캐비닛) + 강단 왼쪽 바닥 검은 그랜드피아노,
 * 둘레 크림 원기둥(전면 검은 TV 2 + 천장 스피커 + 빔프로젝터 + 파란 LED 벽시계)과 긴 흰 커튼,
 * 천장 가운데 육각·다이아몬드 우물 격자 빛 천장 + 원형 트랙 조명,
 * 바닥은 짙은 원목 마루 + 원탁 10개(40석 회전 의자) + 흰 주름 다과 테이블.
 * 순수 데이터라 three 없이 테스트한다.
 */
import type { Box } from '../../../config/church'

export const FLOOR_R = 15
export const FLOOR = { x: 0, z: 0, w: FLOOR_R * 2, d: FLOOR_R * 2 }
export const CEIL = { out: 4.3, inner: 4.78 }

const rad = (deg: number) => (deg * Math.PI) / 180
export function polar(bearing: number, r: number): [number, number] {
  return [r * Math.sin(rad(bearing)), -r * Math.cos(rad(bearing))]
}

/** 출입문 (모두 B2 로비·식당 복도 b2 와 pair) */
export interface DreamDoor { pair: string; at: [number, number]; land: [number, number]; face: number; wallBearing: number }
export const DOORS: DreamDoor[] = [
  { pair: 'dream-w', at: [-13.7, 0], land: [-11.5, 0], face: Math.PI / 2, wallBearing: 270 },
  { pair: 'dream-n', at: [0, -13.7], land: [0, -11.5], face: 0, wallBearing: 0 },
  { pair: 'dream-s', at: [0, 13.7], land: [0, 11.5], face: Math.PI, wallBearing: 180 },
]

/** 동쪽 강단 (원목 단 + 앞 계단 + 강대상 2) · 그랜드피아노(강단 왼쪽 바닥 y=0) */
export const STAGE = { x0: 10.6, x1: 14.9, z0: -4.2, z1: 4.2, h: 0.48 }
export const STAGE_STEP = { x0: 10.0, x1: 10.6, z0: -2.6, z1: 2.6, h: 0.24 }
export const PODIUMS: { x: number; z: number; scale: number }[] = [
  { x: 11.3, z: -0.5, scale: 1.0 },
  { x: 11.3, z: 0.72, scale: 0.76 },
]
export const PIANO = { x: 10.4, z: -5.9 }

/** 천장 매달린 스피커 · 빔프로젝터 · 기둥 전면 검은 TV */
export const SPEAKERS: [number, number][] = [[9.8, -5.2], [9.8, 5.2]]
export const PROJECTOR = { x: 8.2, y: 3.92, z: 0.4 }
export const TVS: { bearing: number; r: number }[] = [
  { bearing: 55, r: 10.05 },
  { bearing: 125, r: 10.05 },
]

/** 둘레 크림 원기둥 (강단·출입문을 피한 고리) */
export const PILLAR_R = 0.42
export const PILLAR_RING = 10.6
export const PILLAR_BEARINGS = [24, 55, 125, 156, 204, 236, 296, 336]
export const PILLARS: [number, number][] = PILLAR_BEARINGS.map((b) => polar(b, PILLAR_RING))

/** 남서쪽 흰 주름 천 덮은 다과/안내 테이블 (드림홀.mp4 frame_05) */
export const BUFFET_TABLE = { x: -8.1, z: 9.6, w: 2.4, d: 0.9, h: 0.82, ry: 0.7 }

/** 둥근 원목 테이블 10개 + 회색 회전 의자 40석 (센터 1 + 안쪽 5 + 바깥 4) */
export const TABLE_R = 0.62
export const TABLE_H = 0.74
export const SEAT_DIST = 1.04
export interface DreamTable { x: number; z: number; seats: [number, number][] }
function roundSeats(x: number, z: number, rotDeg: number): [number, number][] {
  return [0, 90, 180, 270].map((d) => {
    const a = rad(d + rotDeg)
    return [Math.round((x + SEAT_DIST * Math.sin(a)) * 100) / 100, Math.round((z + SEAT_DIST * Math.cos(a)) * 100) / 100]
  })
}
const ringTable = (bearing: number, r: number, rotDeg: number): DreamTable => {
  const [rx, rz] = polar(bearing, r)
  const x = Math.round(rx * 100) / 100
  const z = Math.round(rz * 100) / 100
  return { x, z, seats: roundSeats(x, z, rotDeg) }
}
export const DREAM_TABLES: DreamTable[] = [
  { x: 0, z: 0, seats: roundSeats(0, 0, 8) },
  ...[18, 90, 162, 234, 306].map((b, i) => ringTable(b, 3.8, (i % 3 - 1) * 10)),
  ...[190, 240, 300, 350].map((b, i) => ringTable(b, 7.6, (i % 2) * 14 - 7)),
]

/** 점광원 [x, y, z, 세기, 거리] — 5개 (<= 6) */
export const DREAM_LIGHTS: [number, number, number, number, number][] = [
  [0, 4.2, 0, 0.5, 22],
  [8.5, 4.0, 0, 0.52, 16],
  [-8.0, 3.9, 0, 0.42, 16],
  [0, 3.9, -8.5, 0.42, 16],
  [0, 3.9, 8.5, 0.42, 16],
]

const box = (x0: number, x1: number, z0: number, z1: number): Box => ({ x0, x1, z0, z1 })
const centered = (x: number, z: number, w: number, d: number) => box(x - w / 2, x + w / 2, z - d / 2, z + d / 2)

export const DREAM_OBSTACLES: Box[] = [
  // 강단·앞 계단: 낮아서 걸어서도 올라선다 (계단 0.24 → 강단 0.48)
  { ...box(STAGE.x0, STAGE.x1, STAGE.z0, STAGE.z1), top: STAGE.h },
  { ...box(STAGE_STEP.x0, STAGE_STEP.x1, STAGE_STEP.z0, STAGE_STEP.z1), top: STAGE_STEP.h },
  centered(PIANO.x, PIANO.z, 1.8, 2.0),
  ...PILLARS.map(([x, z]) => centered(x, z, PILLAR_R * 2, PILLAR_R * 2)),
  ...DREAM_TABLES.map((t) => centered(t.x, t.z, TABLE_R * 2, TABLE_R * 2)),
  centered(BUFFET_TABLE.x, BUFFET_TABLE.z, 2.2, 2.2),
]

export function constrainDreamCamera(cam: { x: number; y: number; z: number }, px: number, pz: number) {
  const max = FLOOR_R - 0.4
  const r = Math.hypot(cam.x, cam.z)
  if (r > max) {
    const h0 = Math.hypot(cam.x - px, cam.z - pz)
    cam.x *= max / r
    cam.z *= max / r
    const h1 = Math.hypot(cam.x - px, cam.z - pz)
    if (h1 < h0) cam.y += (h0 - h1) * 0.6
  }
  cam.y = Math.max(0.8, Math.min(CEIL.out - 0.35, cam.y))
}
