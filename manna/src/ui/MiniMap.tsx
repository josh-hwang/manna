/**
 * 왼쪽 위 작은 '🗺 약도' 버튼 → 층별(B2·B1·1F·2F) 간단한 약도. 장소를 누르면 바로 그곳으로 이동한다(점프).
 * 약도 모양은 사용자가 준 교회 약도를 단순하게 옮긴 것 (위 = 북, 아래 = 지상주차장 쪽).
 */
import { useState } from 'react'
import { CHURCH, type RoomId } from '../config/church'
import { usePlayer } from '../state/player'
import { gazeHeadingDeg, mapRotationDeg } from '../world/camera'
import { useGuide } from '../world/guide'
import { TREE, TREE_SPOT } from '../world/rooms/lobby/layout'
import { useGuideModal } from './GuidePanel'
import { toast } from './Toast'

export type Floor = 'B2' | 'B1' | '1F' | '2F'
/** 약도 위 모양 (viewBox 0 0 200 150): 원, 또는 SVG 경로 d + 그 경로를 감싸는 상자(내 위치 찍기·글자 자리) */
export type MapShape =
  | { kind: 'circle'; cx: number; cy: number; r: number }
  | { kind: 'path'; d: string; box: { x: number; y: number; w: number; h: number }; lx?: number; ly?: number }
export interface MapPlace {
  label: string
  room: RoomId
  /** 문 짝 이름(그 방의 도착 자리) 또는 정확한 자리 */
  pair?: string
  at?: [number, number]
  facing?: number
  floor: Floor
  shape: MapShape
  emoji?: string
  /** 약도 안 짧은 이름 (없으면 label) · 글자를 모양 위쪽에 */
  short?: string
  top?: boolean
  /** 열린 로비·식당 홀처럼 별도 네모/외곽선 없이 바닥 위에 이름만 띄우는 구역 */
  open?: boolean
  /** 계단: 네모 안에 세로선을 여러 개 그어 나타낸다 (교회 약도와 같은 표시) */
  stairs?: boolean
}

/** 꼭짓점 목록 → 닫힌 경로 + 감싸는 상자 */
function poly(pts: [number, number][], lx?: number, ly?: number): MapShape {
  const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1])
  const x = Math.min(...xs), y = Math.min(...ys)
  return { kind: 'path', d: `M${pts.map((q) => q.join(' ')).join(' L')} Z`, box: { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }, lx, ly }
}
const pathOf = (s: MapShape) => (s.kind === 'path' ? s.d : '')
const P = (pts: [number, number][]) => pathOf(poly(pts))

/*
 * 약도 그림은 교회 공식 층별 약도(docs/reference/phase2/floor-b2.jpg · floor-b1.jpg · floor-1f.jpg)를 그대로 줄여 옮겼다 (위 = 북).
 * 층마다 먼저 건물 전체 윤곽(BUILDING)을 한 덩어리로 그리고(조각 사이 선 없이 이어진다), 그 위에 갈 수 있는 곳(MAP_PLACES)을 얹는다.
 * 약도에 있지만 아직 없는 방은 이름만 흐리게(ROOM_NAMES).
 */
// ---- B2: 드림홀(원) · 서쪽 부채꼴(이스라엘홀·평생교육원·음악실·에스더홀) · 북서 날개(비전홀A/B·샤론홀·트리니티·식당) · 동쪽(충성·시온·JDS홀·B2주차장) ----
const B2_DREAM = { cx: 88.0, cy: 92.0, r: 21.5 }
const b2Pt = (r: number, deg: number): [number, number] => [
  Math.round((B2_DREAM.cx + r * Math.cos((deg * Math.PI) / 180)) * 10) / 10,
  Math.round((B2_DREAM.cy + r * Math.sin((deg * Math.PI) / 180)) * 10) / 10,
]
const b2Sector = (r0: number, r1: number, a0: number, a1: number): string => {
  const steps = [0, 0.33, 0.67, 1].map((t) => a0 + (a1 - a0) * t)
  return P([...steps.map((d) => b2Pt(r1, d)), ...[...steps].reverse().map((d) => b2Pt(r0, d))])
}
const B2_WEST_ARC = [178, 168, 158, 147, 136, 125, 114, 102].map((d) => b2Pt(49.0, d))
const B2_PARTITIONS: string[] = [
  b2Sector(30.5, 49.0, 178, 160),
  b2Sector(30.5, 49.0, 160, 141),
  b2Sector(30.5, 49.0, 141, 121),
  b2Sector(30.5, 49.0, 121, 102),
]
const B2_CAFETERIA_D = `M43.5 60.5 L57.5 50.5 L75.5 52.5 L88 53 L105 62.5 L105 72 L${[285, 265, 245, 225, 202, 180].map((d) => b2Pt(29.0, d).join(' ')).join(' L')} L39 93.7 C38.5 82 39.5 70 43.5 60.5 Z`
const B2_PARKING: [number, number][] = [[109.0, 72.5], [175.0, 72.5], [175.0, 132.5], [109.0, 132.5]]
// ---- B1: 원형커피숍(원) · 서쪽 부채꼴(도서관·열람실·상담센터) · 북쪽 복도 → 숙소동 · 동쪽 화평홀·기쁨홀 로비 · 남동 서점 · 별관(러빙핸드·경찬홀) ----
const B1_CAFE = { cx: 50, cy: 84.6, r: 15.5 }
const B1_FOYER: [number, number][] = [[60.8, 34.7], [117.4, 34.7], [117.4, 112.5], [94.2, 118.4], [86.4, 114.4], [86.4, 118.4], [71.7, 118.4], [71.7, 114.4], [58.5, 114.4], [58.5, 103.5], [60.8, 103.5]]
const B1_KUMNURI_WING: [number, number][] = [[55.8, 34.7], [67, 34.7], [67, 56.5], [55.8, 56.5]]
// ---- 1F: 둥근 광장(원) · 서쪽 트리니티 · 남쪽 부채꼴 돌계단 → 지상주차장 · 동쪽 사랑홀 로비(광장 동쪽 호) · 육각형 사랑홀 ----
const F_PLAZA = { cx: 95.6, cy: 85.9, r: 21.4 }
const F_LOBBY: MapShape = {
  kind: 'path',
  d: 'M109.4 69.5 L118 50 L125.5 50 L125.5 118 L118 118 L109.4 102.3 A21.4 21.4 0 0 0 109.4 69.5 Z',
  box: { x: 109.4, y: 50, w: 16.1, h: 68 },
  lx: 119.5, ly: 62,
}
const F_SARANG = poly([[133, 57.6], [158, 70.2], [158, 97.5], [133, 110.8], [126, 105.4], [126, 62.5]], 143, 86)
const F_OUTLINE: [number, number][] = [[40, 4], [70.2, 4], [80, 15.7], [109.2, 28.9], [158.9, 28.9], [158.9, 118.6], [123.9, 118.6], [109.2, 104.4], [85.8, 106.3], [58.5, 74.2], [52.7, 69.3], [52.7, 30.3], [40, 22.5]]
const F_FAN = 'M123.1 110.6 L118.6 114.9 L113.4 118.3 L107.8 120.8 L101.8 122.4 L95.6 122.9 L89.4 122.4 L83.4 120.8 L77.7 118.3 L72.6 114.9 L68 110.6 L79.6 100.2 L82.3 102.7 L85.2 104.6 L88.5 106.1 L92 107 L95.6 107.3 L99.2 107 L102.6 106.1 L105.9 104.6 L108.9 102.7 L111.5 100.2 Z'
const F_PARKING = poly([[58.5, 128], [142.4, 128], [142.4, 149], [58.5, 149]], 100, 140)

/** 층별 건물 윤곽 조각: 원(c) 또는 경로(d). 바깥 주차장처럼 지붕 없는 곳은 open */
export interface OutlinePiece { d?: string; c?: { cx: number; cy: number; r: number }; open?: boolean }
export const BUILDING: Record<Floor, OutlinePiece[]> = {
  B2: [
    { c: { cx: B2_DREAM.cx, cy: B2_DREAM.cy, r: 29.0 } },
    { d: `M29 9.5 L60 9.5 L69.5 21 L85.5 50.5 L92 53 L92 120.5 L94.5 134 L85 134 L85 120.5 L${b2Pt(30.5, 102).join(' ')} L${B2_WEST_ARC[7].join(' ')} ${B2_WEST_ARC.slice(0, 7).reverse().map((p) => `L${p.join(' ')}`).join(' ')} C38.5 82 39.5 70 43.5 60.5 L29 31.5 Z` },
    { d: P([[88.0, 52.0], [105.0, 52.0], [105.0, 44.0], [167.5, 44.0], [167.5, 72.5], [88.0, 72.5]]) },
    { d: P(B2_PARKING) },
  ],
  B1: [
    { c: { cx: B1_CAFE.cx, cy: B1_CAFE.cy, r: 18.6 } },
    { d: 'M26.1 113.1 L21.6 108.6 L17.9 103.4 L15.2 97.7 L13.4 91.6 L12.8 85.2 L13.2 78.9 L14.7 72.7 L17.3 66.9 L20.7 61.6 L25.1 57 L40.1 73.7 L38.4 75.5 L37 77.6 L36 79.9 L35.4 82.3 L35.3 84.9 L35.5 87.4 L36.2 89.8 L37.3 92.1 L38.7 94.1 L40.5 95.9 Z' },
    { d: P([[17.9, 5.2], [40.7, 5.2], [63.1, 32.7], [43.8, 32.7], [30.6, 16.7], [17.9, 16.7]]) },
    { d: P([[48, 21.1], [53.9, 21.1], [53.9, 68], [48, 68]]) },
    { d: P([[48.4, 100], [54.2, 100], [54.2, 118.7], [48.4, 118.7]]) },
    { d: P(B1_KUMNURI_WING) },
    { d: P(B1_FOYER) },
    { d: P([[94.2, 118.4], [117.4, 112.5], [124.8, 126.1], [106.9, 135.8]]) },
    { d: P([[106.9, 135.8], [124.8, 126.1], [128.6, 131.4], [109.3, 143.8]]) },
    { d: P([[116.5, 117], [142.2, 108.2], [143.8, 111.3], [119, 123.3]]) },
    { d: P([[119.7, 86.2], [139.9, 76.5], [158.5, 114], [141.4, 123.7]]) },
    { d: P([[147.6, 104.8], [159.2, 98.5], [160.5, 101.3], [149.2, 107.5]]) },
    { d: P([[142.2, 73.8], [154.6, 65.2], [161.6, 65.2], [176.6, 102.4], [162.7, 111.7], [156.2, 100.1], [142.2, 86.2]]) },
  ],
  '1F': [
    { d: pathOf(F_PARKING), open: true },
    { d: P(F_OUTLINE) },
    { c: { cx: F_PLAZA.cx, cy: F_PLAZA.cy, r: 41.9 } },
    { d: F_FAN },
  ],
  '2F': [
    { d: P(F_OUTLINE) },
    { c: { cx: F_PLAZA.cx, cy: F_PLAZA.cy, r: 41.9 } },
  ],
}
/** 약도에만 있는 방 이름 (흐리게) */
export const ROOM_NAMES: Record<Floor, { x: number; y: number; t: string }[]> = {
  B2: [
    { x: 75.0, y: 16.5, t: '↗ 숙소동' },
    { x: 87.5, y: 57.5, t: 'VIP홀' },
    { x: 48.9, y: 100.8, t: '이스라엘홀' },
    { x: 53.4, y: 112.8, t: '평생교육원' },
    { x: 61.9, y: 123.2, t: '음악실' },
    { x: 73.4, y: 130.2, t: '에스더홀' },
    { x: 89.5, y: 141.0, t: '↓ B1주차장' },
  ],
  B1: [
    { x: 25.2, y: 72, t: '도서관' }, { x: 22.5, y: 92, t: '열람실' }, { x: 30, y: 11.5, t: '숙소동' },
    { x: 108, y: 112, t: '자모실' },
    { x: 139, y: 99, t: '러빙핸드' }, { x: 159, y: 86, t: '경찬홀' }, { x: 51.3, y: 125, t: '↓ 지상주차장' },
  ],
  '1F': [{ x: 66, y: 87, t: '트리니티' }, { x: 102, y: 40, t: '강의동' }, { x: 62, y: 16, t: '꿈터' }],
  '2F': [{ x: 66, y: 87, t: '트리니티' }],
}

/** 약도에 그리지 않는 방 (사용자 요청으로 뺐다): 그 방에 있으면 '나' 표시도 없다 */
export const UNMAPPED_ROOMS: RoomId[] = ['duranno2f']

export const MAP_PLACES: MapPlace[] = [
  // ---- B2 ----
  {
    label: '식당',
    room: 'b2',
    at: CHURCH.rooms.b2.spawn,
    facing: CHURCH.rooms.b2.arriveFacing,
    emoji: '🍽️',
    open: true,
    floor: 'B2',
    shape: { kind: 'path', d: B2_CAFETERIA_D, box: { x: 39.0, y: 50.5, w: 66.0, h: 43.2 }, lx: 58.0, ly: 67.5 },
  },
  { label: '드림홀', room: 'dream', floor: 'B2', emoji: '⭕', shape: { kind: 'circle', ...B2_DREAM } },
  { label: '비전홀A', room: 'visionA', floor: 'B2', shape: poly([[29.0, 9.5], [48.5, 9.5], [48.5, 32.5], [29.0, 31.5]]) },
  { label: '비전홀B', room: 'visionB', floor: 'B2', shape: poly([[29.0, 31.5], [48.5, 32.5], [57.5, 50.5], [43.5, 60.5]], 44.5, 44.5) },
  { label: '샤론홀', room: 'sharon', floor: 'B2', shape: poly([[61.5, 25.0], [70.5, 20.5], [76.8, 32.0], [67.8, 36.5]]) },
  { label: '트리니티 학생식당', room: 'trinity', short: '학생식당', floor: 'B2', shape: poly([[67.8, 36.5], [76.8, 32.0], [85.0, 47.0], [76.0, 51.5]]) },
  { label: '충성홀', room: 'chungseong', floor: 'B2', shape: poly([[105.0, 44.0], [122.0, 44.0], [122.0, 61.5], [118.0, 63.5], [105.0, 63.5]]) },
  { label: '시온홀', room: 'zion', floor: 'B2', shape: poly([[122.0, 44.0], [138.0, 44.0], [138.0, 61.5], [122.0, 61.5]]) },
  { label: 'JDS홀', room: 'jds', floor: 'B2', shape: poly([[138.0, 44.0], [167.5, 44.0], [167.5, 63.5], [138.0, 63.5]]) },
  { label: 'B2주차장', room: 'b2parking', floor: 'B2', emoji: '🅿️', shape: poly(B2_PARKING, 141.0, 103.0) },
  // ---- B1 ----
  { label: '원형커피숍', room: 'cafe', short: '커피숍', floor: 'B1', emoji: '☕', shape: { kind: 'circle', ...B1_CAFE } },
  { label: '원형커피숍 앞 통로', room: 'cafepass', short: '통로', floor: 'B1', shape: poly([[48.4, 100.5], [54.2, 100.5], [54.2, 118.7], [48.4, 118.7]], 46, 112) },
  { label: '화평홀·기쁨홀 로비', room: 'foyer', short: '복도 로비', top: true, floor: 'B1', shape: poly(B1_FOYER, 89, 40) },
  // B1 북쪽 홀 (실제 도면 반영): 서쪽부터 꿈누리홀 · 믿음홀 · 계단 · 온유홀 (3D 로비 북벽과 같은 순서, 사용자 표시)
  { label: '꿈누리홀', room: 'kumnuri', floor: 'B1', shape: poly([[55.8, 35], [67, 35], [67, 56], [55.8, 56]], 61.4, 51.2) },
  { label: '믿음홀', room: 'mideum', floor: 'B1', shape: poly([[67.5, 35], [84.5, 35], [84.5, 48.5], [67.5, 48.5]]) },
  { label: '온유홀', room: 'onyu', floor: 'B1', shape: poly([[100, 35], [117.2, 35], [117.2, 50], [100, 50]]) },
  // 화평홀 옆 계단실 (B1 로비 북벽 → 1F 사랑홀 로비): 믿음홀 오른쪽(동) 옆, 건물 윤곽 안쪽
  { label: '화평홀 옆 계단 (→ 1F 사랑홀)', room: 'hpstair', short: '계단', stairs: true, floor: 'B1', shape: poly([[85, 35], [96, 35], [96, 43.5], [85, 43.5]]) },
  // 사랑홀 가는 계단 (남, B1 로비 남벽 → 1F 사랑홀 로비 남쪽 계단실, 사용자 영상 IMG_7888): 로비 남쪽 아래에 붙은 작은 칸
  { label: '사랑홀 가는 계단 (→ 1F 사랑홀)', room: 'sarangstair', short: '계단', stairs: true, floor: 'B1', shape: poly([[66, 118.4], [74.5, 118.4], [74.5, 125.6], [66, 125.6]], 70.2, 122) },
  { label: '화평홀', room: 'hwapyeong', floor: 'B1', shape: poly([[63.9, 65.2], [81, 65.2], [81, 102.4], [63.9, 102.4]]) },
  { label: '기쁨홀', room: 'joy', floor: 'B1', shape: poly([[86.7, 55.9], [116.6, 55.9], [116.6, 104], [86.7, 104]]) },
  // 약도처럼 B1 남동 끝: 로비 유리문 → 지붕길 → 서점
  { label: '두란노 서점 앞 길', room: 'plaza', short: '길', floor: 'B1', shape: poly([[94.2, 118.4], [117.4, 112.5], [124.8, 126.1], [106.9, 135.8]], 110, 125) },
  { label: '두란노 서점', room: 'duranno', short: '두란노서점', floor: 'B1', emoji: '📚', shape: poly([[106.9, 135.8], [124.8, 126.1], [128.6, 131.4], [109.3, 143.8]], 118, 137) },
  // ---- 1F ----
  { label: '사랑홀 앞 광장', room: 'outside', pair: 'plaza-lobby', short: '광장', floor: '1F', emoji: '🎄', shape: { kind: 'circle', ...F_PLAZA } },
  { label: '사랑홀 로비', room: 'lobby', short: '로비', top: true, floor: '1F', shape: F_LOBBY },
  { label: '로비 트리 · 편지', room: 'lobby', at: TREE_SPOT, facing: Math.atan2(TREE.x - TREE_SPOT[0], TREE.z - TREE_SPOT[1]), floor: '1F', emoji: '✉️', shape: { kind: 'circle', cx: 117.5, cy: 92, r: 5 } },
  { label: '사랑홀', room: 'sanctuary', floor: '1F', emoji: '⛪', shape: F_SARANG },
  { label: '지상주차장', room: 'outside', short: '주차장', at: CHURCH.rooms.outside.spawn, facing: CHURCH.rooms.outside.arriveFacing, floor: '1F', emoji: '🅿️', shape: F_PARKING },
  { label: '선교동 · 두란노홀', room: 'seongyo', short: '두란노홀', top: true, floor: '1F', emoji: '🙏', shape: poly([[4, 2], [22, 2], [22, 46], [4, 46]]) },
  // ---- 2F ----
  { label: '2층 로비', room: 'lobby2f', short: '로비', top: true, floor: '2F', shape: F_LOBBY },
  { label: '사랑홀 2층', room: 'sanctuary2f', floor: '2F', emoji: '⛪', shape: F_SARANG },
]

const FLOORS: Floor[] = ['B2', 'B1', '1F', '2F']

/** 모양의 글자 자리·감싸는 상자 */
export function shapeBox(s: MapShape): { x: number; y: number; w: number; h: number } {
  return s.kind === 'circle' ? { x: s.cx - s.r, y: s.cy - s.r, w: s.r * 2, h: s.r * 2 } : s.box
}

/** 계단 네모 안 세로선 자리 (약 1.6 간격으로 고르게) */
export function stairLines(b: { x: number; w: number }): number[] {
  const n = Math.max(2, Math.round(b.w / 1.6))
  return Array.from({ length: n - 1 }, (_, i) => b.x + (b.w * (i + 1)) / n)
}

// ---------- 내 위치 ----------
/** 방 좌표 (x, z) → 약도 좌표. 방의 대표 모양(그 방의 첫 장소, at 없는 것)에 방 바닥을 맞춰 넣는다 (x→가로, z→세로, 위 = 북) */
export function toMap(room: RoomId, x: number, z: number): [number, number] | null {
  if (room === 'outside') {
    // 바깥: 광장 원(중심 -40,0 · 반지름 32)을 약도 광장 원에, 돌계단은 부채꼴 계단에, 그 남쪽 주차장은 주차장 칸에
    const k = F_PLAZA.r / 32
    if (z <= 31) return [clampV(F_PLAZA.cx + (x + 40) * k, 2, 198), clampV(F_PLAZA.cy + z * k, 2, 148)]
    if (z <= 41) return [clampV(F_PLAZA.cx + (x + 40) * k, 2, 198), F_PLAZA.cy + 31 * k + ((z - 31) / 10) * (126 - F_PLAZA.cy - 31 * k)]
    return [clampV(100 + (x + 20) * 0.5, 2, 198), clampV(129 + (z - 41) * 0.33, 2, 148)]
  }
  if (room === 'b2') {
    return [clampV(B2_DREAM.cx + x * 1.65, 24, 176), clampV(B2_DREAM.cy + z * 1.4, 8, 142)]
  }
  const p = MAP_PLACES.find((q) => q.room === room && !q.at)
  if (!p) return null
  const f = CHURCH.rooms[room].floor
  if (p.shape.kind === 'circle') {
    const R = room === 'cafe' ? 15 : Math.min(f.w, f.d) / 2
    const k = p.shape.r / R
    return [p.shape.cx + (x - f.x) * k, p.shape.cy + (z - f.z) * k]
  }
  const { x: sx, y: sy, w, h } = p.shape.box
  const u = clampV((x - (f.x - f.w / 2)) / f.w, 0, 1), v = clampV((z - (f.z - f.d / 2)) / f.d, 0, 1)
  return [sx + u * w, sy + v * h]
}
const clampV = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

/**
 * 약도 아래 장소 버튼은 중요한 홀만 (사용자 목록, 이 순서대로). [약도 곳 이름(label), 버튼에 보일 이름]
 * 나머지 곳(로비 · 계단 · 통로 등)은 약도 그림에서 눌러 고를 수 있다.
 */
export const TAB_PLACES: [string, string][] = [
  // B2
  ['드림홀', '드림홀'], ['비전홀A', '비전홀A'], ['비전홀B', '비전홀B'], ['샤론홀', '샤론홀'], ['충성홀', '충성홀'], ['시온홀', '시온홀'], ['JDS홀', 'JDS홀'], ['B2주차장', 'B2 주차장'],
  // B1
  ['원형커피숍', '원형커피숍'], ['화평홀', '화평홀'], ['기쁨홀', '기쁨홀'], ['믿음홀', '믿음홀'], ['온유홀', '온유홀'], ['두란노 서점', '두란노서점'],
  // 1F
  ['사랑홀', '사랑홀'], ['사랑홀 앞 광장', '원형광장'], ['선교동 · 두란노홀', '선교동(두란노홀)'], ['지상주차장', '지상주차장'],
  // 2F
  ['사랑홀 2층', '사랑홀2층'],
]

/** 약도 그림에는 이 낱말이 든 곳 이름을 쓰지 않는다 (사용자 요청) — 칸은 그대로 그리고 눌러서 고를 수 있다 */
export const MAP_HIDDEN_WORDS = ['계단', '복도', '로비', '길', '통로']
export const hideMapName = (name: string) => MAP_HIDDEN_WORDS.some((w) => name.includes(w))

/** 약도에서 고른 곳으로 바로 이동 (앉아 있어도 일어나서) */
export function jumpTo(p: MapPlace) {
  const st = usePlayer.getState()
  if (p.at) {
    const facing = p.facing ?? st.facing
    usePlayer.setState({
      room: p.room,
      pos: [...p.at],
      facing,
      gazeYaw: facing - Math.PI,
      target: null,
      pose: 'stand',
      emote: null,
      seated: false,
      drink: null,
      qt: false,
    })
  } else st.changeRoom(p.room, p.pair)
  toast(`${p.label}(으)로 이동했어요`)
}

/** 그 방이 그려진 약도 층 (서점·지붕길은 약도처럼 B1 에 그렸다), 없으면 방의 층 */
const floorOf = (room: RoomId): Floor => {
  const p = MAP_PLACES.find((q) => q.room === room && !q.at)
  if (p) return p.floor
  const l = CHURCH.rooms[room].floorLabel
  return l === 'B2' || l === 'B1' || l === '2F' ? l : '1F'
}

export default function MiniMap() {
  const room = usePlayer((s) => s.room)
  const pos = usePlayer((s) => s.pos)
  const gazeYaw = usePlayer((s) => s.gazeYaw)
  const viewMode = usePlayer((s) => s.viewMode)
  const toggleView = usePlayer((s) => s.toggleView)
  const guideActive = useGuide((s) => !!s.targetRoom && s.targetRoom !== room)
  const [open, setOpen] = useState(false)
  const [headingUp, setHeadingUp] = useState(true)
  const [floor, setFloor] = useState<Floor>(() => floorOf(room))

  const toggle = () => {
    if (!open) setFloor(floorOf(usePlayer.getState().room))
    setPicked(null)
    setOpen(!open)
  }
  // 약도에서 곳을 먼저 누르고, 그다음 '바로 이동' 또는 '길잡이(바닥 화살표로 동선 안내)'를 고른다 (사용자 요청)
  const [picked, setPicked] = useState<MapPlace | null>(null)
  const pick = (p: MapPlace) => setPicked((q) => (q?.label === p.label ? null : p))
  const jump = (p: MapPlace) => {
    jumpTo(p)
    setPicked(null)
    setOpen(false)
  }
  const guide = (p: MapPlace) => {
    if (p.room === usePlayer.getState().room) toast(`이미 ${p.label}에 있어요`)
    else {
      useGuide.getState().startGuide(p.room, p.label, true)
      toast(`🧭 ${p.label} 동선 안내를 시작합니다`)
    }
    setPicked(null)
    setOpen(false)
  }
  const choiceBtn = (bg: string, fg: string): React.CSSProperties => ({
    flex: 1, border: 0, borderRadius: 999, padding: '7px 0', fontWeight: 700, fontSize: 12, fontFamily: 'inherit', cursor: 'pointer', background: bg, color: fg,
  })
  const places = MAP_PLACES.filter((p) => p.floor === floor)
  // 아래 장소 버튼: 중요한 홀만 (TAB_PLACES 순서)
  const tabPlaces = TAB_PLACES.map(([label, name]) => [places.find((p) => p.label === label), name] as const).filter((x): x is readonly [MapPlace, string] => !!x[0])
  // 큰 덩어리를 먼저 그려 작은 곳(트리·홀)이 위에 오게
  const area = (p: MapPlace) => { const b = shapeBox(p.shape); return p.shape.kind === 'circle' ? Math.PI * p.shape.r ** 2 : b.w * b.h }
  const ordered = [...places].sort((a, b) => area(b) - area(a))
  const meOnFloor = floorOf(room) === floor ? toMap(room, pos[0], pos[1]) : null
  const rotDeg = headingUp && meOnFloor ? mapRotationDeg(gazeYaw) : 0
  const mapTransform = headingUp && meOnFloor
    ? `translate(${100 - meOnFloor[0]}, ${75 - meOnFloor[1]}) rotate(${rotDeg}, ${meOnFloor[0]}, ${meOnFloor[1]})`
    : undefined
  const meDraw: [number, number] | null = meOnFloor ? (headingUp ? [100, 75] : meOnFloor) : null
  const coneDeg = headingUp && meOnFloor ? 0 : gazeHeadingDeg(gazeYaw)

  return (
    <div style={{ position: 'fixed', top: 12, left: 12, zIndex: 3, fontFamily: 'inherit' }}>
      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
        <button
          onClick={toggle}
          aria-expanded={open}
          style={{
            border: 0, borderRadius: 999, padding: '8px 14px', fontWeight: 700, fontSize: 13, fontFamily: 'inherit', cursor: 'pointer',
            background: open || guideActive ? 'var(--ink)' : 'rgba(255,250,242,.94)', color: guideActive ? '#ffd27a' : open ? '#fff' : 'var(--ink)', boxShadow: '0 4px 14px rgba(0,0,0,.25)',
          }}
        >
          {guideActive ? '🧭 약도' : '🗺 약도'}
        </button>
        <button
          onClick={toggleView}
          aria-pressed={viewMode === 'first'}
          // 아이콘만 (사용자 요청): 누를 때마다 1인칭 ↔ 3인칭. 지금 시점은 바탕색(밝음 = 1인칭, 짙음 = 3인칭)과 설명으로
          aria-label={viewMode === 'first' ? '지금 1인칭 — 누르면 3인칭으로' : '지금 3인칭 — 누르면 1인칭으로'}
          title={viewMode === 'first' ? '1인칭 (누르면 3인칭, 단축키 V)' : '3인칭 (누르면 1인칭, 단축키 V)'}
          style={{
            border: 0, borderRadius: 999, width: 36, height: 34, padding: 0, fontSize: 16, lineHeight: 1, fontFamily: 'inherit', cursor: 'pointer',
            display: 'grid', placeItems: 'center',
            background: viewMode === 'first' ? 'rgba(255,250,242,.94)' : 'var(--ink)',
            color: viewMode === 'first' ? 'var(--ink)' : '#fff',
            boxShadow: '0 4px 14px rgba(0,0,0,.25)',
          }}
        >
          {/* 1인칭 = 눈(내 눈으로 본다) · 3인칭 = 사람(내 캐릭터 온몸이 보인다) — 시점마다 다른 아이콘 (사용자 요청) */}
          {viewMode === 'first' ? '👁' : '🧍'}
        </button>
      </div>
      {open && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          style={{
            marginTop: 8, width: 244, maxWidth: 'calc(100vw - 24px)', background: 'rgba(255,250,242,.97)', borderRadius: 16, padding: 10,
            boxShadow: '0 10px 30px rgba(0,0,0,.3)', color: 'var(--ink)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 6, fontSize: 11, color: 'var(--muted)' }}>
            <span>{guideActive ? '🧭 길 안내 중 — 다른 곳을 눌러 바꿀 수 있어요' : '가고 싶은 곳을 누르고 이동 방법을 고르세요'}</span>
            <button
              onClick={() => { setOpen(false); useGuideModal.getState().show() }}
              title="홀별 길잡이 목록"
              style={{ border: 0, borderRadius: 999, padding: '3px 8px', fontSize: 11, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer', background: 'var(--sand)', color: 'var(--ink)', whiteSpace: 'nowrap' }}
            >
              📋 홀 목록
            </button>
          </div>
          <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
            {FLOORS.map((f) => (
              <button
                key={f}
                onClick={() => { setFloor(f); setPicked(null) }}
                aria-pressed={floor === f}
                style={{
                  flex: 1, border: 0, borderRadius: 10, padding: '6px 0', fontWeight: 700, fontSize: 13, fontFamily: 'inherit', cursor: 'pointer',
                  background: floor === f ? 'var(--ink)' : 'var(--sand)', color: floor === f ? '#fff' : 'var(--ink)',
                }}
              >
                {f}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, fontSize: 11, color: 'var(--muted)' }}>
            <span>{headingUp && meOnFloor ? '시선 방향이 위쪽(12시)' : '북쪽(N)이 위쪽'}</span>
            <button
              onClick={() => setHeadingUp((v) => !v)}
              aria-pressed={headingUp}
              style={{
                border: 0, borderRadius: 999, padding: '3px 8px', fontSize: 11, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer',
                background: headingUp ? 'var(--ink)' : 'var(--sand)', color: headingUp ? '#fff' : 'var(--ink)',
              }}
            >
              {headingUp ? '🧭 시선 회전' : '🧭 북쪽 고정'}
            </button>
          </div>
          <svg viewBox="0 0 200 150" width="100%" role="img" aria-label={`${floor} 약도`} style={{ display: 'block', background: 'var(--cream)', borderRadius: 10 }}>
            <g transform={mapTransform}>
              {/* 건물 윤곽: 조각마다 테두리를 먼저, 그 위에 같은 조각을 테두리 없이 채워 조각 사이 선을 지운다 → 한 덩어리 */}
              {[true, false].map((edge) => (
                <g key={edge ? 'edge' : 'fill'} pointerEvents="none">
                  {BUILDING[floor].map((b, i) => {
                    const st = edge
                      ? { fill: 'none', stroke: 'var(--brown)', strokeWidth: 1.5, strokeLinecap: 'round' as const, strokeDasharray: b.open ? '3 2' : undefined }
                      : { fill: b.open ? 'var(--sand)' : '#fffaf2', stroke: 'none' }
                    return b.c ? <circle key={i} cx={b.c.cx} cy={b.c.cy} r={b.c.r} {...st} /> : <path key={i} d={b.d} strokeLinejoin="round" {...st} />
                  })}
                </g>
              ))}
              {floor === 'B2' && (
                <g pointerEvents="none">
                  {B2_PARTITIONS.map((d, i) => (
                    <path key={i} d={d} fill="#f5ede0" stroke="var(--brown)" strokeWidth={0.45} strokeLinejoin="round" opacity={0.8} />
                  ))}
                </g>
              )}
              {ROOM_NAMES[floor].map((n) => (
                <text
                  key={n.t}
                  x={n.x}
                  y={n.y}
                  fontSize={floor === 'B2' ? 4.3 : 5.2}
                  textAnchor="middle"
                  fill="var(--brown)"
                  opacity={0.62}
                  pointerEvents="none"
                  transform={rotDeg ? `rotate(${-rotDeg}, ${n.x}, ${n.y})` : undefined}
                >
                  {n.t}
                </text>
              ))}
              {ordered.map((p) => {
                const here = p.room === room && !p.at && p.room !== 'outside' // 바깥은 주차장·광장이 한 방이라 표시하지 않는다
                const fill = p.open ? (here ? 'rgba(196, 154, 108, 0.16)' : 'rgba(255, 250, 242, 0.01)') : here ? 'var(--wood)' : 'var(--wood-light)'
                const sel = picked?.label === p.label
                const common = {
                  fill,
                  stroke: sel ? 'var(--ink)' : p.open ? 'none' : 'var(--brown)',
                  strokeWidth: sel ? 1.6 : p.open ? 0 : here ? 1.15 : 0.6,
                  strokeLinejoin: 'round' as const,
                  style: { cursor: 'pointer' },
                  onClick: () => pick(p),
                }
                const b = shapeBox(p.shape)
                const cx = p.shape.kind === 'path' && p.shape.lx !== undefined ? p.shape.lx : b.x + b.w / 2
                const cy = p.shape.kind === 'path' && p.shape.ly !== undefined ? p.shape.ly : b.y + b.h / 2
                const small = p.shape.kind === 'circle' && p.shape.r < 10
                // 글자가 모양 밖으로 넘치지 않게: 좁은 곳은 이모지를 빼고 글자를 줄인다 (글자 자리를 따로 준 곳은 그대로)
                const own = p.shape.kind === 'path' && p.shape.lx !== undefined
                const name = p.short ?? p.label
                const withEmoji = !!p.emoji && !p.open && (own || b.w > 34)
                const text = `${withEmoji ? `${p.emoji} ` : ''}${name}`
                const fs = p.open ? 6.5 : own ? Math.min(6.8, Math.max(4.6, b.w / Math.max(2.5, name.length * 0.72))) : Math.max(4.4, Math.min(6.8, b.w / (name.length + (withEmoji ? 1.5 : 0))))
                const ty = p.top && !(p.shape.kind === 'path' && p.shape.ly !== undefined) ? b.y + 9 : cy + fs / 3
                const tRot = rotDeg ? `rotate(${-rotDeg}, ${cx}, ${ty})` : undefined
                return (
                  <g key={p.label}>
                    <title>{p.label}</title>
                    {p.shape.kind === 'path' ? (
                      <path d={p.shape.d} {...common} />
                    ) : (
                      <circle cx={p.shape.cx} cy={p.shape.cy} r={p.shape.r} {...common} />
                    )}
                    {p.stairs && (
                      <g data-stairs={p.room} pointerEvents="none" stroke="var(--brown)" strokeWidth={0.5}>
                        {stairLines(b).map((x) => <line key={x} x1={x} x2={x} y1={b.y} y2={b.y + b.h} />)}
                      </g>
                    )}
                    {small ? (
                      <text x={cx} y={cy + 3} fontSize={7} textAnchor="middle" pointerEvents="none" transform={rotDeg ? `rotate(${-rotDeg}, ${cx}, ${cy + 3})` : undefined}>{p.emoji}</text>
                    ) : hideMapName(name) ? null : (
                      <text x={cx} y={ty} fontSize={fs} fontWeight={700} textAnchor="middle" fill="var(--ink)" pointerEvents="none" paintOrder="stroke" stroke="#fffaf2" strokeWidth={0.9} transform={tRot}>
                        {text}
                      </text>
                    )}
                  </g>
                )
              })}
            </g>
            {/* 지금 내 위치 + 시선 부채꼴 */}
            {meDraw && (
              <g pointerEvents="none">
                <g transform={`translate(${meDraw[0]}, ${meDraw[1]}) rotate(${coneDeg})`}>
                  <path d="M 0 0 L -11 -20 A 23 23 0 0 1 11 -20 Z" fill="var(--wood)" opacity={0.28} />
                  <polygon points="0,-7 -3,-2 3,-2" fill="var(--ink)" />
                </g>
                <circle cx={meDraw[0]} cy={meDraw[1]} r={6} fill="var(--ink)" opacity={0.18}>
                  <animate attributeName="r" values="4;8;4" dur="1.6s" repeatCount="indefinite" />
                </circle>
                <circle cx={meDraw[0]} cy={meDraw[1]} r={3.4} fill="var(--ink)" stroke="#fff" strokeWidth={1.2} />
                <text x={meDraw[0]} y={meDraw[1] + 10} fontSize={6.5} fontWeight={700} textAnchor="middle" fill="var(--ink)" paintOrder="stroke" stroke="#fffaf2" strokeWidth={0.9}>나</text>
              </g>
            )}
            {/* 북쪽(N) 나침반 */}
            <g transform={`translate(184, 16) rotate(${rotDeg})`} pointerEvents="none">
              <circle cx={0} cy={0} r={9} fill="rgba(255,250,242,.9)" stroke="var(--brown)" strokeWidth={0.8} />
              <polygon points="0,-7 -2.2,-1 2.2,-1" fill="#c4476e" />
              <text x={0} y={5.5} fontSize={5.5} fontWeight={700} textAnchor="middle" fill="var(--ink)">N</text>
            </g>
          </svg>
          {/* 고른 곳: 바로 이동 / 길잡이 */}
          {picked && (
            <div role="group" aria-label={`${picked.label}(으)로`} style={{ marginTop: 8, padding: 8, borderRadius: 12, background: '#fff', border: '1px solid var(--wood-light)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, fontSize: 13, fontWeight: 700 }}>
                <span>{picked.emoji ? `${picked.emoji} ` : ''}{picked.label}</span>
                <button aria-label="고르기 취소" onClick={() => setPicked(null)} style={{ border: 0, background: 'transparent', fontSize: 13, cursor: 'pointer', color: 'var(--muted)', fontFamily: 'inherit' }}>✕</button>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button onClick={() => jump(picked)} style={choiceBtn('var(--wood)', '#fff')}>🚀 바로 이동</button>
                <button onClick={() => guide(picked)} title="바닥에 화살표로 길을 그려 따라 걸어가요" style={choiceBtn('var(--ink)', '#ffd27a')}>🧭 길잡이</button>
              </div>
            </div>
          )}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 8 }}>
            {tabPlaces.map(([p, name]) => (
              <button
                key={p.label}
                onClick={() => pick(p)}
                aria-pressed={picked?.label === p.label}
                style={{
                  border: '1px solid var(--wood-light)', borderRadius: 999, padding: '4px 9px', fontSize: 12, fontFamily: 'inherit', cursor: 'pointer',
                  background: p.room === room && !p.at && p.room !== 'outside' ? 'var(--wood-light)' : '#fff', color: 'var(--ink)',
                }}
              >
                {p.emoji ? `${p.emoji} ` : ''}{name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
