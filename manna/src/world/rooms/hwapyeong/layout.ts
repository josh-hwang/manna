/**
 * B1 화평홀 내부 — 사용자가 보낸 화평홀 안 영상 (KakaoTalk_Video_2026-11-19) 재현.
 * 넓은 직사각형 홀: 서쪽(커피숍 쪽) 벽에 낮은 무대 (스크린 2·긴 화이트보드·피아노·강대상·검은 스피커),
 * 회색 접이식 의자 줄이 무대를 본다, (기둥 없음), 천장 가운데 빛 격자 천장, 벽은 아래 나무 띠 + 위 베이지 천 판넬.
 * 동쪽에 수납 카트(접이식 테이블)와 테이블.
 * 로비(foyer)의 화평홀 덩어리 출입문 4개(북 1·동 2·남 1)와 같은 자리 비율로 문을 둔다.
 * 좌표계: x 서(-)=무대 ↔ 동(+)=가운데 복도 쪽, z 북(-) ↔ 남(+), 바닥 y=0. 순수 데이터라 three 없이 테스트한다.
 */
import type { Box } from '../../../config/church'

export const HALF_W = 10
export const HALF_D = 13
export const FLOOR = { x: 0, z: 0, w: HALF_W * 2, d: HALF_D * 2 }
export const CEIL = 4.5
/** 아래 나무 띠 높이 */
export const WAINSCOT = 1.2

/** 무대 (서쪽 벽) */
export const STAGE = { x0: -HALF_W, x1: -7.4, z0: -10, z1: 10, h: 0.4 }
/** 무대 벽 스크린 2 (z 가운데, 폭, 높이, 아래 y) */
export const SCREENS: { z: number; w: number; h: number; y: number }[] = [
  { z: -6.6, w: 3.8, h: 2.2, y: 1.6 },
  { z: 6.6, w: 3.8, h: 2.2, y: 1.6 },
]
export const WHITEBOARD = { z: 0, w: 4.2, h: 0.75, y: 1.5 }
export const PIANO = { x: -8.7, z: -8.4 }
export const PODIUM = { x: -7.9, z: 0 }
/** 매달린 검은 스피커 (x, z) */
export const SPEAKERS: [number, number][] = [[-8.6, -9.6], [-8.6, 9.6]]

/** 나무 원기둥 */
export const COLUMN_R = 0.55
export const COLUMNS: [number, number][] = [] // 사용자 요청: 화평홀 안 기둥 두 개 없앰 (예전 [1,-5], [1,5])

/** 접이식 의자 (무대 = 서쪽을 본다): 줄 x, 한 줄 안 z 간격 */
/** 줄 간격 1.5m · 한 줄 안 0.7m — 좁아 보이지 않게, 줄 사이로 지나갈 수 있게 (사용자 요청) */
export const CHAIR_ROW_GAP = 1.5
export const CHAIR_ROW_X = Array.from({ length: 8 }, (_, i) => -6.4 + i * CHAIR_ROW_GAP)
export const CHAIR_STEP = 0.7
export const CHAIR_SECTIONS: [number, number][] = [[-9, -1], [1, 9]]
export function chairSeats(): [number, number][] {
  const out: [number, number][] = []
  for (const x of CHAIR_ROW_X)
    for (const [z0, z1] of CHAIR_SECTIONS)
      for (let z = z0; z <= z1 + 1e-9; z += CHAIR_STEP)
        if (!COLUMNS.some(([cx, cz]) => Math.abs(x - cx) < 0.9 && Math.abs(z - cz) < 0.9)) out.push([x, Math.round(z * 100) / 100])
  return out
}

/** 동쪽 수납 카트 2대 (쌓인 하얀 접이식 테이블) / 북동 테이블 2개 + 의자 */
export const CARTS: [number, number][] = [[7.6, 10.3], [8.9, 10.3]]
export const CART = { w: 1.2, d: 1.9, h: 1.2 }
export const TABLES: [number, number][] = [[7.0, -9.6], [8.5, -9.6]]
export const TABLE = { w: 1.5, d: 0.75, h: 0.72 }

/** 출입문 (foyer 화평홀 덩어리 문과 pair). at 문 지점, land 들어와 서는 곳, face 보는 방향 */
export interface HallDoor { pair: string; at: [number, number]; land: [number, number]; face: number; wall: 'n' | 'e' | 's' }
export const DOORS: HallDoor[] = [
  { pair: 'hp-n', wall: 'n', at: [3.1, -12.3], land: [3.1, -10.3], face: 0 },
  { pair: 'hp-e1', wall: 'e', at: [9.3, -7], land: [7.3, -7], face: -Math.PI / 2 },
  { pair: 'hp-e2', wall: 'e', at: [9.3, 7.2], land: [7.3, 7.2], face: -Math.PI / 2 },
  { pair: 'hp-s', wall: 's', at: [3.1, 12.3], land: [3.1, 10.3], face: Math.PI },
]

/** 가운데 빛 격자 천장 (x0..x1, z0..z1, 칸 nx×nz) */
export const SKYLIGHT = { x0: -4, x1: 6, z0: -8, z1: 8, nx: 3, nz: 6 }

/** 점광원 [x, y, z, 세기, 거리] — 6개 */
export const LIGHTS: [number, number, number, number, number][] = [
  [-3, 4.1, -6, 0.42, 14],
  [-3, 4.1, 6, 0.42, 14],
  [5, 4.1, -6, 0.4, 14],
  [5, 4.1, 6, 0.4, 14],
  [-8, 3.8, 0, 0.45, 12],
  [1, 4.2, 0, 0.35, 16],
]

const box = (x0: number, x1: number, z0: number, z1: number): Box => ({ x0, x1, z0, z1 })
const centered = ([x, z]: [number, number], w: number, d: number) => box(x - w / 2, x + w / 2, z - d / 2, z + d / 2)

export const HWAPYEONG_OBSTACLES: Box[] = [
  { ...box(STAGE.x0, STAGE.x1, STAGE.z0, STAGE.z1), top: STAGE.h }, // 무대 (0.4 m): 점프해서 올라선다
  ...COLUMNS.map((c) => centered(c, COLUMN_R * 2, COLUMN_R * 2)),
  // 의자 구역 (앞뒤 줄 + 의자 깊이)
  // 의자 줄마다 (줄 사이는 걸을 수 있다)
  ...CHAIR_SECTIONS.flatMap(([z0, z1]) => CHAIR_ROW_X.map((x) => box(x - 0.28, x + 0.28, z0 - 0.3, z1 + 0.3))),
  ...CARTS.map((c) => centered(c, CART.w, CART.d)),
  // 테이블 + 둘레 의자
  box(TABLES[0][0] - TABLE.w / 2 - 0.4, TABLES[1][0] + TABLE.w / 2 + 0.2, TABLES[0][1] - TABLE.d / 2 - 0.5, TABLES[0][1] + TABLE.d / 2 + 0.5),
]

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
/** 카메라: 네 벽 안쪽 0.4m, 막혀서 뒤로 못 간 만큼 위로, 천장 아래 */
export function constrainHwapyeongCamera(cam: { x: number; y: number; z: number }, px: number, pz: number) {
  const h0 = Math.hypot(cam.x - px, cam.z - pz)
  cam.x = clamp(cam.x, -HALF_W + 0.4, HALF_W - 0.4)
  cam.z = clamp(cam.z, -HALF_D + 0.4, HALF_D - 0.4)
  const h1 = Math.hypot(cam.x - px, cam.z - pz)
  if (h1 < h0) cam.y += (h0 - h1) * 0.6
  cam.y = clamp(cam.y, 0.8, CEIL - 0.35)
}
