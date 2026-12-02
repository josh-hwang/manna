/**
 * 1F 선교동 · 두란노홀 — 사용자가 보낸 영상 (KakaoTalk_20261108_183618454.mp4) 재현.
 * 사랑홀 앞 광장 북쪽 길로 나가 → 흰 기둥 연결 통로(지붕) → 돌바닥 안뜰 → 두란노 건물(나무 차양·둥근 계단·노란 함)
 * → 나무 기둥 로비(게시판) → 나무 바닥 흰 벽 복도(비상구) → 노란 벽 앞 공간 → 왼쪽 유리문 큐티나눔방 · 오른쪽 유리문 두란노홀.
 * 교회 안내판: "두란노홀, 한동홀, 큐티나눔방, 샤이닝홀은 선교동 건물에 있습니다."
 * 좌표계: x 서(-) ↔ 동(+), z 북(-) ↔ 남(+). 남쪽 끝이 광장에서 들어오는 곳, 북쪽 끝이 두란노홀. 바닥 y=0.
 * 순수 데이터라 three 없이 테스트한다.
 */
import type { Box } from '../../../config/church'

/** 걸을 수 있는 칸 (x0..x1, z0..z1). 서로 겹치는 곳으로 이어진다 */
export interface Area { name: string; x0: number; x1: number; z0: number; z1: number; indoor: boolean }
export const AREAS: Area[] = [
  { name: '연결 통로', x0: -3, x1: 3, z0: 27.5, z1: 41, indoor: false },
  { name: '안뜰', x0: -13, x1: 13, z0: 9, z1: 28, indoor: false },
  { name: '두란노 건물 입구', x0: -1.8, x1: 1.8, z0: 7, z1: 9.5, indoor: true },
  { name: '로비', x0: -11.6, x1: 11.6, z0: 0.3, z1: 7.7, indoor: true },
  { name: '복도', x0: -2.2, x1: 2.2, z0: -14.2, z1: 0.6, indoor: true },
  { name: '두란노홀 · 큐티나눔방 앞', x0: -9.7, x1: 9.7, z0: -21.7, z1: -13.9, indoor: true },
  { name: '큐티나눔방 문', x0: -6.4, x1: -3.6, z0: -22.6, z1: -21.4, indoor: true },
  { name: '두란노홀 문', x0: 3.6, x1: 6.4, z0: -22.6, z1: -21.4, indoor: true },
  { name: '큐티나눔방', x0: -11.7, x1: -0.3, z0: -33.7, z1: -22.3, indoor: true },
  { name: '두란노홀', x0: 0.3, x1: 11.7, z0: -33.7, z1: -22.3, indoor: true },
]
export const FLOOR = { x: 0, z: 3.5, w: 32, d: 79 }
export const CEIL = 4.5
/** 바깥(통로·안뜰) 카메라 천장 */
export const SKY_CEIL = 12

const inArea = (a: Area, x: number, z: number) => x >= a.x0 && x <= a.x1 && z >= a.z0 && z <= a.z1
export const areaAt = (x: number, z: number): Area | undefined => {
  // 방 이름이 문·통로보다 먼저 잡히게 (작은 칸은 뒤에서 앞으로)
  const hits = AREAS.filter((a) => inArea(a, x, z))
  return hits.find((a) => a.name === '두란노홀' || a.name === '큐티나눔방') ?? hits[0]
}
export const seongyoWalkable = (x: number, z: number) => AREAS.some((a) => inArea(a, x, z))

/** 광장 쪽 출입 (남쪽 끝): 문 · 들어와 서는 곳 */
export const ENTRY_DOOR: [number, number] = [0, 40.4]
export const ENTRY_LAND: [number, number] = [0, 37.5]

/** 벽 (x0..x1, z0..z1, 높이, 종류) — 보이는 벽. 걷기는 AREAS 로 막는다 */
export type WallKind = 'white' | 'stone' | 'yellow' | 'beige' | 'glass'
export const WALLS: { b: Box; h: number; kind: WallKind }[] = [
  // 연결 통로 양옆 (오른쪽은 어두운 유리)
  { b: { x0: -3.4, x1: -3.1, z0: 28, z1: 41 }, h: 4.5, kind: 'white' },
  { b: { x0: 3.1, x1: 3.3, z0: 28, z1: 41 }, h: 4.5, kind: 'glass' },
  // 안뜰 양옆 4층 베이지 건물
  { b: { x0: -30, x1: -13.3, z0: 8.3, z1: 28 }, h: 14, kind: 'beige' },
  { b: { x0: 13.3, x1: 30, z0: 8.3, z1: 28 }, h: 14, kind: 'beige' },
  { b: { x0: -30, x1: -3.4, z0: 28, z1: 30 }, h: 10, kind: 'beige' },
  { b: { x0: 3.3, x1: 30, z0: 28, z1: 30 }, h: 10, kind: 'beige' },
  // 두란노 건물 앞면 (가운데 유리문 x -1.8..1.8)
  { b: { x0: -14, x1: -1.8, z0: 7.9, z1: 8.3 }, h: 14, kind: 'beige' },
  { b: { x0: 1.8, x1: 14, z0: 7.9, z1: 8.3 }, h: 14, kind: 'beige' },
  // 로비 옆벽 · 북벽 (복도 입구 x -2.5..2.5)
  { b: { x0: -12, x1: -11.7, z0: 0, z1: 8 }, h: CEIL, kind: 'white' },
  { b: { x0: 11.7, x1: 12, z0: 0, z1: 8 }, h: CEIL, kind: 'white' },
  { b: { x0: -12, x1: -2.5, z0: 0, z1: 0.3 }, h: CEIL, kind: 'white' },
  { b: { x0: 2.5, x1: 12, z0: 0, z1: 0.3 }, h: CEIL, kind: 'white' },
  // 나무 바닥 흰 벽 복도
  { b: { x0: -2.8, x1: -2.5, z0: -14, z1: 0 }, h: CEIL, kind: 'white' },
  { b: { x0: 2.5, x1: 2.8, z0: -14, z1: 0 }, h: CEIL, kind: 'white' },
  // 노란 벽 앞 공간
  { b: { x0: -10.3, x1: -2.5, z0: -14.3, z1: -14 }, h: CEIL, kind: 'yellow' },
  { b: { x0: 2.5, x1: 10.3, z0: -14.3, z1: -14 }, h: CEIL, kind: 'yellow' },
  { b: { x0: -10.3, x1: -10, z0: -22, z1: -14 }, h: CEIL, kind: 'yellow' },
  { b: { x0: 10, x1: 10.3, z0: -22, z1: -14 }, h: CEIL, kind: 'yellow' },
  // 방 앞 벽 (유리문 x -6.5..-3.5 · 3.5..6.5)
  { b: { x0: -12.3, x1: -6.5, z0: -22.3, z1: -22 }, h: CEIL, kind: 'yellow' },
  { b: { x0: -3.5, x1: 3.5, z0: -22.3, z1: -22 }, h: CEIL, kind: 'yellow' },
  { b: { x0: 6.5, x1: 12.3, z0: -22.3, z1: -22 }, h: CEIL, kind: 'yellow' },
  // 큐티나눔방 · 두란노홀 (가운데 칸막이)
  { b: { x0: -12.3, x1: -12, z0: -34.3, z1: -22.3 }, h: CEIL, kind: 'white' },
  { b: { x0: 12, x1: 12.3, z0: -34.3, z1: -22.3 }, h: CEIL, kind: 'white' },
  { b: { x0: -12.3, x1: 12.3, z0: -34.3, z1: -34 }, h: CEIL, kind: 'white' },
  { b: { x0: -0.15, x1: 0.15, z0: -34, z1: -22.3 }, h: CEIL, kind: 'white' },
]
/** 유리문 (x 가운데, z, 폭) */
export const GLASS_DOORS: [number, number, number][] = [[0, 8.1, 3.6], [-5, -22.15, 3], [5, -22.15, 3]]

/** 나무 기둥 (로비) · 반지름 */
export const PILLAR: [number, number] = [-6, 4]
export const PILLAR_R = 0.6
/** 안뜰 나무 */
export const TREES: [number, number][] = [[-10, 12], [10.5, 13], [-10.5, 24], [10, 25]]
/** 노란 함 (두란노 건물 입구 오른쪽) */
export const YELLOW_BOX: [number, number] = [4.5, 10]
/** 큐티나눔방 테이블 (x, z) · 크기 */
export const QT_TABLES: [number, number][] = [[-8.5, -27], [-3.5, -27], [-8.5, -31], [-3.5, -31]]
export const QT_TABLE = { w: 2.6, d: 1.6, h: 0.74 }
/** 두란노홀 의자 줄 (화면 = 북쪽 벽을 본다): x 범위, z 줄 */
export const HALL_ROWS = Array.from({ length: 4 }, (_, i) => -30 + i * 1.6)
export const HALL_SECTIONS: [number, number][] = [[1.6, 5.4], [6.6, 10.6]]
/** 두란노홀 화면 (북쪽 벽) */
export const HALL_SCREEN = { x: 6, z: -33.8, w: 6, h: 2.6, y: 1.9 }

const box = (x0: number, x1: number, z0: number, z1: number): Box => ({ x0, x1, z0, z1 })
export const SEONGYO_OBSTACLES: Box[] = [
  box(PILLAR[0] - PILLAR_R, PILLAR[0] + PILLAR_R, PILLAR[1] - PILLAR_R, PILLAR[1] + PILLAR_R),
  ...TREES.map(([x, z]) => box(x - 0.4, x + 0.4, z - 0.4, z + 0.4)),
  box(YELLOW_BOX[0] - 0.5, YELLOW_BOX[0] + 0.5, YELLOW_BOX[1] - 0.5, YELLOW_BOX[1] + 0.5),
  ...QT_TABLES.map(([x, z]) => box(x - QT_TABLE.w / 2, x + QT_TABLE.w / 2, z - QT_TABLE.d / 2, z + QT_TABLE.d / 2)),
  ...HALL_SECTIONS.map(([x0, x1]) => box(x0, x1, HALL_ROWS[0] - 0.3, HALL_ROWS[HALL_ROWS.length - 1] + 0.3)),
]

/** 점광원 [x, y, z, 세기, 거리] — 6개 */
export const LIGHTS: [number, number, number, number, number][] = [
  [0, 4.1, 4, 0.5, 16],
  [0, 4.1, -7, 0.45, 12],
  [0, 4.1, -18, 0.5, 14],
  [-6, 4.1, -28, 0.5, 14],
  [6, 4.1, -28, 0.5, 14],
  [0, 6, 18, 0.3, 30],
]

/** 장소 이름 (HUD 등) */
export function seongyoArea(x: number, z: number): string {
  return areaAt(x, z)?.name ?? '두란노홀 가는 길'
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
/** 카메라: 서 있는 칸(조금 넓힌) 안, 막혀서 뒤로 못 간 만큼 위로. 실내는 천장 아래 */
export function constrainSeongyoCamera(cam: { x: number; y: number; z: number }, px: number, pz: number) {
  const a = areaAt(px, pz)
  if (!a) return
  const h0 = Math.hypot(cam.x - px, cam.z - pz)
  const pad = a.indoor ? 0.2 : 0.8
  // 복도·통로는 앞뒤로 길게 볼 수 있게 이웃 칸까지
  const z0 = a.name === '복도' ? -21.5 : a.name === '연결 통로' ? 9 : a.z0
  const z1 = a.name === '복도' ? 7.5 : a.name === '안뜰' ? 40 : a.z1
  cam.x = clamp(cam.x, a.x0 - pad, a.x1 + pad)
  cam.z = clamp(cam.z, z0 - pad, z1 + pad)
  const h1 = Math.hypot(cam.x - px, cam.z - pz)
  if (h1 < h0) cam.y += (h0 - h1) * 0.6
  cam.y = clamp(cam.y, 0.8, a.indoor ? CEIL - 0.35 : SKY_CEIL)
}
