/**
 * B2 식당 · 로비 복도 배치 데이터 — 지하2층 도면도.png + 레퍼런스 영상 재현.
 *  - 중앙 드림홀(0,0, 반지름 15.4) 외곽 곡선 복도(서/남서/남) + 곡선 계단 + 서쪽 엘리베이터 홀
 *  - 남쪽(드림홀 6시 방향): B1주차장 직결 복도(남) + 화장실(여/남)을 지나 3시 방향 반층 내려가는 계단(y 0 → -1.2) → B2주차장 연결문
 *  - 식당(z=-12..-36.5):
 *      메인 식당 홀(z=-12..-25.5) → 안쪽 복도형 식당 통로(x=-16.2..-5.5, z=-25.5..-36.5)
 *      우측(동쪽, x=-5.5)에 VIP홀(z=-26.2) · 엘리베이터 2대(z=-28.5, -30.7) · 트리니티 학생식당 입구(z=-34.0)
 *  - 유리 가벽(가림막, z=-36.5) 너머 북쪽 복도(z=-36.5..-56.5): 왼편 비전홀B·정수기·비전홀A, 오른편 샤론홀, 정면 반계단 위 화장실(남/여)·숙소동
 *  - 동쪽(드림홀 12시 방향 → JDS홀 방향): 반층 내려가는 계단(y 0 → -1.2) 후 화장실·충성홀·시온홀·JDS홀·B2주차장·B1 올라가는 계단
 * 순수 데이터라 three 없이 테스트한다.
 */
import type { Box } from '../../../config/church'

export const FLOOR = { x: 11, z: -15, w: 74, d: 86 }
/** 약도 '식당' 기본 도착 위치 — B1 계단이 아닌 메인 식당 중앙 통로 */
export const CAFETERIA_SPAWN: [number, number] = [-12.5, -18.5]
export const CEIL = 4.0
export const HALF_DROP_Y = -1.2
export const DREAM_CORE_R = 15.4
export const STAIR_RIM_R = 17.0
export const RING_OUT_R = 20.2

const rad = (deg: number) => (deg * Math.PI) / 180
export function polar(bearing: number, r: number): [number, number] {
  return [r * Math.sin(rad(bearing)), -r * Math.cos(rad(bearing))]
}
export function bearingOf(x: number, z: number): number {
  return ((Math.atan2(x, -z) * 180) / Math.PI + 360) % 360
}

/** B1 으로 올라가는 계단 2곳 (cafe는 식당 NE 모서리 북쪽 올라감, foyer는 전실 동쪽에서 동쪽 위 B1으로 올라감) */
export interface B2Stair {
  id: 'cafe' | 'foyer'
  to: 'cafe' | 'foyer' | 'hpstair'
  pair: string
  dir: 'N' | 'E'
  x: number
  zStart: number
  zEnd: number
  w: number
  steps: number
  rise: number
  baseY: number
  doorAt: [number, number]
  landAt: [number, number]
  label: string
}
export const B2_STAIRS: B2Stair[] = [
  {
    id: 'cafe',
    to: 'cafe',
    pair: 'b1-b2-cafe',
    dir: 'N',
    x: 5.5,
    zStart: -20.8,
    zEnd: -25.4,
    w: 2.4,
    steps: 12,
    rise: 0.22,
    baseY: 0,
    doorAt: [5.5, -25.0],
    landAt: [5.5, -22.6],
    label: '↑ B1 원형커피숍',
  },
  {
    id: 'foyer',
    to: 'hpstair', // 화평홀 옆 계단실 아래 쉼 단으로 (점프 없이 걸어 오르내린다)
    pair: 'hpstair-b2',
    dir: 'E',
    x: 25.8,
    zStart: -21.1,
    zEnd: 30.6,
    w: 2.6,
    steps: 14,
    rise: 0.2,
    baseY: HALF_DROP_Y,
    doorAt: [30.1, -21.1],
    landAt: [24.4, -21.1],
    label: '↑ B1 믿음홀 · 사랑홀',
  },
]

/** 반층 내려가는 계단 2곳 (동쪽으로 내려감: y 0 → -1.2) */
export interface HalfDownStair {
  id: 'east-down' | 'south-down'
  x0: number
  x1: number
  z0: number
  z1: number
  steps: number
  drop: number
  label: string
}
export const HALF_DOWN_STAIRS: HalfDownStair[] = [
  {
    id: 'east-down',
    x0: 6.8,
    x1: 11.0,
    z0: -18.4,
    z1: -12.8,
    steps: 6,
    drop: 0.2,
    label: '↓ 충성홀 · 시온홀 · JDS홀 · B2주차장',
  },
  {
    id: 'south-down',
    x0: 9.0,
    x1: 13.8,
    z0: 18.6,
    z1: 22.2,
    steps: 6,
    drop: 0.2,
    label: '↓ B2주차장 (반층 아래)',
  },
]

export function onB2Stair(x: number, z: number): { s: B2Stair; t: number } | null {
  for (const s of B2_STAIRS) {
    if (s.dir === 'N') {
      if (Math.abs(x - s.x) <= s.w / 2 - 0.15 && z <= s.zStart && z >= s.zEnd) {
        return { s, t: (s.zStart - z) / (s.zStart - s.zEnd) }
      }
    } else if (Math.abs(z - s.zStart) <= s.w / 2 - 0.15 && x >= s.x && x <= s.zEnd) {
      return { s, t: (x - s.x) / (s.zEnd - s.x) }
    }
  }
  return null
}

export function onHalfDownStair(x: number, z: number): { s: HalfDownStair; t: number } | null {
  for (const s of HALF_DOWN_STAIRS) {
    if (x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1) {
      const t = (x - s.x0) / (s.x1 - s.x0)
      return { s, t }
    }
  }
  return null
}

export function b2FloorY(x: number, z: number): number {
  const st = onB2Stair(x, z)
  if (st) {
    const i = Math.min(st.s.steps, Math.floor(st.t * st.s.steps) + 1)
    return st.s.baseY + i * st.s.rise
  }
  const hd = onHalfDownStair(x, z)
  if (hd) {
    const i = Math.min(hd.s.steps, Math.floor(hd.t * hd.s.steps) + 1)
    return -i * hd.s.drop
  }
  if (x > HALF_DOWN_STAIRS[0].x1 && z >= -24.6 && z <= -12.8) return HALF_DROP_Y
  if (x > HALF_DOWN_STAIRS[1].x1 && z >= 18.4 && z <= 22.4) return HALF_DROP_Y
  // 비전홀 · 샤론홀 복도 북쪽 끝 반계단 (화장실 · 숙소동 앞, y 0 → +1.08)
  if (x >= NORTH_CORR.x0 && x <= NORTH_CORR.x1 && z <= -54.04) {
    if (z <= -55.96) return 6 * 0.18
    const i = Math.min(6, Math.floor((-54.04 - z) / 0.32) + 1)
    return i * 0.18
  }
  return 0
}

/** 식당 안쪽 통로(가림막 남쪽: VIP홀·엘리베이터2·트리니티 학생식당 앞) */
export const DINING_WING = { x0: -16.2, x1: -5.5, z0: -36.5, z1: -25.0 }

/** 유리 가벽(가림막, z=-36.5) 너머 북쪽 복도 (비전홀B · 샤론홀 · 비전홀A · 반계단 위 화장실) */
export const NORTH_CORR = { x0: -16.2, x1: -10.3, z0: -56.5, z1: -36.5 }

/** 동쪽 반층 아래 B1 계단·시온홀·충성홀 앞 전실 (유리문 z=-18.4 북쪽) */
export const VESTIBULE = { x0: 18.2, x1: 25.8, z0: -24.6, z1: -18.4 }

/** 동쪽 반층 아래 메인 복도 + JDS홀 앞 로비 (x=33.0 유리 양문 기준 동쪽) */
export const EAST_CORR = { x0: 11.0, x1: 46.5, jdsLobbyX: 33.0, z0: -18.4, z1: -12.8 }

/** 남쪽(6시) 화장실 → 3시 방향 반층 내려가는 계단 → B2주차장 연결 통로 */
export const SOUTH_EAST_PASS = { x0: 3.0, x1: 19.0, z0: 18.4, z1: 22.4 }

/** B2 에서 걸을 수 있는 전체 동선 (드림홀 원 바깥) */
export function b2Walkable(x: number, z: number): boolean {
  const r = Math.hypot(x, z)
  if (r < DREAM_CORE_R) return false
  const b = bearingOf(x, z)
  // 서쪽~남쪽~북서쪽 드림홀 외곽 곡선 복도
  if (r >= DREAM_CORE_R && r <= RING_OUT_R && b >= 170 && b <= 332) return true
  // 서쪽 드림홀 정문 & 엘리베이터 앞 홀 → 식당 남서쪽 직결
  if (x >= -22.6 && x <= -15.4 && z >= -12.0 && z <= 3.6) return true
  // 남쪽 복도 (6시 방향: B1주차장 연결)
  if (x >= -3.4 && x <= 3.4 && z >= 15.4 && z <= 27.0) return true
  // 남쪽 6시 → 화장실 지나 3시 방향 반층 계단 → B2주차장 연결 통로
  if (x >= SOUTH_EAST_PASS.x0 && x <= SOUTH_EAST_PASS.x1 && z >= SOUTH_EAST_PASS.z0 && z <= SOUTH_EAST_PASS.z1) return true
  // 메인 식당 (z=-12..-25.5, x=-22.6..6.8)
  if (x >= -22.6 && x <= 6.8 && z >= -25.5 && z <= -12.0) return true
  // 식당 안쪽 통로 (가림막 남쪽, VIP홀·엘리베이터2·트리니티 학생식당 앞)
  if (x >= DINING_WING.x0 && x <= DINING_WING.x1 && z >= DINING_WING.z0 && z <= DINING_WING.z1 + 0.5) return true
  // 유리 가벽(z=-36.5) 너머 비전홀·샤론홀 복도
  if (x >= NORTH_CORR.x0 && x <= NORTH_CORR.x1 && z >= NORTH_CORR.z0 && z <= NORTH_CORR.z1 + 0.5) return true
  // 동쪽 복도 (반층 계단 → 화장실 · B2주차장 앞 · JDS홀 앞 로비)
  if (x >= 6.4 && x <= EAST_CORR.x1 && z >= EAST_CORR.z0 && z <= EAST_CORR.z1) return true
  // 시온홀 · 충성홀 · B1 계단 앞 전실 (유리문 z=-18.4 북쪽)
  if (x >= VESTIBULE.x0 && x <= VESTIBULE.x1 && z >= VESTIBULE.z0 && z <= VESTIBULE.z1 + 0.5) return true
  // B1 올라가는 계단 2곳
  if (onB2Stair(x, z)) return true
  return false
}

/** 구역 이름 (HUD 표시) */
export function b2Area(x: number, z: number): string {
  if (z < -36.5) return '비전홀 · 샤론홀 복도'
  if (x >= VESTIBULE.x0 && x <= 30.8 && z <= VESTIBULE.z1 && z >= VESTIBULE.z0) return '시온홀 · 충성홀 앞 로비'
  if (x >= EAST_CORR.jdsLobbyX && z >= EAST_CORR.z0 && z <= EAST_CORR.z1) return 'JDS홀 앞 로비'
  if (x >= 6.8 && z >= -19.0 && z <= -12.5) return 'B2주차장 · JDS · 충성 · 시온홀 복도'
  if (x >= 3.4 && z >= SOUTH_EAST_PASS.z0 && z <= SOUTH_EAST_PASS.z1) return 'B1 · B2주차장 연결 통로'
  if (z >= -36.5 && z <= -12.0 && x < 6.8 && Math.hypot(x, z) >= DREAM_CORE_R) return '식당'
  return '드림홀 로비'
}

/** 연결되는 실제 방 문 목록 */
export const B2_ROOM_DOORS = {
  dreamW: { to: 'dream' as const, pair: 'dream-w', at: [-16.0, 0] as [number, number], land: [-18.2, 0] as [number, number], face: -Math.PI / 2 },
  dreamN: { to: 'dream' as const, pair: 'dream-n', at: [0, -16.0] as [number, number], land: [0, -18.2] as [number, number], face: Math.PI },
  dreamS: { to: 'dream' as const, pair: 'dream-s', at: [0, 16.0] as [number, number], land: [0, 18.2] as [number, number], face: 0 },
  visionB: { to: 'visionB' as const, pair: 'b2-vision-b', at: [-15.6, -39.5] as [number, number], land: [-13.2, -39.5] as [number, number], face: Math.PI / 2 },
  sharon: { to: 'sharon' as const, pair: 'b2-sharon', at: [-10.9, -43.5] as [number, number], land: [-13.2, -43.5] as [number, number], face: -Math.PI / 2 },
  visionA: { to: 'visionA' as const, pair: 'b2-vision-a', at: [-15.6, -49.5] as [number, number], land: [-13.2, -49.5] as [number, number], face: Math.PI / 2 },
  parking: { to: 'b2parking' as const, pair: 'b2-parking', at: [22.0, -13.4] as [number, number], land: [22.0, -15.6] as [number, number], face: Math.PI },
  parkingS: { to: 'b2parking' as const, pair: 'b2-parking-s', at: [18.4, 20.4] as [number, number], land: [14.8, 20.4] as [number, number], face: -Math.PI / 2 },
  trinity: { to: 'trinity' as const, pair: 'b2-trinity', at: [-6.0, -34.0] as [number, number], land: [-8.2, -34.0] as [number, number], face: -Math.PI / 2 },
  zion: { to: 'zion' as const, pair: 'b2-zion', at: [22.4, -24.1] as [number, number], land: [22.4, -21.8] as [number, number], face: 0 },
  chungseong: { to: 'chungseong' as const, pair: 'b2-chungseong', at: [18.7, -20.8] as [number, number], land: [21.0, -20.8] as [number, number], face: Math.PI / 2 },
  jds1: { to: 'jds' as const, pair: 'b2-jds-1', at: [36.2, -17.9] as [number, number], land: [36.2, -15.6] as [number, number], face: 0 },
  jds2: { to: 'jds' as const, pair: 'b2-jds-2', at: [42.8, -17.9] as [number, number], land: [42.8, -15.6] as [number, number], face: 0 },
}

/** 준비 중 방 문 (도면도 기준 모든 방 명패 + 접근 spot) */
export interface B2ClosedDoor {
  name: string
  doorAt: [number, number]
  spot: [number, number]
  ry: number
  baseY?: number
  kind: 'wood' | 'glass' | 'stair'
}
export const B2_CLOSED_DOORS: B2ClosedDoor[] = [
  // 드림홀 서남쪽 곡선 외벽 방들 (도면도 7~9시)
  ...[
    { name: '이스라엘홀', b: 250 },
    { name: '평생교육원', b: 232 },
    { name: '음악실', b: 216 },
    { name: '에스더홀', b: 200 },
  ].map(({ name, b }): B2ClosedDoor => {
    const [dx, dz] = polar(b, RING_OUT_R - 0.1)
    const [sx, sz] = polar(b, RING_OUT_R - 1.4)
    return { name, doorAt: [dx, dz], spot: [sx, sz], ry: (-b * Math.PI) / 180, kind: 'wood' }
  }),
  // 남쪽 6시 방향 B1주차장 직결 출입구
  { name: 'B1주차장', doorAt: [0, 27.0], spot: [0, 25.6], ry: Math.PI, kind: 'glass' },
  // 식당 안쪽 우측(동쪽, 가림막 남쪽): VIP홀 (엘리베이터 2대 · 트리니티 학생식당은 실제 연결문)
  { name: 'VIP홀', doorAt: [-5.5, -26.35], spot: [-6.9, -26.35], ry: -Math.PI / 2, kind: 'wood' },
  // 가림막 너머 북쪽 복도 정면: 반계단 위 화장실(숙소동 계단)
  { name: '화장실 · 숙소동', doorAt: [-13.25, -56.2], spot: [-13.25, -53.2], ry: 0, kind: 'stair' },
]

/** 식당 흰 사각 기둥 */
export const CAFETERIA_PILLARS: [number, number][] = [
  [-17.2, -21.8],
  [-8.6, -21.8],
]
export const CAFETERIA_PILLAR = { w: 0.9, d: 0.9 }

/** 식당 긴 테이블 + 의자 4개씩 */
export interface DiningTable { x: number; z: number; w: number; d: number; chairs: [number, number][] }
export const DINING_TABLE_SIZE = { w: 2.4, d: 0.85, h: 0.74 }
const dining = (x: number, z: number): DiningTable => ({
  x,
  z,
  w: DINING_TABLE_SIZE.w,
  d: DINING_TABLE_SIZE.d,
  chairs: [
    [x - 0.65, z - 0.78],
    [x + 0.65, z - 0.78],
    [x - 0.65, z + 0.78],
    [x + 0.65, z + 0.78],
  ],
})
export const DINING_TABLES: DiningTable[] = [
  // 서쪽 열
  dining(-20.4, -16.5),
  dining(-20.4, -20.0),
  dining(-20.4, -23.4),
  // 중서 열
  dining(-14.6, -16.5),
  dining(-14.6, -20.0),
  dining(-14.6, -23.6),
  // 중앙-서 열
  dining(-10.4, -16.5),
  dining(-10.4, -23.6),
  // 중앙-동 열 (기둥 [-8.6, -21.8] 과 여유 간격 확보)
  dining(-6.0, -20.0),
  dining(-6.0, -23.4),
  // 동쪽 열
  dining(-2.2, -23.4),
  dining(1.6, -20.2),
  dining(1.6, -23.5),
  // 식당 안쪽 통로 좌측(서쪽) 테이블 — 우측 엘리베이터 2·학생식당 입구 통로는 비움
  dining(-14.6, -27.0),
  dining(-14.6, -30.4),
  dining(-14.6, -33.8),
  // 추가 동쪽 테이블 + 서쪽 엘리베이터 앞·식당 초입 빈 공간 테이블 (2인용 테이블 2개씩 연달아 배치 + 드림홀 외벽 통로 확보)
  dining(-2.2, -20.0),
  dining(-20.4, -5.6),
  dining(-20.4, -9.2),
  dining(-18.0, -9.2),
  dining(-20.4, -12.8),
  dining(-18.0, -12.8),
  dining(-14.2, -12.8),
]

/** 동쪽 복도 · JDS홀 로비 원목 벤치 */
export const CORRIDOR_BENCHES: [number, number][] = [
  [27.2, -13.5],
  [30.5, -13.5],
  [28.5, -17.7],
  [36.5, -13.5],
  [40.0, -13.5],
]

/** 점광원 [x, y, z, 세기, 거리] — 6개 (<= 6) */
export const B2_LIGHTS: [number, number, number, number, number][] = [
  [-18.5, 3.6, 0, 0.45, 22],
  [4.0, 3.6, 20.5, 0.46, 26],
  [-12.0, 3.7, -22.0, 0.52, 24],
  [-12.5, 3.6, -42.0, 0.5, 26],
  [22.0, 2.8, -17.5, 0.52, 28],
  [39.5, 2.8, -15.6, 0.52, 24],
]

const box = (x0: number, x1: number, z0: number, z1: number): Box => ({ x0, x1, z0, z1 })
const centered = (x: number, z: number, w: number, d: number) => box(x - w / 2, x + w / 2, z - d / 2, z + d / 2)

export const B2_OBSTACLES: Box[] = [
  ...CAFETERIA_PILLARS.map(([x, z]) => centered(x, z, CAFETERIA_PILLAR.w, CAFETERIA_PILLAR.d)),
  ...DINING_TABLES.map((t) => centered(t.x, t.z, t.w, t.d)),
  ...CORRIDOR_BENCHES.map(([x, z]) => centered(x, z, 1.5, 0.5)),
  // 유리 가벽(가림막, z=-36.5) 좌우 고정 칸막이 — 가운데 열린 유리문(x=-14.3..-11.7)만 통과
  box(-16.2, -14.5, -36.6, -36.4),
  box(-11.5, -5.5, -36.6, -36.4),
  // 시온홀·충성홀 앞 전실 유리 가벽 (z=-18.4) 좌우 고정 칸막이 — 가운데 열린 유리문(x=20.7..23.3) 통과
  box(VESTIBULE.x0, 20.5, -18.5, -18.3),
  box(23.5, VESTIBULE.x1, -18.5, -18.3),
  // JDS홀 앞 로비 유리 양문 파티션 (x=33.0) 상·하 고정 칸막이 — 가운데 열린 문(z=-16.8..-14.4) 통과
  box(32.9, 33.1, -18.4, -17.0),
  box(32.9, 33.1, -14.2, -12.8),
  // JDS홀 체크인 흰 테이블 + 사물함 줄 + B1계단 앞 의자 2
  centered(39.4, -17.9, 1.6, 0.65),
  centered(43.8, -13.1, 4.4, 0.55),
  centered(18.6, -23.0, 0.55, 1.1),
]

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
export function constrainB2Camera(cam: { x: number; y: number; z: number }, px: number, pz: number) {
  const h0 = Math.hypot(cam.x - px, cam.z - pz)
  const minR = DREAM_CORE_R + 0.35
  const r = Math.hypot(cam.x, cam.z)
  if (r > 0.001 && r < minR) {
    cam.x *= minR / r
    cam.z *= minR / r
  }
  // 막힌 복도·출입문 뒤로 카메라가 빠져 검은 외부가 보이지 않게 벽 안쪽으로 제한
  if (px > 4.2 && pz >= SOUTH_EAST_PASS.z0 && pz <= SOUTH_EAST_PASS.z1) {
    cam.x = Math.min(cam.x, SOUTH_EAST_PASS.x1 - 0.35)
    cam.z = clamp(cam.z, SOUTH_EAST_PASS.z0 + 0.35, SOUTH_EAST_PASS.z1 - 0.35)
  } else if (px >= -3.4 && px <= 3.4 && pz > 15.4) {
    cam.z = Math.min(cam.z, 26.65)
    if (pz > 19.9) cam.x = Math.max(cam.x, -3.05)
    if (pz < 18.4 || pz > 22.4) cam.x = Math.min(cam.x, 3.05)
  } else if (px >= VESTIBULE.x0 && pz < VESTIBULE.z1 && pz >= VESTIBULE.z0) {
    cam.x = clamp(cam.x, VESTIBULE.x0 + 0.35, pz >= -22.4 && pz <= -19.8 ? 30.25 : VESTIBULE.x1 - 0.35)
    cam.z = clamp(cam.z, VESTIBULE.z0 + 0.35, px >= 20.2 && px <= 23.8 ? EAST_CORR.z1 - 0.35 : VESTIBULE.z1 - 0.35)
  } else if (px >= 6.8 && pz >= EAST_CORR.z0 && pz <= EAST_CORR.z1) {
    cam.x = Math.min(cam.x, EAST_CORR.x1 - 0.35)
    const minZ = px >= 20.2 && px <= 23.8 ? VESTIBULE.z0 + 0.35 : EAST_CORR.z0 + 0.35
    cam.z = clamp(cam.z, minZ, EAST_CORR.z1 - 0.35)
  } else if (pz < NORTH_CORR.z1 && px >= NORTH_CORR.x0 && px <= NORTH_CORR.x1) {
    cam.x = clamp(cam.x, NORTH_CORR.x0 + 0.35, NORTH_CORR.x1 - 0.35)
    cam.z = Math.max(cam.z, NORTH_CORR.z0 + 0.35)
  } else if (pz < -25.0 && pz >= DINING_WING.z0 && px >= DINING_WING.x0 && px <= DINING_WING.x1) {
    cam.x = clamp(cam.x, DINING_WING.x0 + 0.35, DINING_WING.x1 - 0.35)
  } else if (px >= -22.6 && px <= 6.8 && pz >= -25.5 && pz <= -12.0) {
    cam.x = Math.max(cam.x, -22.25)
    if (pz <= -18.4) cam.x = Math.min(cam.x, 6.45)
    if (px > DINING_WING.x1) cam.z = Math.max(cam.z, -25.15)
  }
  const h1 = Math.hypot(cam.x - px, cam.z - pz)
  if (h1 < h0) cam.y += (h0 - h1) * 0.25
  cam.x = clamp(cam.x, FLOOR.x - FLOOR.w / 2 + 0.5, FLOOR.x + FLOOR.w / 2 - 0.5)
  cam.z = clamp(cam.z, FLOOR.z - FLOOR.d / 2 + 0.5, FLOOR.z + FLOOR.d / 2 - 0.5)
  cam.y = clamp(cam.y, Math.min(0.8, b2FloorY(px, pz) + 0.8), CEIL - 0.35)
}
