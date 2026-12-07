/**
 * 1층 사랑홀 로비 — 교회 약도 1층 + 사용자 사진(청동틀 유리문 입구).
 * 약도의 둥근 곳은 바깥 광장이고, 로비는 광장 쪽 유리문 줄(서쪽, 광장을 따라 살짝 휜다)과
 * 사랑홀 입구 6개(동쪽 곧은 벽) 사이에 남북으로 긴 공간이다. 양 끝(북·남)에 2F 로 올라가는 대칭 곡선 계단.
 * 좌표계: x 서(-)=유리문·광장 ↔ 동(+)=사랑홀, z 북(-)=꿈아이홀·강의동 ↔ 남(+)=화평홀·기쁨홀 계단, 바닥 y=0.
 * 순수 데이터라 three 없이 테스트한다.
 */
import type { Box } from '../../../config/church'

/** 사랑홀 쪽 동쪽 벽 x, 남북 끝 벽 |z| */
export const EAST_X = 8
export const END_Z = 18
/** 광장 쪽 유리문 줄: 중심 (FACADE.cx, 0) 반지름 FACADE.r 인 원(광장 둘레)의 동쪽 호 — 로비 쪽으로 볼록 */
export const PLAZA_FACADE = { cx: -40, r: 32 }
/** 바깥 광장 쪽에서 본 유리문 줄 (광장 둘레) — 바깥(outside) 방이 쓴다 */
export function plazaFacadeX(z: number): number {
  return PLAZA_FACADE.cx + Math.sqrt(PLAZA_FACADE.r * PLAZA_FACADE.r - z * z)
}
/**
 * 로비 안 좌표의 바깥 유리문 줄: 이중 유리문 사이 공간(VESTIBULE.d)을 더한 만큼 로비를 서쪽으로 넓혔다 (사용자 요청) —
 * 그래서 안쪽 유리문 줄이 예전 유리문 자리에 오고, 그 안 로비 넓이는 예전 그대로다.
 */
export const LOBBY_GROW = 5
export const FACADE = { cx: PLAZA_FACADE.cx - LOBBY_GROW, r: PLAZA_FACADE.r }
export function facadeX(z: number): number {
  return FACADE.cx + Math.sqrt(FACADE.r * FACADE.r - z * z)
}

/**
 * 바깥 광장 ↔ 로비 청동틀 유리문 (들어갈 수 있는 문 5곳, 정면 유리문 줄의 칸 가운데): z, 짝 이름. 가운데가 'plaza-lobby'.
 * 로비 쪽 문 = facadeX(z)+0.8, 도착 = +2.8 · 바깥 쪽 문 = facadeX(z)-1, 도착 = -3.4
 */
export const PLAZA_DOORS: { z: number; pair: string }[] = [
  { z: -12, pair: 'plaza-lobby-n2' },
  { z: -4.8, pair: 'plaza-lobby-n1' },
  { z: 0, pair: 'plaza-lobby' },
  { z: 4.8, pair: 'plaza-lobby-s1' },
  { z: 12, pair: 'plaza-lobby-s2' },
]
/**
 * 이중 유리문 (사용자 사진 IMG_7581): 바깥 유리문 줄에서 VESTIBULE.d 안쪽에 같은 곡선으로 안쪽 유리문 줄이 하나 더 있고,
 * 두 줄 사이 공간에 주보·주일신문 비치대(짙은 나무 장)를 둔다. 안쪽 줄은 바깥 문과 같은 z 에 열린 유리 양문(폭 doorW).
 */
export const VESTIBULE = { d: LOBBY_GROW, doorW: 2.2, t: 0.1 } // 사용자 요청: 두 유리문 줄 사이를 조금 더 넓게 (로비도 그만큼 넓혔다)
/** 남북 끝 곡선 계단(서쪽 끝 x -6.6) 앞에서는 안쪽 유리문 줄이 계단을 비켜 그 서쪽으로 휜다 */
const VEST_STAIR_X = -6.95
export const innerGlassX = (z: number) => {
  const a = Math.abs(z), base = facadeX(z) + VESTIBULE.d
  if (a <= 9) return base
  if (a >= 10.4) return Math.min(base, VEST_STAIR_X)
  const from = facadeX(9) + VESTIBULE.d
  return Math.min(base, from + ((VEST_STAIR_X - from) * (a - 9)) / 1.4)
}
/** 안쪽 유리문 줄에서 문(열린 자리)인가 */
export const inInnerDoor = (z: number) => PLAZA_DOORS.some((d) => Math.abs(z - d.z) <= VESTIBULE.doorW / 2)
/** 주보·주일신문 비치대: 문 사이 칸 가운데 z, 길이 (안쪽 유리 앞, 두 줄 사이 공간 쪽) */
// 사용자 요청: 양 끝 가까이 두 개만
export const NEWS_STANDS: { z: number; len: number }[] = [{ z: -15.2, len: 2.4 }, { z: 15.2, len: 2.4 }]
export const NEWS_STAND = { d: 0.6, h: 0.92 }
export const newsStandX = (z: number) => innerGlassX(z) - VESTIBULE.t / 2 - NEWS_STAND.d / 2 - 0.02
/** 바닥 사각형 (유리문 줄이 가장 서쪽으로 물러난 양 끝까지 덮는다; 실제 걷기는 lobbyWalkable 이 유리문 안쪽으로 자른다) */
export const FLOOR = { x: -6, z: 0, w: 28, d: END_Z * 2 }
export const HALF_D = END_Z

/** 건물 천장 높이 (2F 로비 천장) — 사용자 요청으로 층고를 높였다 (1F 6m, 2F 4.8m) */
export const WEST_H = 11.6
/** 1F 천장 = 2F 바닥 밑면 */
export const BALCONY_H = 6
/** 2층 바닥 윗면 */
export const BALCONY_TOP = 6.8
/** 2F 바닥은 로비 전체를 덮는다 (사용자 요청: 뚫린 곳 없이). 남북 끝 곡선 계단 자리만 반원으로 비운다 */
export function underBalcony(_x: number, _z: number): boolean {
  return true
}

export const deg = (d: number) => (d * Math.PI) / 180
/** 점 p 에서 q 를 보는 방향 (facing = atan2(dx, dz)) */
export const faceTo = (p: [number, number], q: [number, number]) => Math.atan2(q[0] - p[0], q[1] - p[1])

/** 사랑홀 나무 양문 6개 (동쪽 벽, 0 대칭, 5m 간격; 가운데 둘이 정문) — 문 지점 x */
export const DOOR_X = EAST_X - 0.8
export const HALL_DOOR_Z = [-12.5, -7.5, -2.5, 2.5, 7.5, 12.5]
export const MAIN_DOOR_Z = [-2.5, 2.5]
export const HALL_DOORS: [number, number][] = HALL_DOOR_Z.map((z) => [DOOR_X, z])
/** 문 사이 나무 장(위에 TV), 동쪽 벽에 붙음 */
export const CABINETS_Z = [-10, -5, 5, 10]
export const CABINET = { w: 1.4, d: 0.6, h: 1.05 }

/**
 * 남북 끝 대칭 곡선 계단 (2F 로): 중심 (cx, cz), 반지름 rIn..rOut, 각도 a0(발치, 로비 가운데 쪽) → a1(꼭대기, 끝 벽 쪽).
 * 점 = (cx + r·cos a, cz + r·sin a). 남쪽은 북쪽의 z 거울상 (cz → -cz, a → -a).
 */
export const SPIRAL_N = { cx: -3, cz: -14, rIn: 1.4, rOut: 3.6, a0: deg(90), a1: deg(270), steps: 36 }
export const SPIRAL_S = { cx: -3, cz: 14, rIn: 1.4, rOut: 3.6, a0: deg(-90), a1: deg(-270), steps: 36 }
export type Spiral = typeof SPIRAL_N
export const SPIRALS = [SPIRAL_N, SPIRAL_S]
/** 걸어 올라설 수 있는 첫 단: 발치에서 FIRST_DEG 까지, 반지름 FIRST_R0..FIRST_R1 */
export const FIRST_DEG = 3
export const FIRST_R0 = SPIRAL_N.rIn + 0.4
export const FIRST_R1 = SPIRAL_N.rOut - 0.3
const at = (s: Spiral, r: number, a: number): [number, number] => [s.cx + r * Math.cos(a), s.cz + r * Math.sin(a)]
const RM = (SPIRAL_N.rIn + SPIRAL_N.rOut) / 2
/** 계단 위 t 지점 (가운데 반지름) */
export const stairAt = (s: Spiral, t: number): [number, number] => at(s, RM, s.a0 + (s.a1 - s.a0) * t)
/** 계단을 내려가는 방향 (facing) — t 지점에서 발치 쪽 */
export const stairDownFacing = (s: Spiral, t: number) => {
  const a = s.a0 + (s.a1 - s.a0) * t, sg = Math.sign(s.a1 - s.a0)
  return Math.atan2(sg * Math.sin(a), -sg * Math.cos(a))
}
export const stairUpFacing = (s: Spiral, t: number) => stairDownFacing(s, t) + Math.PI
/**
 * 곡선 계단을 실제로 걸어서 오르내린다 (순간이동 없음): 1F 는 계단 전체(t 0..1)를 걷고 높이가 단마다 오른다.
 * 꼭대기(t 1) 문을 밟으면 2F 의 같은 계단 위(t STAIR_SWAP_UP)로, 2F 에서 내려오다 t STAIR_DOOR_2F 문을 밟으면 1F 같은 계단 위(t STAIR_SWAP_DOWN)로 — 거의 같은 자리라 이어서 걷는 것처럼 보인다.
 */
export const STAIR_SWAP_UP = 0.9
export const STAIR_SWAP_DOWN = 0.7
export const STAIR_DOOR_2F = 0.6
/** 위로 → 2F 문: 계단 꼭대기 */
export const UP_N = stairAt(SPIRAL_N, 1)
export const UP_S = stairAt(SPIRAL_S, 1)
/** 2F 에서 계단으로 내려와 1F 쪽 계단 위에 이어지는 자리 (내려가는 쪽을 본다) */
export const STAIR_MID_N = stairAt(SPIRAL_N, STAIR_SWAP_DOWN)
export const STAIR_MID_S = stairAt(SPIRAL_S, STAIR_SWAP_DOWN)
/** 계단 디딤판 윗면 높이 (t 0..1, 단마다) */
export const stairFloor = (s: Spiral, t: number) => (t <= 0 ? 0 : t >= 1 ? BALCONY_TOP : (Math.min(s.steps, Math.floor(t * s.steps) + 1) / s.steps) * BALCONY_TOP)
/** 계단 디딤판 위인가 (가운데 띠 r rIn+CL..rOut-CL, t 범위) → 그 계단과 t */
export function onStair(x: number, z: number, t0 = 0, t1 = 1): { s: Spiral; t: number } | null {
  for (const s of SPIRALS) {
    const r = spiralR(s, x, z)
    if (r < s.rIn + 0.3 || r > s.rOut - 0.3) continue
    const t = spiralT(s, x, z)
    if (t >= t0 && t <= t1) return { s, t }
  }
  return null
}
/** 1F 로비 바닥 높이: 계단 위면 디딤판 높이, 아니면 0 */
export function lobbyFloorY(x: number, z: number): number {
  const o = onStair(x, z)
  if (o) return stairFloor(o.s, o.t)
  return pitFloor(x, z) ?? 0
}
/** 2F 바닥 구멍(계단 자리) 위인가 — 카메라가 계단 위로 올라갈 수 있는 곳 */
export function overStairHole(x: number, z: number, m = 0.4): boolean {
  for (const s of SPIRALS) {
    const r = spiralR(s, x, z)
    if (r > s.rOut + m) continue
    const t = spiralT(s, x, z)
    const clt = m / Math.max(r, 1) / Math.abs(s.a1 - s.a0)
    if (t >= -clt && t <= 1 + clt) return true
  }
  return false
}
/** 2F 에서 내려와 도착하는 곳 (계단 발치 앞, 사랑홀 쪽을 본다) */
export const FOOT_N: [number, number] = [-3, -9.4]
export const FOOT_S: [number, number] = [-3, 9.4]

/** 아래로 내려가는 계단실 (끝 벽 쪽으로 내려간다): 남·북 모두 → B1 원형커피숍 (북서·남서 계단) */
export const PIT_N = { x: 3.2, w: 2, z0: -15.4, z1: -END_Z, steps: 7, rise: 0.27 }
export const PIT_S = { x: 3.2, w: 2, z0: 15.4, z1: END_Z, steps: 7, rise: 0.27 }
export type Pit = typeof PIT_N
/** 북쪽 계단실(→ 원형커피숍 북서 계단)은 사용자 요청으로 지웠다 (그 자리는 바닥). 남쪽만 남는다 */
export const PITS = [PIT_N, PIT_S] // 북쪽 계단실은 다시 열었다: 화평홀 옆 계단실(꿈아이홀 · B1 화평홀)로 (사용자 요청 — 남쪽과 같은 모양)
/** 계단실은 걸어서 내려간다: 계단 아래 끝 문 → B1 원형커피숍 계단 위로 이어진다 */
export const DOWN_N: [number, number] = [PIT_N.x, PIT_N.z0 - 1.55]
export const DOWN_S: [number, number] = [PIT_S.x, PIT_S.z0 + 1.55]
/** 아래층에서 계단을 올라와 이어서 서는 곳 (계단실 위쪽 디딤판, 로비 쪽을 본다) */
export const B1_N: [number, number] = [PIT_N.x, PIT_N.z0 + 0.05]
export const B1_S: [number, number] = [PIT_S.x, PIT_S.z0 - 0.05]
/** 계단실 디딤판 위면 그 높이 (단마다 내려간다), 아니면 null */
export function pitFloor(x: number, z: number): number | null {
  for (const p of PITS) {
    const s = Math.sign(p.z1)
    const u = s * (z - p.z0)
    if (u < 0 || Math.abs(x - p.x) > p.w / 2) continue
    const run = Math.abs(p.z1 - p.z0) / p.steps
    return -Math.min(p.steps, Math.floor(u / run) + 1) * p.rise
  }
  return null
}
/** (예전 이름) 남동 계단 = 남쪽 계단실 → 화평홀·기쁨홀 */
export const SE_DOOR = DOWN_S
export const SE_LANDING = B1_S

/** 준비 중 문 (북쪽 끝 벽, 작은 나무문 + 금속 글자). '강의동 · 두란노홀' 문은 사용자 요청으로 지웠다 */
export const CLOSED_DOORS: { x: number; name: string }[] = []
/**
 * 북쪽 끝 벽 '꿈아이홀' 문 → 이제 실제로 열린다: 화평홀 옆 계단실(B1 화평홀·기쁨홀 로비 ↔ 1F, 영상 '화평홀에서 사랑홀 가는길', pair 'lobby-hpstair').
 * 그림은 준비 중 문과 같은 작은 나무문 + 이름
 */
export const HPSTAIR_LOBBY = { x: PIT_N.x, name: '꿈아이홀 · B1 화평홀 계단' }
/** 나무문 대신 남쪽처럼 유리 난간 계단실(PIT_N)로 걸어 내려간다 (사용자 요청): 계단 아래 끝 문 · 올라오면 계단 위쪽 디딤판 */
export const HPSTAIR_LOBBY_DOOR: [number, number] = DOWN_N
export const HPSTAIR_LOBBY_ARRIVAL: [number, number] = B1_N
export const closedSpot = (x: number): [number, number] => [x, -END_Z + 1.4]

/** 유리문 줄: 칸 수 (남북 끝 사이를 고르게), 칸마다 청동 기둥, 홀수 칸은 빨간 손잡이 양문 */
export const GLASS_BAYS = 15
/** 문 위 청동 가로대 높이 / 반투명 띠 높이 */
export const TRANSOM_Y = 3.2
export const FROST = { y0: 1.15, y1: 1.45 }

/** 사랑홀에서 나오면: 정문 앞, 유리문 쪽(서)을 본다 */
export const SANCTUARY_ARRIVAL: [number, number] = [4.6, 0]
/** 처음 들어오는 곳: 가운데 유리문 안쪽, 사랑홀 정문을 본다 */
export const SPAWN: [number, number] = [-3, 0]

/** 바닥 가운데 고동 둥근 무늬 (정문 앞) */
export const MEDALLION = { x: 0.5, z: 0, r: 3 }
/** 바닥 둥근 무늬 가운데 크리스마스트리 (편지를 걸 수 있다): 밑동 반지름 r, 높이 h(별 포함) */
export const TREE = { x: MEDALLION.x, z: MEDALLION.z, r: 1.25, h: 4.7 }
/** 트리 앞(광장 유리문 쪽, 서) '편지 쓰기' 지점 */
export const TREE_SPOT: [number, number] = [TREE.x - 2.2, TREE.z]
/** 트리 잎 바깥 반지름 (높이 y, 바닥 0 기준) — 편지 봉투가 이 겉면에 걸린다 */
export const treeRadiusAt = (y: number) => Math.max(0.12, TREE.r * (1 - (y - 0.45) / (TREE.h - 0.9)))
/** i 번째 편지 자리 (황금각 나선: 아래부터 위로, 위로 갈수록 좁아진다): x, y, z, 바깥을 보는 각 */
export function treeSlot(i: number, n: number): [number, number, number, number] {
  const t = n <= 1 ? 0.5 : i / (n - 1)
  const y = 0.85 + t * 2.75
  const a = i * 2.39996
  const r = treeRadiusAt(y) + 0.06
  return [TREE.x + Math.cos(a) * r, y, TREE.z + Math.sin(a) * r, Math.atan2(Math.cos(a), Math.sin(a))]
}

/** 세로 홈 나무 원기둥 — 사용자 요청으로 없앴다 (로비를 탁 트이게) */
export const COLUMN_R = 0.6
export const COLUMNS: [number, number][] = []
/** 하얀 주보·안내 테이블 (정문 양옆, 긴 쪽이 z) */
export const INFO_TABLES: [number, number][] = [[4.3, -5.2], [4.3, 5.2]]
export const INFO_TABLE = { w: 2, d: 0.7, h: 0.76 }
/** 꽃 장식 (두 정문 사이, 간판 밑) */
export const FLOWERS: [number, number][] = [[EAST_X - 1.1, 0]]
/** 유리문 쪽 크림 1인 의자 (사랑홀 쪽을 본다) */
export const CHAIR_Z = [-7.9, -7.1, 7.1, 7.9] // 이중 유리문 안쪽, 계단 도착 자리를 비켜서
export const CHAIRS: [number, number][] = CHAIR_Z.map((z) => [innerGlassX(z) + 1.1, z]) // 이중 유리문 안쪽 (사용자 사진)
/** 주보 꽂이 (남쪽 끝 벽, 계단과 계단실 사이) */
export const RACKS: [number, number][] = [[0.4, END_Z - 0.4], [1.3, END_Z - 0.4]]
export const RACK = { w: 0.8, d: 0.55, h: 1.5 }
/** 사랑홀 로비 좌(북쪽)·우(남쪽) 계단 옆 안내 게시판 보드 (동쪽 벽 부착, 클릭 및 E키 상호작용) */
export const BULLETIN_BOARDS: { id: 'left' | 'right'; z: number; spot: [number, number]; label: string }[] = [
  { id: 'left', z: -15.4, spot: [EAST_X - 1.5, -15.4], label: '📋 교회 안내 게시판 (좌측 계단 옆)' },
  { id: 'right', z: 15.4, spot: [EAST_X - 1.5, 15.4], label: '📋 교회 안내 게시판 (우측 계단 옆)' },
]

const box = (x0: number, x1: number, z0: number, z1: number): Box => ({ x0, x1, z0, z1 })
const centered = ([x, z]: [number, number], w: number, d: number) => box(x - w / 2, x + w / 2, z - d / 2, z + d / 2)

export const LOBBY_OBSTACLES: Box[] = [
  ...COLUMNS.map((p) => centered(p, COLUMN_R * 2, COLUMN_R * 2)),
  ...INFO_TABLES.map((p) => centered(p, INFO_TABLE.d, INFO_TABLE.w)),
  ...FLOWERS.map((p) => centered(p, 0.6, 0.6)),
  ...CHAIRS.map((p) => centered(p, 0.8, 0.8)),
  ...CABINETS_Z.map((z) => box(EAST_X - CABINET.d, EAST_X, z - CABINET.w / 2, z + CABINET.w / 2)),
  ...RACKS.map((p) => centered(p, RACK.w, RACK.d)),
  ...NEWS_STANDS.map((n) => centered([newsStandX(n.z), n.z], NEWS_STAND.d, n.len)),
  centered([TREE.x, TREE.z], TREE.r * 1.9, TREE.r * 1.9),
]

const CL = 0.3

/** 계단 위 위치 t (0 발치 → 1 꼭대기). 반 바퀴 계단이라 나머지 반 바퀴를 앞뒤로 반씩 나눠 범위 밖 값으로 */
export function spiralT(s: Spiral, x: number, z: number): number {
  const span = Math.abs(s.a1 - s.a0), sg = Math.sign(s.a1 - s.a0)
  let da = sg * (Math.atan2(z - s.cz, x - s.cx) - s.a0)
  const lo = -(2 * Math.PI - span) / 2
  while (da < lo) da += 2 * Math.PI
  while (da >= lo + 2 * Math.PI) da -= 2 * Math.PI
  return da / span
}
export const spiralR = (s: Spiral, x: number, z: number) => Math.hypot(x - s.cx, z - s.cz)

/**
 * 걸을 수 있나: 유리문 줄 안쪽, 곡선 계단 몸체·계단실 밖.
 * 계단 첫 단(발치에서 FIRST_DEG 안)과 계단실 첫 단은 걸어 들어갈 수 있고, 거기는 모두 그 문 반경 1m 안이라 서면 바로 위/아래층으로 간다.
 */
export function lobbyWalkable(x: number, z: number): boolean {
  if (x < facadeX(z) + 0.6) return false
  // 안쪽 유리문 줄 (열린 문 자리만 지나간다)
  if (Math.abs(x - innerGlassX(z)) <= VESTIBULE.t / 2 + CL && !inInnerDoor(z) && Math.abs(z) < END_Z) return false
  for (const p of PITS) {
    const s = Math.sign(p.z1)
    const u = s * (z - p.z0) // 계단실 안쪽으로 들어간 거리
    const v = Math.abs(x - p.x)
    // 계단실 디딤판은 끝까지 걸어 내려간다 (끝 벽 앞 0.3m 까지)
    if (u >= 0 && v <= p.w / 2 + CL) return u <= Math.abs(p.z1 - p.z0) - CL && v <= p.w / 2 - CL
  }
  for (const s of SPIRALS) {
    const r = spiralR(s, x, z)
    if (r < s.rIn - CL || r > s.rOut + CL) continue
    const t = spiralT(s, x, z)
    const clt = CL / r / Math.abs(s.a1 - s.a0)
    if (t < 0 || t > 1 + clt) continue
    // 디딤판 가운데 띠는 발치부터 꼭대기까지 걸어 오른다
    if (t <= 1 && r >= s.rIn + CL && r <= s.rOut - CL) continue
    return false
  }
  return true
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

/**
 * 로비 카메라: 유리문 줄·벽 안쪽 0.4m 로 붙잡고, 막혀서 뒤로 못 간 만큼 위로.
 * 높이는 1F 천장(2F 바닥 밑면) 아래.
 */
export function constrainLobbyCamera(cam: { x: number; y: number; z: number }, px: number, pz: number) {
  const h0 = Math.hypot(cam.x - px, cam.z - pz)
  cam.z = clamp(cam.z, -END_Z + 0.4, END_Z - 0.4)
  cam.x = clamp(cam.x, facadeX(cam.z) + 0.4, EAST_X - 0.4)
  const h1 = Math.hypot(cam.x - px, cam.z - pz)
  if (h1 < h0) cam.y += (h0 - h1) * 0.6
  // 계단 구멍 위에서는 2F 천장까지 (계단을 오르는 모습을 따라간다), 그 밖은 2F 바닥 밑
  // 계단실로 내려가면 카메라도 따라 낮아질 수 있다
  cam.y = clamp(cam.y, Math.min(0.8, (pitFloor(px, pz) ?? 0) + 0.8), overStairHole(cam.x, cam.z) ? WEST_H - 0.35 : BALCONY_H - 0.35)
}
