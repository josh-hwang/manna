/**
 * 두란노 서점 1F · 2F 카페(41 세미나실) 배치 데이터 — 사용자 시안 docs/reference/duranno.html 좌표 그대로.
 * 시안 좌표계: x 좌(-)→우(+), z 안쪽(-)→입구(+). 1F 바닥 y=0, 뒷벽 z=0, 입구 z=16, 계단실 z -2~0, 세미나실 z<-2.
 * 앱 이동은 2D 라서 WHY JESUS 계단에서 방을 나눈다: 1F 방(duranno)은 시안 1F + 계단 아래쪽, 2F 방(duranno2f)은 시안 2F 를
 * y 만 4.5 내려 바닥 y=0 으로 둔다 (x·z 는 시안 그대로). 계단 첫 직선 단 = 1F→2F 문, 계단 꼭대기 = 2F→1F 문.
 * 순수 데이터라 three 없이 테스트한다.
 */
import type { Box } from '../../../config/church'
import type { PALETTE } from '../../palette'

/** 시안 2F 바닥 높이 (2F 방에서 계단실을 그릴 때 이만큼 내린다) */
export const F2 = 4.5
/** 2F 층고 (시안 H2) */
export const H2 = 3.3
/** 1F 검정 천장 밑면 (슬래브 4.38 ± 0.1) */
export const CEIL_1F = 4.28

/** 시안 걷기 영역 x -10.7..10.7 (isWalkable 이 바닥 경계 1m 안쪽만 허용 → 폭 23.4) */
const WALK_X = 10.7
/** 1F: 걷기 z -1.7(계단참)..15.7 */
export const FLOOR_1F = { x: 0, z: 7, w: (WALK_X + 1) * 2, d: 19.4 }
/** 2F: 걷기 z -6.35(세미나실 안쪽)..15.7 */
export const FLOOR_2F = { x: 0, z: 4.675, w: (WALK_X + 1) * 2, d: 24.05 }

// ---------- WHY JESUS 계단 (시안 계단실) ----------
/**
 * 계단을 매장 쪽(+z)으로 넓힌 만큼 (사용자: 서점 계단 너비 넓혀줘 — 1.7 → 2.5m).
 * 계단참~오른쪽 1F 뒷벽(시안 z 0)·그 벽에 붙은 서가/TV·2F 유리난간·2F 바닥 끝이 모두 이만큼 앞(+z)으로 온다.
 * 계단참 왼쪽(x < -4.6)의 뒷벽·굿즈벽은 그대로.
 */
export const WIDEN = 0.8
/** 계단실 매장 쪽 벽 안쪽면 z (시안 0) */
export const WELL_Z = WIDEN
/** 꺾임 3단 (1F → 참): x 중심 -3.5, 폭 1.8, 한 단 0.5 깊이·0.25 높이, 첫 단 z 1.35+WIDEN */
export const TURN = { x: -3.5, w: 1.8, steps: 3, z0: 1.35 + WIDEN, run: 0.5, rise: 0.25 }
/** 계단참: x -4.4..-2.6, z -1.95..WELL_Z (높이 0.75) */
export const LANDING = { x: -3.5, w: 1.8, z: (-1.95 + WELL_Z) / 2, d: 1.95 + WIDEN, y: 0.75 }
/** 직선 15단 (+x 방향): 첫 단 x -2.6, 한 단 0.6, 높이 0.25, 폭 2.5 (z -1.85..0.65) */
export const RUN = { x0: -2.6, run: 0.6, rise: 0.25, steps: 15, z: -1 + WIDEN / 2, w: 1.7 + WIDEN }
/** 2F 계단 보이드 유리난간 z (시안 0.3) */
export const RAIL_Z = 0.3 + WIDEN
/** 계단 챌판 문구 (아래→위, '#' = "계단에서 뛰지마세요" 스티커) — 시안 RISER */
export const RISER = ['', '많은 방황 끝에 만난 예수는', '나의 삶을 송두리째 바꿔 놓았다,', '', '#', '왜 예수는 종교 이상인가?', '왜 예수여야 하는가!', '#', 'WHY JESUS', '', '왜 예수여야 하는가!', '#', 'MY JESUS', '', '']
/** 계단실 바깥 벽(흰 슬랫) 액자 문구 */
export const FRAME_WORDS = ['감사', '기도', '평안', '소망', '사랑']

/** 직선 계단 위(디딤판 가운데 띠)면 그 단 윗면 높이 (1F 기준, 0.75 + 단 × 0.25), 아니면 null */
export function runFloor(x: number, z: number): number | null {
  if (z < RUN.z - RUN.w / 2 || z > RUN.z + RUN.w / 2) return null
  const u = x - RUN.x0
  if (u < 0 || u > RUN.run * RUN.steps) return null
  return LANDING.y + Math.min(RUN.steps, Math.floor(u / RUN.run) + 1) * RUN.rise
}
/** 1F 바닥 높이: 꺾임 3단은 경사, 계단참 0.75, 직선 계단은 단마다 (걸어서 끝까지 오른다), 그 밖 0 (시안 heights()) */
export function duranno1FFloorY(x: number, z: number): number {
  if (x > -4.4 && x < -2.8 && z > WELL_Z - 0.05 && z < WELL_Z + 1.6) return Math.max(0, ((WELL_Z + 1.6 - z) / 1.6) * 0.75)
  if (x > -4.4 && x < -2.6 && z > -1.95 && z <= WELL_Z) return LANDING.y
  return runFloor(x, z) ?? 0
}
/** 2F 바닥 높이: 직선 계단 윗부분(걸어 내려간다)은 1F 디딤판 높이 - F2, 그 밖 0 */
export function duranno2FFloorY(x: number, z: number): number {
  const y = runFloor(x, z)
  return y === null ? 0 : y - F2
}

// ---------- 문 · 도착 ----------
/** 1F 입구 유리문 (앞벽 z 16, 유리 멀리언 -1.5 와 1 사이) → 두란노 서점 앞. 도착은 문에서 3.3m 안쪽 (등 뒤 카메라가 유리벽에 눌리지 않게) */
export const ENTRY_DOOR: [number, number] = [-0.25, 15.3]
export const ENTRY_ARRIVAL: [number, number] = [-0.25, 12]
/**
 * WHY JESUS 계단은 걸어서 오르내린다 (순간이동 없음, 사용자 요청):
 * 1F 는 꺾임 3단 → 참 → 직선 15단 꼭대기까지 걷고, 꼭대기 문(STAIR_UP_DOOR)을 밟으면 2F 의 같은 계단 위(STAIR_HEAD)에 이어서 선다.
 * 2F 는 직선 계단 윗부분을 걸어 내려가다 중간 문(STAIR_DOWN_DOOR)을 밟으면 1F 의 같은 계단 위(STAIR_FOOT)로 이어진다.
 */
export const STAIR_UP_DOOR: [number, number] = [6.1, RUN.z]
export const STAIR_FOOT: [number, number] = [3.3, RUN.z]
export const STAIR_DOWN_DOOR: [number, number] = [3.0, RUN.z]
export const STAIR_HEAD: [number, number] = [5.7, RUN.z]

// ---------- 1F 가구 (시안 build() 1F 절) ----------
export type Cloth = 'gingham' | 'white' | 'floral' | 'grey'
export interface ClothTable { x: number; z: number; w: number; d: number; cloth: Cloth; darkBase: boolean }
/**
 * 천 덮인 진열 테이블 — 원본 영상(IMG_6785 끝)처럼 입구에서 안쪽 duranno 계산대까지 가운데 통로 왼쪽에 한 줄로,
 * 흰 천 · 남색 체크 천이 번갈아. 왼쪽 벽 쪽에 몇 개 더.
 */
export const CLOTH_TABLES: ClothTable[] = [
  { x: -1.7, z: 12.3, w: 1.6, d: 2.2, cloth: 'white', darkBase: false },
  { x: -1.7, z: 9.6, w: 1.6, d: 2.6, cloth: 'gingham', darkBase: true },
  { x: -1.7, z: 6.9, w: 1.6, d: 2.2, cloth: 'white', darkBase: false },
  { x: -5, z: 10.6, w: 2.4, d: 1.5, cloth: 'grey', darkBase: true },
  { x: -7.6, z: 3.2, w: 2.6, d: 1.3, cloth: 'white', darkBase: false },
  { x: -9.4, z: 5.4, w: 1.4, d: 2.6, cloth: 'floral', darkBase: true },
]
/** 크리스마스 깃발 줄 (천장 밑, 통로를 가로질러): z, x0..x1, 높이 */
export const BUNTING: { z: number; x0: number; x1: number; y: number }[] = [
  { z: 4.6, x0: -5, x1: 5, y: 3.92 },
  { z: 9.6, x0: -5, x1: 5, y: 3.92 },
]
/** 리스 (duranno 간판 왼쪽 기둥 위 · 계단 난간) [x, y, z] */
export const WREATHS: [number, number, number][] = [
  [-1.1, 3.55, 1.85],
  [-3.5, 3.0, 0.4 + WIDEN],
]
/** 계산대 (3.4×1.05×0.9) + 앞 앤틱 콘솔 */
export const COUNTER = { x: 2, z: 3.4, w: 3.4, d: 0.9, h: 1.05 }
export const CONSOLE = { x: 0.4, z: 4.5 }
/** 뒤편 duranno 원목 프레임 사인 (중심 x 2.3, 폭 7) 과 양쪽 기둥 */
export const FASCIA = { x: 2.3, y: 3.75, z: 1.6, w: 7, h: 0.95 }
export const FASCIA_POSTS = [-1.1, 5.7]
/** 두란노 신간 테이블 */
export const NEW_BOOKS = { x: 6, z: 9.8, w: 2.6, d: 1.6 }
/** 오른쪽 틸 벽 높은 서가 3개 (4.2 폭, x 10.75 에서 -π/2) */
export const TALL_SHELVES_Z = [3, 7.3, 11.6]
/** 철제 와이어 랙 [x, z, ry] */
export const WIRE_RACKS: [number, number, number][] = [
  [-4.9, 1.2, 0],
  [-7.5, 8.6, -0.3],
]
/** 입구 왼쪽 카드 진열대 x */
export const CARD_STANDS: [number, number][] = [
  [-8.2, 13.6],
  [-6.9, 13.6],
]

const box = (x0: number, x1: number, z0: number, z1: number): Box => ({ x0, x1, z0, z1 })
const centered = (x: number, z: number, w: number, d: number) => box(x - w / 2, x + w / 2, z - d / 2, z + d / 2)

/** 와이어 랙 바닥 자리 (시안: Box3.setFromObject — 회전한 0.74×0.4 상자 + 뒤 기둥) */
function wireRackBox([x, z, ry]: [number, number, number]): Box {
  const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry))
  const hw = 0.37 * c + 0.2 * s, hd = 0.37 * s + 0.2 * c
  return box(x - hw, x + hw, z - hd, z + hd)
}

/** 1F 매장 뒤 벽(z 0) 아래 막는 곳: 계단 입구(x -4.6..-2.6)만 열려 있다 */
const BACK_1F: Box[] = [
  box(-12, -4.7, -3, 0.05), // 뒷벽 왼쪽 + 계단 왼쪽 끝 막음 벽
  box(-4.9, -4.7, 0.05, WELL_Z + 0.05), // 계단 왼쪽 끝 막음 벽 (넓힌 만큼)
  // 뒷벽 오른쪽 · 직선 계단 양옆 (디딤판 가운데 띠는 걸어 오른다)
  box(-2.3, 12, WELL_Z - 0.15, WELL_Z + 0.05),
  box(-2.3, 12, -3, RUN.z - RUN.w / 2 - 0.0),
  box(RUN.x0 + RUN.run * RUN.steps, 12, -3, WELL_Z + 0.05),
  box(-4.7, -2.3, -3, -2.0), // 계단참 뒤 흰 슬랫 벽
]

export const DURANNO_1F_OBSTACLES: Box[] = [
  ...BACK_1F,
  box(0.2, 3.8, 2.9, 4.9), // 계산대 + 앤틱 콘솔
  box(10.4, 11, 0.8, 15.2), // 틸 벽 높은 서가
  box(4.7, 7.3, 9, 10.6), // 두란노 신간 테이블
  ...CLOTH_TABLES.map((t) => centered(t.x, t.z, t.w, t.d)),
  box(-5.7, -3.5, 6.8, 7.2), // 옷걸이 랙 + 에코백
  box(-8.8, -6.3, 13.4, 13.8), // 입구 카드 진열대
  ...WIRE_RACKS.map(wireRackBox),
  box(-11, -10.4, 7.4, 11.6), // 좌측 벽 서가
  box(-11, -10.1, 4, 6.8),
  box(-11.2, -10.5, 0.3, 2.3), // 성경커버 서가 + 흰 벽 기둥
  ...FASCIA_POSTS.map((x) => centered(x, (WELL_Z + 1.6) / 2, 0.25, 1.6 - WELL_Z)), // duranno 사인 기둥 (넓힌 계단벽 ~ 간판)
  box(-1, 5.6, WELL_Z, WELL_Z + 0.45), // 사인 뒤 밝은 서가
  box(1.3, 9.7, 15.5, 16.2), // 입구 오른쪽 앞벽 책장 2개
  box(6.7, 10.3, WELL_Z, WELL_Z + 0.53), // 신간 소개 TV 밑 서가
]

// ---------- 2F (시안 y 를 4.5 내림) ----------
/** 41 세미나실 안 (시안 zone 'seminar': z < -2.2) */
export const SEMINAR = { x0: 3.5, x1: 11, z0: -6.55, z1: -2.3 }
export function inSeminar(x: number, z: number): boolean {
  return z < -2.2 && x > SEMINAR.x0 - 0.2 && x < SEMINAR.x1 + 0.2
}
/** 세미나실 유리 미닫이문 (시안: 문틀 x 7.62·9.78, 열린 자리 x 7.8..9.6 — 시안처럼 지나갈 수 있다) */
export const SEMINAR_DOOR = { x0: 7.62, x1: 9.78, z: -2.1 }
/** 긴 테이블 2개 (2.8×0.9, 의자 6) */
export const LONG_TABLES: [number, number][] = [
  [6.2, -3.9],
  [9.4, -5.1],
]
/** 카페 테이블 (노란 의자 2개씩) [x, z, ry] — 시안 cafeTable 호출 순서 */
export const CAFE_TABLES: [number, number, number][] = [
  [9.6, 2.6, Math.PI / 2], [9.6, 5.6, Math.PI / 2], [9.6, 8.6, Math.PI / 2], [9.6, 11.6, Math.PI / 2],
  [-7.5, 1.6, 0], [-3.4, 1.6, 0], [1.2, 1.6, 0],
  [-5.9, 7, 0], [-2, 7.5, 0], [2.5, 8, 0], [5.6, 5.4, 0],
  [-5.9, 10.5, 0], [-1.5, 10.8, 0],
]
/** 카페 테이블 바닥 자리 (상판 1.3×0.8 + 양옆 의자 → 시안 Box3: 폭 2.34, 깊이 0.8) */
export function cafeTableBox([x, z, ry]: [number, number, number]): Box {
  const hw = 1.17, hd = 0.4
  return Math.abs(Math.sin(ry)) > 0.5 ? centered(x, z, hd * 2, hw * 2) : centered(x, z, hw * 2, hd * 2)
}
/** 2F 카운터 (시안 좌표: 뒤쪽 z 14.3) — 사용자 요청으로 왼쪽 벽에 돌려 놓는다 (build: 세계 = T + R(-π/2)·시안) */
export const CAFE_COUNTER = { x: -1, z: 14.3, w: 7, d: 0.9 }
export const CAFE_COUNTER_T = { x: 4.7, z: 11 }
/** 시안 좌표 → 세계 (카운터 묶음) */
export const counterToWorld = (x: number, z: number): [number, number] => [CAFE_COUNTER_T.x - z, CAFE_COUNTER_T.z + x]

export const DURANNO_2F_OBSTACLES: Box[] = [
  // 계단 보이드 + 유리난간 (z 0.3) — 직선 계단 윗부분(x 2.3..6.4)의 디딤판 가운데 띠만 걸어 내려간다
  box(-12, 2.3, -2.3, RAIL_Z + 0.05),
  box(2.3, 6.4, -2.3, RUN.z - RUN.w / 2),
  box(2.3, 6.4, RUN.z + RUN.w / 2, RAIL_Z + 0.05),
  box(-12, 3.5, -7.5, -2.3), // 세미나실 왼쪽 (계단실 바깥 벽 너머)
  box(3.5, SEMINAR_DOOR.x0, -2.3, -2.0), // 세미나실 앞벽 (문 왼쪽)
  box(SEMINAR_DOOR.x1, 12, -2.3, -2.0), // 세미나실 앞벽 (문 오른쪽)
  box(10.4, 11, -1.3, 0.1), // 반납하는 곳
  box(6.4, 7.8, RAIL_Z + 0.05, RAIL_Z + 0.25), // GOD is LOVE 프로스트 유리
  box(-10.6, -8.6, 6.4, 14), // 카운터 (왼쪽 벽) — 시안 (-4.5..2.9, 13.4..15.2) 을 돌린 자리
  box(-11, -10.4, 5.3, 14.8), // 카운터 뒤 일하는 자리 (벽까지)
  box(3.8, 8.2, 15.2, 16), // 머그 선반
  box(-3.3, 0.3, 15.2, 16), // 뒤쪽 벽 머그 선반 (예전 왼쪽 벽 선반)
  box(-8.9, -8.1, 5.2, 6), // 서빙 로봇 (카운터 옆)
  box(-11, -10.1, 3.1, 5.9), // 기도 벽 촛불대
  ...CAFE_TABLES.map(cafeTableBox),
  ...LONG_TABLES.map(([x, z]) => box(x - 1.45, x + 1.45, z - 0.95, z + 0.95)),
  centered(3.75, -5.6, 0.5, 0.5), // 기타 케이스
]

// ---------- 조명 (시안 점광원 5개 → 방마다 ≤6, 그림자 없음) ----------
/** [x, y, z, 세기, 거리] */
export const LIGHTS_1F: [number, number, number, number, number][] = [
  [0, 3.6, 9, 0.35, 14],
  [-6, 3.6, 4, 0.35, 14],
  [6, 3.6, 5, 0.35, 14],
  // 계단실 (시안 2F 점광원 [0,7,7] 이 비추던 곳)
  [1, 6.5, -1, 0.35, 12],
]
export const LIGHTS_2F: [number, number, number, number, number][] = [
  [0, 2.5, 7, 0.35, 14],
  [0, 2.5, 13, 0.35, 14],
  // 계단 도착 로비 · 세미나실 (시안은 1F 점광원이 위로 새어 밝혔다)
  [8.5, 2.9, -0.8, 0.3, 8],
  [7.2, 2.9, -4.3, 0.35, 9],
]

// ---------- 카메라 (시안 loop() 의 zone 별 clamp) ----------
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

/** 1F: 매장 안이면 벽 안쪽·검정 천장 아래, 계단참이면 계단실 안. 벽에 밀린 만큼 0.3배만 위로 (매장이 낮아 많이 들면 내려다보기만 한다) */
export function constrainDuranno1FCamera(cam: { x: number; y: number; z: number }, px: number, pz: number) {
  const h0 = Math.hypot(cam.x - px, cam.z - pz)
  const stair = pz < WELL_Z + 0.35
  cam.x = clamp(cam.x, stair ? -4.4 : -10.8, stair ? 6.2 : 10.8)
  cam.z = clamp(cam.z, stair ? -1.8 : WELL_Z + 0.4, stair ? WELL_Z - 0.3 : 15.9)
  const h1 = Math.hypot(cam.x - px, cam.z - pz)
  if (h1 < h0) cam.y += (h0 - h1) * 0.3
  cam.y = clamp(cam.y, stair ? 1.6 : 0.6, stair ? 7.5 : 4.05)
}

/** 2F: 세미나실이면 그 방 안, 아니면 2F 벽 안 (계단 로비 앞이면 계단실 벽 앞까지). 천장 아래 */
export function constrainDuranno2FCamera(cam: { x: number; y: number; z: number }, px: number, pz: number) {
  const h0 = Math.hypot(cam.x - px, cam.z - pz)
  if (pz < -2.2) {
    cam.x = clamp(cam.x, 3.7, 10.9)
    cam.z = clamp(cam.z, -6.4, -2.3)
  } else {
    cam.x = clamp(cam.x, -10.8, 10.8)
    cam.z = clamp(cam.z, pz > -1.6 ? -1.8 : -6.4, 15.8)
  }
  const h1 = Math.hypot(cam.x - px, cam.z - pz)
  if (h1 < h0) cam.y += (h0 - h1) * 0.3
  // 계단을 걸어 내려가는 사람을 따라 아래로도
  cam.y = clamp(cam.y, Math.min(0.6, duranno2FFloorY(px, pz) + 0.8), H2 - 0.25)
}

// ---------- 시안 사람들 (서 있거나 앉은 손님·직원, 움직이지 않는다) ----------
type Wear = keyof typeof PALETTE
/** 서 있는 사람 [x, z, ry, 윗옷, 바지, 긴 머리] */
export const STANDING_1F: [number, number, number, Wear, Wear, boolean][] = [
  [2.4, 2.4, 0, 'wearCharcoal', 'drInk', false], // 계산대 직원
  [-0.2, 9.7, Math.PI * 0.15, 'wearDenim', 'drInk', true],
  [9, 7.5, -Math.PI / 2, 'wearNavy', 'drInk', false],
  [-6.5, 9, 2.4, 'wearOat', 'drPants', true],
]
export const STANDING_2F: [number, number, number, Wear, Wear, boolean][] = [
  [-10.5, 10, Math.PI / 2, 'wearBlack', 'drInk', false], // 카페 직원 (왼쪽 벽 카운터 뒤)
]
/** 앉은 사람 [윗옷, 긴 머리] 또는 빈자리 — 긴 테이블은 의자 6 (i*2+j), 카페 테이블은 의자 2 */
export type Seat = [Wear, boolean] | null
export const LONG_TABLE_PEOPLE: Seat[][] = [
  [['wearBeige', true], null, ['wearInk', true], ['wearGraphite', false], null, ['wearIvory', true]],
  [null, ['wearIndigo', true], ['wearSand', true]],
]
export const CAFE_PEOPLE: Seat[][] = [
  [['wearMocha', true], ['wearWhite', true]], [['wearSlate', true], ['wearSage', false]], [['wearLinen', true]], [],
  [['wearWine', true]], [['wearCamel', true], ['drBaseDark', true]], [['wearSoot', false]],
  [], [['wearSteel', true]], [], [['wearKhaki', true]],
  [['wearDusk', false]], [],
]
