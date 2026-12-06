/**
 * B1 기쁨홀 내부 — 사용자가 보낸 기쁨홀 영상 (IMG_6573) 재현.
 * 극장식 강당: 검은 노출 천장(검은 보·매입등 격자·매달린 프로젝터·스피커), 베이지 각진 흡음 판넬 벽(아래 다이아몬드 접힘 + 나무 띠),
 * 짙은 회색 극장 의자 줄(나무 팔걸이)이 동쪽 넓은 나무 무대를 본다. 무대 위 그랜드피아노·투명 드럼 부스·강대상, 무대 벽 가운데 스크린 + 양옆 벽 스크린.
 * 입구(서쪽, 로비 가운데 복도 쪽) 쪽 나무 띠 조정실 데스크.
 * 좌표: 로비(foyer)의 기쁨홀 덩어리와 1:1 (안 x = 바깥 x - 13.6), z 그대로. x 서=입구 ↔ 동=무대, z 북(-) ↔ 남(+).
 * 순수 데이터라 three 없이 테스트한다.
 */
import type { Box } from '../../../config/church'

export const HALF_W = 10.4
export const HALF_D = 14
export const FLOOR = { x: 0, z: 0, w: HALF_W * 2, d: HALF_D * 2 }
/** 바깥(로비) x 와의 차이 */
export const OFFSET_X = 13.6
export const CEIL = 6.5
/** 아래 나무 띠 / 다이아몬드 접힘 높이 */
export const WAINSCOT = 0.8
export const FOLD_H = 1.6

/** 무대 (동쪽) + 앞 낮은 단 */
export const STAGE = { x0: 4.8, x1: HALF_W, z0: -12.6, z1: 12.6, h: 1.0 }
export const STAGE_STEP = { x0: 4.2, x1: 4.8, z0: -5, z1: 5, h: 0.45 }
export const PIANO = { x: 7.2, z: -8.6 }
export const DRUM_BOOTH = { x: 8.6, z: -0.6, r: 1.25, h: 1.7 }
export const PODIUM = { x: 6, z: 8.2 }
/** 무대 벽 가운데 스크린 / 양옆(북·남) 벽 스크린 */
export const SCREEN_MAIN = { z: -0.5, w: 4.6, h: 2.6, y: 3.4 }
export const SCREEN_SIDE = { x: 1.2, w: 3.6, h: 2.0, y: 2.6 }

/** 극장 의자: 줄 x (동쪽을 본다), 구역 z 범위, 한 줄 안 간격 */
/** 줄 간격 1.6m: 줄 사이로 사람이 지나갈 수 있다 (사용자 요청) */
export const SEAT_ROW_GAP = 1.6
export const SEAT_ROW_X = Array.from({ length: 7 }, (_, i) => -6.6 + i * SEAT_ROW_GAP)
export const SEAT_STEP = 0.62
export const SEAT_SECTIONS: [number, number][] = [[-11.8, -4.6], [-3.2, 3.2], [4.6, 11.8]]
export function seats(): [number, number][] {
  const out: [number, number][] = []
  for (const x of SEAT_ROW_X)
    for (const [z0, z1] of SEAT_SECTIONS) {
      const n = Math.floor((z1 - z0) / SEAT_STEP + 1e-9) + 1
      const start = (z0 + z1) / 2 - ((n - 1) * SEAT_STEP) / 2
      for (let i = 0; i < n; i++) out.push([Math.round(x * 100) / 100, Math.round((start + i * SEAT_STEP) * 100) / 100])
    }
  return out
}

/** 입구 쪽 조정실 데스크 (나무 띠, 남서) */
export const CONTROL_DESK = { x0: -9.4, x1: -7.6, z0: 10.6, z1: 13 }

/** 출입문 (로비 기쁨홀 덩어리 서쪽 면 문 3곳과 pair): 문 지점·들어와 서는 곳·보는 방향 */
export interface JoyDoor { pair: string; at: [number, number]; land: [number, number]; face: number }
export const JOY_DOOR_Z = [-10, -2, 8]
export const JOY_PAIRS = ['joy-1', 'joy-2', 'joy-3']
export const DOORS: JoyDoor[] = JOY_DOOR_Z.map((z, i) => ({ pair: JOY_PAIRS[i], at: [-HALF_W + 0.7, z], land: [-8.1, z], face: Math.PI / 2 }))

/** 천장 검은 보 (x 위치) · 매입등 격자 간격 */
export const BEAMS_X = [-8, -5, -2, 1, 4, 7]

/** 점광원 [x, y, z, 세기, 거리] — 6개 */
export const LIGHTS: [number, number, number, number, number][] = [
  [-5, 5.8, -7, 0.6, 18],
  [-5, 5.8, 7, 0.6, 18],
  [1, 5.8, -7, 0.6, 18],
  [1, 5.8, 7, 0.6, 18],
  [7, 5.6, -4, 0.7, 14],
  [7, 5.6, 5, 0.7, 14],
]

const box = (x0: number, x1: number, z0: number, z1: number): Box => ({ x0, x1, z0, z1 })

export const JOY_OBSTACLES: Box[] = [
  { ...box(STAGE.x0, STAGE.x1, STAGE.z0, STAGE.z1), top: STAGE.h },
  { ...box(STAGE_STEP.x0, STAGE_STEP.x1, STAGE_STEP.z0, STAGE_STEP.z1), top: STAGE_STEP.h },
  // 의자 줄마다 (줄 사이는 걸을 수 있다)
  ...SEAT_SECTIONS.flatMap(([z0, z1]) => SEAT_ROW_X.map((x) => box(x - 0.32, x + 0.3, z0 - 0.3, z1 + 0.3))),
  box(CONTROL_DESK.x0, CONTROL_DESK.x1, CONTROL_DESK.z0, CONTROL_DESK.z1),
]

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
/** 카메라 최고 높이: 의자 너머 무대 위가 보이도록 낮게 (객석 앉은 눈높이보다 조금 위) */
export const CAM_MAX_Y = 3.2
/**
 * 카메라: 네 벽 안쪽 0.4m. 뒤 벽에 막혀도 위로 올리지 않고(올리면 의자만 내려다본다) 높이는 CAM_MAX_Y 아래.
 * 보는 곳은 World 의 lookAhead (내 캐릭터 너머 무대 쪽).
 */
export function constrainJoyCamera(cam: { x: number; y: number; z: number }, _px: number, _pz: number) {
  cam.x = clamp(cam.x, -HALF_W + 0.4, HALF_W - 0.4)
  cam.z = clamp(cam.z, -HALF_D + 0.4, HALF_D - 0.4)
  cam.y = clamp(cam.y, 1.6, Math.min(CAM_MAX_Y, CEIL - 0.5))
}
