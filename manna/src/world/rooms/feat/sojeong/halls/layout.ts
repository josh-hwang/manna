/**
 * B1 온유홀 · 믿음홀 · 꿈누리홀 내부 (소정 작업, 사용자 영상 '온유홀, 믿음홀, 꿈누리홀 내부').
 * 세 방 모두 B1 화평홀·기쁨홀 로비 북쪽 벽 문으로 들어온다: 남쪽 벽(z +)이 출입문, 들어오면 북쪽(-z)을 본다.
 * 좌표: x 서(-)↔동(+), z 북(-)↔남(+), 바닥 y=0. 순수 데이터라 three 없이 테스트한다.
 */
import type { Box } from '../../../../../config/church'

type Rect = { x0: number; x1: number; z0: number; z1: number }
const inR = (r: Rect, x: number, z: number) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1
const box = (x0: number, x1: number, z0: number, z1: number): Box => ({ x0, x1, z0, z1 })
const centered = (x: number, z: number, w: number, d: number): Box => box(x - w / 2, x + w / 2, z - d / 2, z + d / 2)

// ======================= 온유홀 (Gentleness Hall) =======================
/**
 * 영상: 나무문(좁은 유리창) → 작은 앞방(나무 판 벽 · 빨간 줄무늬 천 탁자 위 성탄 장식) → 짙은 틀 유리 칸막이·유리 양문 →
 * 큰 홀(반질한 원목 바닥 · 아래 나무 위 흰 사각 기둥 · 흰 격자 천장 매입등 · 접이식 탁자와 흰 의자 줄 · 벽 TV · 차단봉 모아 둔 곳).
 */
export const ONYU = {
  W: 18, D: 17, CEIL: 3.4,
  /** 앞방 (동남쪽) · 유리 칸막이 z · 유리 양문 x 범위 */
  VEST: { x0: 1, x1: 9, z0: 5.8, z1: 9 },
  GLASS_DOOR: { x0: 4.1, x1: 5.9 },
}
export const ONYU_HALL: Rect = { x0: -8.7, x1: 8.7, z0: -7.7, z1: 5.5 }
const ONYU_HALL_W: Rect = { x0: -8.7, x1: 0.7, z0: 5.5, z1: 8.7 }
const ONYU_VEST: Rect = { x0: 1.3, x1: 8.7, z0: 6.1, z1: 8.7 }
const ONYU_GAP: Rect = { x0: ONYU.GLASS_DOOR.x0, x1: ONYU.GLASS_DOOR.x1, z0: 5.5, z1: 6.1 }
export const onyuWalkable = (x: number, z: number) => [ONYU_HALL, ONYU_HALL_W, ONYU_VEST, ONYU_GAP].some((r) => inR(r, x, z))
export const ONYU_DOOR: [number, number] = [5, 8.6]
export const ONYU_LANDING: [number, number] = [5, 7.0]
/** 기둥 (아래 나무 · 위 흰) */
export const ONYU_COLUMNS: [number, number][] = [] // 사용자 요청: 온유홀 안 기둥 다 없앰 (예전 4개)
export const ONYU_COLUMN = 0.8
/** 접이식 탁자 줄 (1.8×0.6) — 의자는 탁자 남쪽에 두 개씩, 북쪽(화면)을 본다 */
export const ONYU_TABLES: [number, number][] = [-6, -4.6, -1.3, 0.2, 3.4].flatMap((z) => [-6.6, -2.2, 2.2, 6.6].map((x): [number, number] => [x, z]))
  .filter(([x, z]) => !(x > 1 && z > 3)) // 유리 양문 앞은 비운다
export const ONYU_TABLE = { w: 1.8, d: 0.6, h: 0.72 }
/** 앞방 성탄 장식 탁자 (동쪽 벽) */
export const ONYU_XMAS = { x: 8.15, z: 7.4, w: 0.9, d: 1.6 }
export const ONYU_OBSTACLES: Box[] = [
  ...ONYU_COLUMNS.map(([x, z]) => centered(x, z, ONYU_COLUMN, ONYU_COLUMN)),
  ...ONYU_TABLES.map(([x, z]) => centered(x, z, ONYU_TABLE.w, ONYU_TABLE.d)),
  centered(ONYU_XMAS.x, ONYU_XMAS.z, ONYU_XMAS.w, ONYU_XMAS.d),
]
export const ONYU_FLOOR = { x: 0, z: 0.5, w: ONYU.W + 2.5, d: ONYU.D + 2.5 }
export const ONYU_LIGHTS: [number, number, number, number, number][] = [
  [-4.5, 3.1, -4, 0.7, 10], [4.5, 3.1, -4, 0.7, 10], [-4.5, 3.1, 3, 0.7, 10], [4.5, 3.1, 3, 0.6, 10], [5, 3.0, 7.4, 0.6, 6],
]

// ======================= 믿음홀 (Faith Hall) =======================
/**
 * 영상: 나무문 → 원목 반원 아치 천장(나무 갈비 + 따뜻한 띠 조명) · 세로 나무 판 벽 · 짙은 원목 바닥 ·
 * 하얀 둥근 탁자 9개와 의자 · 북쪽 벽 흰 스크린 · 그 옆 화이트보드 이젤 · 검은 스피커.
 */
export const MIDEUM = { W: 14, D: 12, SPRING: 3.0, RISE: 1.6 }
export const MIDEUM_WALK: Rect = { x0: -6.7, x1: 6.7, z0: -5.7, z1: 5.7 }
export const mideumWalkable = (x: number, z: number) => inR(MIDEUM_WALK, x, z)
export const MIDEUM_DOOR: [number, number] = [-5.5, 5.6]
export const MIDEUM_LANDING: [number, number] = [-5.5, 4.0]
export const MIDEUM_TABLES: [number, number][] = [-3, 0, 2.8].flatMap((z) => [-3.6, 0, 3.6].map((x): [number, number] => [x, z]))
export const MIDEUM_TABLE_R = 0.6
export const MIDEUM_EASEL: [number, number] = [-3.2, -5.2]
export const MIDEUM_OBSTACLES: Box[] = [
  ...MIDEUM_TABLES.map(([x, z]) => centered(x, z, MIDEUM_TABLE_R * 2, MIDEUM_TABLE_R * 2)),
  centered(MIDEUM_EASEL[0], MIDEUM_EASEL[1], 1.0, 0.5),
]
export const MIDEUM_FLOOR = { x: 0, z: 0, w: MIDEUM.W + 2.5, d: MIDEUM.D + 2.5 }
export const MIDEUM_LIGHTS: [number, number, number, number, number][] = [
  [-3.5, 3.6, -2.5, 0.75, 9], [3.5, 3.6, -2.5, 0.75, 9], [-3.5, 3.6, 2.8, 0.7, 9], [3.5, 3.6, 2.8, 0.7, 9],
]

// ======================= 꿈누리홀 =======================
/**
 * 영상: 노란 문 → 앞방(연하늘 물방울 벽 · 주황 둥근 틀 코르크 게시판 · 원목 신발장) → 노란 문틀 → 긴 홀(흰 타일 바닥 ·
 * 낮은 노란 긴 의자 줄 · 북쪽 끝 낮은 원목 무대 · 천장 초록·주황 구름 장식) · 동쪽 벽 'Acts29' 말씀 벽 + 나무 문.
 */
export const KUM = {
  VEST: { x0: -3, x1: 3, z0: 6, z1: 9 },
  HALL: { x0: -4.5, x1: 4.5, z0: -12, z1: 6 },
  /** 앞방 북쪽 벽의 노란 문틀 (→ 홀) */
  OPEN: { x0: -2.6, x1: -0.6 },
  CEIL: 3.2,
  STAGE: { x0: -3.6, x1: 3.6, z0: -12, z1: -10.6, h: 0.35 },
}
const KUM_VEST: Rect = { x0: -2.7, x1: 2.7, z0: 6.3, z1: 8.7 }
const KUM_OPEN: Rect = { x0: KUM.OPEN.x0, x1: KUM.OPEN.x1, z0: 5.7, z1: 6.3 }
const KUM_HALL: Rect = { x0: -4.2, x1: 4.2, z0: -10.4, z1: 5.7 }
export const kumWalkable = (x: number, z: number) => [KUM_VEST, KUM_OPEN, KUM_HALL].some((r) => inR(r, x, z))
export const KUM_DOOR: [number, number] = [0, 8.75]
export const KUM_LANDING: [number, number] = [0.6, 7.1]
/** 낮은 노란 긴 의자 (무대를 본다): 가운데 통로 양쪽 */
export const KUM_BENCH = { w: 3.1, d: 0.36, h: 0.3 }
export const KUM_BENCHES: [number, number][] = [-8.4, -6.9, -5.4, -3.9, -2.4, -0.9, 0.6, 2.1].flatMap((z) => [-2.25, 2.25].map((x): [number, number] => [x, z]))
/** 신발장 (앞방 북쪽 벽 오른쪽 · 동쪽 벽) */
export const KUM_SHOES: Box[] = [box(-0.3, 2.9, 6.0, 6.4), box(2.55, 3.0, 6.7, 8.5)]
export const KUM_OBSTACLES: Box[] = [
  ...KUM_BENCHES.map(([x, z]) => centered(x, z, KUM_BENCH.w, KUM_BENCH.d)),
  ...KUM_SHOES,
]
export const KUM_FLOOR = { x: 0, z: -1.5, w: 11.5, d: 23.5 }
export const KUM_LIGHTS: [number, number, number, number, number][] = [
  [0, 2.9, -9, 0.7, 9], [0, 2.9, -3.5, 0.7, 9], [0, 2.9, 2, 0.7, 9], [0, 2.8, 7.4, 0.6, 6], [0, 2.9, -11.2, 0.5, 5], // 무대 비춤
]

/** 카메라: 방 사각형 안, 천장 아래 */
export function constrainBox(cam: { x: number; y: number; z: number }, r: Rect, ceil: number) {
  cam.x = Math.max(r.x0 - 0.1, Math.min(r.x1 + 0.1, cam.x))
  cam.z = Math.max(r.z0 - 0.1, Math.min(r.z1 + 0.1, cam.z))
  cam.y = Math.max(0.6, Math.min(ceil - 0.25, cam.y))
}
export const constrainOnyuCamera = (c: { x: number; y: number; z: number }) => constrainBox(c, { x0: -8.8, x1: 8.8, z0: -7.8, z1: 8.8 }, ONYU.CEIL)
export const constrainMideumCamera = (c: { x: number; y: number; z: number }) => constrainBox(c, { x0: -6.8, x1: 6.8, z0: -5.8, z1: 5.8 }, MIDEUM.SPRING + 0.8)
export const constrainKumCamera = (c: { x: number; y: number; z: number }, _px: number, pz: number) => {
  // 내가 앞방에 있으면 카메라도 앞방 안, 홀에 있으면 홀 안 (카메라 자리로 고르면 둘 사이 벽에 걸린다)
  if (pz > 6) constrainBox(c, { x0: -2.8, x1: 2.8, z0: 6.1, z1: 8.8 }, KUM.CEIL)
  else constrainBox(c, { x0: -4.3, x1: 4.3, z0: -10.5, z1: 5.9 }, KUM.CEIL)
}
