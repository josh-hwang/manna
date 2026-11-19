/**
 * 1층 로비 — 교회 약도(docs/reference/phase2/floor-1f.jpg)의 둥근 홀(로툰다).
 * 좌표계: x 서(-)↔동(+), z 북(-)↔남(+), 바닥 y=0. 가운데 (0,0) = B1 원형커피숍 바로 위.
 * 각도 a 는 (x, z) = (r·cos a, r·sin a) — 0° 동쪽(사랑홀), 90° 남쪽(정문), ±180° 서쪽(트리니티), -90° 북쪽(강의동).
 * 순수 데이터라 three 없이 테스트한다.
 */
import type { Box } from '../../../config/church'

/** 둥근 홀 벽 반지름 (걷기는 R-1 안쪽) */
export const R = 15
export const FLOOR = { x: 0, z: 0, w: R * 2, d: R * 2 }

/** 가운데 뚫린 복층 천장 높이 */
export const WEST_H = 9
/** 2층 발코니 링 밑 천장 높이 */
export const BALCONY_H = 4.6
/** 2층 바닥 윗면 (링 두께 포함) */
export const BALCONY_TOP = 5.4
/** 2층 발코니 링 안쪽 가장자리 (유리 난간) — 이 안쪽은 9m 까지 뚫려 있다 */
export const RING_IN = 8.5

export const deg = (d: number) => (d * Math.PI) / 180
/** 각도 a(라디안), 반지름 r 의 점 */
export const polar = (r: number, a: number): [number, number] => [r * Math.cos(a), r * Math.sin(a)]
/** 점 p 에서 홀 가운데(0,0)를 보는 방향 (facing = atan2(dx, dz)) */
export const faceCenter = ([x, z]: [number, number]) => Math.atan2(-x, -z)

export function underBalcony(x: number, z: number): boolean {
  return Math.hypot(x, z) > RING_IN
}

/** 사랑홀 나무 양문 6개 각도 (동쪽 호, 0° 대칭, 18° 간격; 가운데 ±9° 가 정문) */
export const HALL_DOOR_DEG = [-45, -27, -9, 9, 27, 45]
export const MAIN_DOOR_DEG = [-9, 9]
/** 문 지점 반지름 (벽 15, 걷기 끝 14 의 바깥) */
export const DOOR_R = 14.3
export const HALL_DOORS: [number, number][] = HALL_DOOR_DEG.map((d) => polar(DOOR_R, deg(d)))
/** 문 사이 나무 장(위에 TV) 각도 */
export const CABINET_DEG = [-36, -18, 18, 36]
export const CABINET = { w: 1.1, d: 0.6, h: 1.05, r: 14.6 }

/**
 * 서쪽 호 북서·남서 대칭 곡선 계단 (벽을 따라 2F 로 올라간다): 가운데 (0,0), 반지름 rIn..rOut,
 * 각도 a0(발치, 서쪽 가운데 쪽) → a1(꼭대기). 남서 계단은 북서 계단의 z 거울상 (a → -a).
 */
export const SPIRAL_N = { cx: 0, cz: 0, rIn: 11.6, rOut: 14.6, a0: deg(-165), a1: deg(-115), steps: 30 }
export const SPIRAL_S = { ...SPIRAL_N, a0: deg(165), a1: deg(115) }
export type Spiral = typeof SPIRAL_N
export const SPIRALS = [SPIRAL_N, SPIRAL_S]
/** 걸어 올라설 수 있는 첫 단 (발치에서 이 각도까지, 바깥쪽 반지름 FIRST_R 이상) */
export const FIRST_DEG = 3
export const FIRST_R = 12.3

/** 위로 → 2F 문: 첫 단 위 */
export const UP_N = polar(13.15, deg(-165 + 1.5))
export const UP_S = polar(13.15, deg(165 - 1.5))
/** 2F 에서 내려와 도착하는 계단 발치 */
export const FOOT_N = polar(12, deg(-175))
export const FOOT_S = polar(12, deg(175))

/**
 * 곡선 계단 아래 계단실 → B1 원형커피숍 (계단 높은 쪽 밑, 머리 위 2.4m 이상인 곳).
 * 각도 phi 방향으로 바깥(u)으로 내려간다: u0..u1, 폭 ±w/2.
 */
export const PIT_N = { phi: deg(-124), u0: 11.6, u1: 14.6, w: 1.8, steps: 7, rise: 0.27 }
export const PIT_S = { ...PIT_N, phi: deg(124) }
export type Pit = typeof PIT_N
export const PITS = [PIT_N, PIT_S]
/** 계단실 첫 단 문 */
export const DOWN_N = polar(12.1, PIT_N.phi)
export const DOWN_S = polar(12.1, PIT_S.phi)
/** B1 에서 올라와 도착하는 곳 (계단실 입구 안쪽) */
export const B1_N = polar(10.3, PIT_N.phi)
export const B1_S = polar(10.3, PIT_S.phi)

/** 남동 계단 → B1 화평홀·기쁨홀 로비 (벽에 난 계단 입구) */
export const SE_DEG = 62
export const SE_DOOR = polar(DOOR_R, deg(SE_DEG))
export const SE_LANDING = polar(11.8, deg(SE_DEG))

/** 준비 중 문 (이름 붙은 작은 나무문 + 금속 글자): 각도, 이름 */
export const CLOSED_DOORS: { deg: number; name: string }[] = [
  { deg: 180, name: '트리니티' },
  { deg: -90, name: '강의동 · 두란노홀' },
  { deg: -62, name: '꿈아이홀' },
]
/** 준비 중 문 앞 상호작용 지점 */
export const closedSpot = (d: number) => polar(12.6, deg(d))

/** 남쪽 정문: 유리 커튼월 각도 범위 + 회전문 */
export const CURTAIN_DEG = [70, 110]
/** 회전문은 유리벽 바깥쪽에 반쯤 걸친다 (안쪽 카메라 시야를 가리지 않게) */
export const REVOLVING = { x: 0, z: R + 1.0, r: 1.3 }
/** 바깥 부채꼴 넓은 계단 (보이기만) */
export const FRONT_STEPS = { r0: R + 0.3, n: 5, run: 0.6, rise: 0.15, deg0: 60, deg1: 120 }

/** 사랑홀에서 나오면: 동쪽 호 정문 앞 */
export const SANCTUARY_ARRIVAL: [number, number] = [10.5, 0]
/** 처음 들어오는 곳: 회전문 안쪽 */
export const SPAWN: [number, number] = [0, 11]

/** 바닥 가운데 고동 둥근 무늬 */
export const MEDALLION = { x: 0, z: 0, r: 3.5 }

/** 세로 홈 나무 원기둥 (2층 링 앞선 밑) */
export const COLUMN_R = 0.6
export const COLUMNS: [number, number][] = [75, 105, -105, -75].map((d) => polar(8.9, deg(d)))
/** 사랑홀 정문 양옆 하얀 주보·안내 테이블 (각도 ±18°, 접선 방향 = 거의 z) */
export const INFO_TABLES: [number, number][] = [polar(10.65, deg(-18)), polar(10.65, deg(18))]
export const INFO_TABLE = { w: 2, d: 0.7, h: 0.76 }
/** 꽃 장식 화분 (정문 앞 테이블 바깥) */
export const FLOWERS: [number, number][] = [polar(11.3, deg(-3)), polar(11.3, deg(3))]
/** 창가 크림 1인 의자 (남쪽 유리 양옆) */
export const CHAIR_DEG = [74, 80, 100, 106]
export const CHAIR_R = 13
export const CHAIRS: [number, number][] = CHAIR_DEG.map((d) => polar(CHAIR_R, deg(d)))
/** 주보 꽂이 (트리니티 문 양옆) */
export const RACKS: [number, number][] = [polar(14.3, deg(172)), polar(14.3, deg(-172))]
export const RACK = { w: 0.8, d: 0.55, h: 1.5 }

const box = (x0: number, x1: number, z0: number, z1: number): Box => ({ x0, x1, z0, z1 })
const centered = ([x, z]: [number, number], w: number, d: number) => box(x - w / 2, x + w / 2, z - d / 2, z + d / 2)

export const LOBBY_OBSTACLES: Box[] = [
  ...COLUMNS.map((p) => centered(p, COLUMN_R * 2, COLUMN_R * 2)),
  ...INFO_TABLES.map((p) => centered(p, INFO_TABLE.d, INFO_TABLE.w)),
  ...FLOWERS.map((p) => centered(p, 0.6, 0.6)),
  ...CHAIRS.map((p) => centered(p, 0.8, 0.8)),
  ...CABINET_DEG.map((d) => centered(polar(CABINET.r, deg(d)), 1.1, 1.1)),
  ...RACKS.map((p) => centered(p, 0.7, 0.9)),
]

const CL = 0.3

/** 계단실 좌표 (u = phi 방향 거리, v = 옆) */
export function pitUV(p: Pit, x: number, z: number): [number, number] {
  const c = Math.cos(p.phi), s = Math.sin(p.phi)
  return [x * c + z * s, -x * s + z * c]
}
/** 계단 위 위치 t (0 발치 → 1 꼭대기, 범위 밖이면 그 밖 값) */
export function spiralT(s: Spiral, x: number, z: number): number {
  return (Math.atan2(z, x) - s.a0) / (s.a1 - s.a0)
}

/**
 * 곡선 계단 몸체·계단실은 걸을 수 없다. 단, 첫 단(발치에서 FIRST_DEG 까지, 반지름 FIRST_R 이상)과
 * 계단실 첫 단은 걸어 들어갈 수 있고, 거기는 모두 그 문 반경 1m 안이라 서면 바로 2F / B1 로 간다.
 */
export function lobbyWalkable(x: number, z: number): boolean {
  const r = Math.hypot(x, z)
  for (const p of PITS) {
    const [u, v] = pitUV(p, x, z)
    if (u >= p.u0 - CL && Math.abs(v) <= p.w / 2 + CL) {
      if (u < p.u0) return Math.abs(v) <= p.w / 2 // 계단 밑으로 들어가는 입구
      return u <= p.u0 + 1 && Math.abs(v) <= p.w / 2 - CL // 계단실 첫 단
    }
  }
  for (const s of SPIRALS) {
    if (r < s.rIn - CL) continue
    const t = spiralT(s, x, z)
    const clt = CL / ((s.rIn + s.rOut) / 2) / Math.abs(s.a1 - s.a0)
    if (t < 0 || t > 1 + clt) continue
    const first = (FIRST_DEG * Math.PI) / 180 / Math.abs(s.a1 - s.a0)
    if (t <= first && r >= FIRST_R) continue
    return false
  }
  return true
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

/**
 * 로비 카메라: 둥근 벽 안쪽 0.4m 로 클램프.
 * 벽에 막혀 뒤로 못 간 만큼의 절반쯤 위로 올라가 벽 가까이 서도 내 캐릭터 등에 붙지 않는다.
 * 높이는 링 밑(카메라든 나든)이면 4.6 아래, 가운데 복층이면 9 아래.
 */
export function constrainLobbyCamera(cam: { x: number; y: number; z: number }, px: number, pz: number) {
  const h0 = Math.hypot(cam.x - px, cam.z - pz)
  const r = Math.hypot(cam.x, cam.z)
  if (r > R - 0.4) {
    cam.x *= (R - 0.4) / r
    cam.z *= (R - 0.4) / r
  }
  const h1 = Math.hypot(cam.x - px, cam.z - pz)
  if (h1 < h0) cam.y += (h0 - h1) * 0.6
  const low = underBalcony(cam.x, cam.z) || underBalcony(px, pz)
  cam.y = clamp(cam.y, 0.8, low ? BALCONY_H - 0.35 : WEST_H - 0.5)
}
