/**
 * 지상주차장 주차칸 · 귀여운 자동차 (소정 작업, 사용자 요청 '지상 주차장에 귀여운 자동차들 추가해줘 주차선들도').
 * 좌표는 rooms/outside 와 같다: x 서(-)↔동(+), z 북(-)↔남(+). 주차장 z 41(돌계단 아래)~100(큰 길).
 * 계단 아래(도착 자리)·라바콘 줄·서점 문 앞·관리 부스 길은 비운다. 순수 데이터라 three 없이 테스트한다.
 */
import type { Box } from '../../../../../config/church'

/** 주차칸 한 칸 폭(x) · 길이(z) */
export const STALL = { w: 2.6, l: 5.2 }
/** 주차칸 줄: x 시작 · 칸 수 · 줄 가운데 z · 차 앞이 보는 쪽 (1 = 남, -1 = 북 — 통로 쪽) */
export interface StallRow { x0: number; n: number; z: number; face: 1 | -1 }
export const STALL_ROWS: StallRow[] = [
  // 서쪽 (라바콘 줄 x -48 너머): 두 줄씩 등을 맞댄다
  { x0: -92, n: 13, z: 56, face: -1 },
  { x0: -92, n: 13, z: 61.2, face: 1 },
  { x0: -92, n: 13, z: 74, face: -1 },
  { x0: -92, n: 13, z: 79.2, face: 1 },
  // 가운데 (계단 아래 도착 자리 남쪽, 관리 부스 길 서쪽)
  { x0: -42, n: 12, z: 66, face: -1 },
  { x0: -42, n: 12, z: 71.2, face: 1 },
  { x0: -42, n: 12, z: 82, face: -1 },
  // 동쪽 (서점 앞 길 남쪽)
  { x0: 18, n: 14, z: 70, face: -1 },
  { x0: 18, n: 14, z: 75.2, face: 1 },
]
export const stallCenter = (r: StallRow, i: number): [number, number] => [r.x0 + STALL.w * (i + 0.5), r.z]

/** 차 모양: 몸통 · 둥근 지붕 · 바퀴 (작고 동글동글) */
export const CAR_SHAPE = { w: 1.8, l: 3.6, bodyH: 0.75, lift: 0.28, roofR: 0.95, wheelR: 0.34 }
/** 귀여운 파스텔 색 (palette 키) */
export const CAR_COLORS = ['carPink', 'carLemon', 'carMint', 'carLilac', 'carPeach', 'carBaby', 'carSky', 'carOrange'] as const
export interface ParkedCar { x: number; z: number; face: 1 | -1; color: (typeof CAR_COLORS)[number] }

/** 칸마다 차를 둘지 (빈 칸도 섞어 실제 주차장처럼) — 고정된 무늬라 매번 같다 */
const filled = (row: number, i: number) => ((row * 7 + i * 5 + (i * i) % 3) % 10) < 7
export const PARKED_CARS: ParkedCar[] = STALL_ROWS.flatMap((r, ri) =>
  Array.from({ length: r.n }, (_, i) => i).filter((i) => filled(ri, i)).map((i): ParkedCar => {
    const [x, z] = stallCenter(r, i)
    return { x, z, face: r.face, color: CAR_COLORS[(ri * 3 + i) % CAR_COLORS.length] }
  }))

/** 주차선: [x0, z0, x1, z1] 흰 선 (칸 사이 세로 선 + 줄 뒤 가로 선) */
export const PARK_LINES: [number, number, number, number][] = STALL_ROWS.flatMap((r) => {
  const z0 = r.z - STALL.l / 2, z1 = r.z + STALL.l / 2
  const back = r.face === 1 ? z0 : z1
  return [
    ...Array.from({ length: r.n + 1 }, (_, i): [number, number, number, number] => [r.x0 + i * STALL.w, z0, r.x0 + i * STALL.w, z1]),
    [r.x0, back, r.x0 + r.n * STALL.w, back] as [number, number, number, number],
  ]
})
export const LINE_W = 0.14

/** 노란 셔틀버스 2대 (사용자 요청): 계단 왼쪽 돌 건물 남쪽 벽 앞, 벽과 나란히 (길이는 x 방향), 앞은 동쪽(계단 쪽) */
export const SHUTTLE = { l: 7.4, w: 2.4, h: 2.7, lift: 0.35, wheelR: 0.48 }
export const SHUTTLES: [number, number][] = [[-79, 47.2], [-88.5, 47.2]]

export const PARKED_OBSTACLES: Box[] = [
  ...PARKED_CARS.map(({ x, z }) => ({ x0: x - CAR_SHAPE.w / 2, x1: x + CAR_SHAPE.w / 2, z0: z - CAR_SHAPE.l / 2, z1: z + CAR_SHAPE.l / 2 })),
  ...SHUTTLES.map(([x, z]) => ({ x0: x - SHUTTLE.l / 2, x1: x + SHUTTLE.l / 2, z0: z - SHUTTLE.w / 2, z1: z + SHUTTLE.w / 2 })),
]
