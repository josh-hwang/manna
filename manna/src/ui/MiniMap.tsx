/**
 * 왼쪽 위 작은 '🗺 약도' 버튼 → 층별(B2·B1·1F·2F) 간단한 약도. 장소를 누르면 바로 그곳으로 이동한다(점프).
 * 약도 모양은 사용자가 준 교회 약도를 단순하게 옮긴 것 (위 = 북, 아래 = 지상주차장 쪽).
 */
import { useState } from 'react'
import { CHURCH, type RoomId } from '../config/church'
import { usePlayer } from '../state/player'
import { TREE, TREE_SPOT } from '../world/rooms/lobby/layout'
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
}

/** 꼭짓점 목록 → 닫힌 경로 + 감싸는 상자 */
function poly(pts: [number, number][], lx?: number, ly?: number): MapShape {
  const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1])
  const x = Math.min(...xs), y = Math.min(...ys)
  return { kind: 'path', d: `M${pts.map((q) => q.join(' ')).join(' L')} Z`, box: { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }, lx, ly }
}
const rect = (x: number, y: number, w: number, h: number): MapShape =>
  poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]])

/*
 * 약도 그림은 교회 공식 층별 약도(docs/reference/phase2/floor-b1.jpg · floor-1f.jpg)를 그대로 줄여 옮겼다 (위 = 북).
 * 층마다 먼저 건물 전체 윤곽(BUILDING)을 한 덩어리로 그리고(조각 사이 선 없이 이어진다), 그 위에 갈 수 있는 곳(MAP_PLACES)을 얹는다.
 * 약도에 있지만 아직 없는 방은 이름만 흐리게(ROOM_NAMES).
 */
// ---- B1: 원형커피숍(원) · 서쪽 부채꼴(도서관·열람실·상담센터) · 북쪽 복도 → 숙소동 · 동쪽 화평홀·기쁨홀 로비 · 남동 서점 · 별관(러빙핸드·경찬홀) ----
const B1_CAFE = { cx: 50, cy: 84.6, r: 15.5 }
const B1_FOYER: [number, number][] = [[60.8, 34.7], [117.4, 34.7], [117.4, 112.5], [94.2, 118.4], [86.4, 114.4], [86.4, 118.4], [71.7, 118.4], [71.7, 114.4], [58.5, 114.4], [58.5, 103.5], [60.8, 103.5]]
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
const pathOf = (s: MapShape) => (s.kind === 'path' ? s.d : '')
const P = (pts: [number, number][]) => pathOf(poly(pts))
export const BUILDING: Record<Floor, OutlinePiece[]> = {
  B2: [{ d: P([[14, 6], [190, 6], [190, 144], [14, 144]]) }],
  B1: [
    { c: { cx: B1_CAFE.cx, cy: B1_CAFE.cy, r: 18.6 } },
    { d: 'M26.1 113.1 L21.6 108.6 L17.9 103.4 L15.2 97.7 L13.4 91.6 L12.8 85.2 L13.2 78.9 L14.7 72.7 L17.3 66.9 L20.7 61.6 L25.1 57 L40.1 73.7 L38.4 75.5 L37 77.6 L36 79.9 L35.4 82.3 L35.3 84.9 L35.5 87.4 L36.2 89.8 L37.3 92.1 L38.7 94.1 L40.5 95.9 Z' },
    { d: P([[17.9, 5.2], [40.7, 5.2], [63.1, 32.7], [43.8, 32.7], [30.6, 16.7], [17.9, 16.7]]) },
    { d: P([[48, 21.1], [53.9, 21.1], [53.9, 68], [48, 68]]) },
    { d: P([[48.4, 100], [54.2, 100], [54.2, 118.7], [48.4, 118.7]]) },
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
  B2: [],
  B1: [
    { x: 25.2, y: 72, t: '도서관' }, { x: 22.5, y: 92, t: '열람실' }, { x: 30, y: 11.5, t: '숙소동' },
    { x: 79, y: 44, t: '믿음홀' }, { x: 104, y: 44, t: '온유홀' }, { x: 108, y: 112, t: '자모실' },
    { x: 139, y: 99, t: '러빙핸드' }, { x: 159, y: 86, t: '경찬홀' }, { x: 51.3, y: 125, t: '↓ 지상주차장' },
  ],
  '1F': [{ x: 66, y: 87, t: '트리니티' }, { x: 102, y: 40, t: '강의동' }, { x: 62, y: 16, t: '꿈터' }],
  '2F': [{ x: 66, y: 87, t: '트리니티' }],
}

/** 약도에 그리지 않는 방 (사용자 요청으로 뺐다): 그 방에 있으면 '나' 표시도 없다 */
export const UNMAPPED_ROOMS: RoomId[] = ['duranno2f']

export const MAP_PLACES: MapPlace[] = [
  // ---- B2 ----
  { label: 'B2 식당 · 로비', room: 'b2', short: 'B2 로비', top: true, floor: 'B2', shape: rect(16, 6, 174, 138) },
  { label: '비전홀 · 샤론홀 복도', room: 'b2', short: '복도', at: [-13.2, -43.5], facing: Math.PI, floor: 'B2', shape: rect(38, 8, 12, 30) },
  { label: '식당', room: 'b2', at: [-11.5, -26.5], facing: Math.PI, floor: 'B2', emoji: '🍽️', shape: rect(18, 42, 34, 28) },
  { label: '드림홀', room: 'dream', floor: 'B2', emoji: '⭕', shape: { kind: 'circle', cx: 66, cy: 102, r: 24 } },
  { label: '비전홀A', room: 'visionA', floor: 'B2', shape: rect(14, 8, 22, 16) },
  { label: '비전홀B', room: 'visionB', floor: 'B2', shape: rect(14, 26, 22, 16) },
  { label: '샤론홀', room: 'sharon', floor: 'B2', shape: rect(52, 14, 22, 14) },
  { label: '트리니티 학생식당', room: 'trinity', short: '학생식당', floor: 'B2', shape: rect(52, 30, 24, 16) },
  { label: '충성홀', room: 'chungseong', floor: 'B2', shape: rect(80, 24, 22, 36) },
  { label: '시온홀', room: 'zion', floor: 'B2', shape: rect(105, 24, 24, 32) },
  { label: 'JDS홀', room: 'jds', floor: 'B2', shape: rect(140, 24, 46, 36) },
  { label: 'B2주차장', room: 'b2parking', floor: 'B2', emoji: '🅿️', shape: rect(102, 84, 84, 56) },
  // ---- B1 ----
  { label: '원형커피숍', room: 'cafe', short: '커피숍', floor: 'B1', emoji: '☕', shape: { kind: 'circle', ...B1_CAFE } },
  { label: '원형커피숍 앞 통로', room: 'cafepass', short: '통로', floor: 'B1', shape: poly([[48.4, 100.5], [54.2, 100.5], [54.2, 118.7], [48.4, 118.7]], 46, 112) },
  { label: '화평홀·기쁨홀 로비', room: 'foyer', short: '복도 로비', top: true, floor: 'B1', shape: poly(B1_FOYER, 89, 40) },
  { label: '화평홀', room: 'hwapyeong', floor: 'B1', shape: poly([[63.9, 65.2], [81, 65.2], [81, 102.4], [63.9, 102.4]]) },
  { label: '기쁨홀', room: 'joy', floor: 'B1', shape: poly([[86.7, 55.9], [116.6, 55.9], [116.6, 104], [86.7, 104]]) },
  // 약도처럼 B1 남동 끝: 로비 유리문 → 지붕길 → 서점
  { label: '두란노 서점 앞 길', room: 'plaza', short: '길', floor: 'B1', shape: poly([[94.2, 118.4], [117.4, 112.5], [124.8, 126.1], [106.9, 135.8]], 110, 125) },
  { label: '두란노 서점', room: 'duranno', short: '서점', floor: 'B1', emoji: '📚', shape: poly([[106.9, 135.8], [124.8, 126.1], [128.6, 131.4], [109.3, 143.8]], 136, 141) },
  // ---- 1F ----
  { label: '사랑홀 앞 광장', room: 'outside', pair: 'plaza-lobby', short: '광장', floor: '1F', emoji: '🎄', shape: { kind: 'circle', ...F_PLAZA } },
  { label: '사랑홀 로비', room: 'lobby', short: '로비', top: true, floor: '1F', shape: F_LOBBY },
  { label: '로비 트리 · 편지', room: 'lobby', at: TREE_SPOT, facing: Math.atan2(TREE.x - TREE_SPOT[0], TREE.z - TREE_SPOT[1]), floor: '1F', emoji: '✉️', shape: { kind: 'circle', cx: 117.5, cy: 92, r: 5 } },
  { label: '사랑홀', room: 'sanctuary', floor: '1F', emoji: '⛪', shape: F_SARANG },
  { label: '지상주차장', room: 'outside', short: '주차장', at: CHURCH.rooms.outside.spawn, facing: CHURCH.rooms.outside.arriveFacing, floor: '1F', emoji: '🅿️', shape: F_PARKING },
  // ---- 2F ----
  { label: '2층 로비', room: 'lobby2f', short: '로비', top: true, floor: '2F', shape: F_LOBBY },
  { label: '사랑홀 2층', room: 'sanctuary2f', floor: '2F', emoji: '⛪', shape: F_SARANG },
]

const FLOORS: Floor[] = ['B2', 'B1', '1F', '2F']

/** 모양의 글자 자리·감싸는 상자 */
export function shapeBox(s: MapShape): { x: number; y: number; w: number; h: number } {
  return s.kind === 'circle' ? { x: s.cx - s.r, y: s.cy - s.r, w: s.r * 2, h: s.r * 2 } : s.box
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

/** 약도에서 고른 곳으로 바로 이동 (앉아 있어도 일어나서) */
export function jumpTo(p: MapPlace) {
  const st = usePlayer.getState()
  if (p.at) {
    usePlayer.setState({
      room: p.room, pos: [...p.at], facing: p.facing ?? st.facing, target: null, pose: 'stand', seated: false, qt: false,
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
  const [open, setOpen] = useState(false)
  const [floor, setFloor] = useState<Floor>(() => floorOf(room))

  const toggle = () => {
    if (!open) setFloor(floorOf(usePlayer.getState().room))
    setOpen(!open)
  }
  const go = (p: MapPlace) => {
    jumpTo(p)
    setOpen(false)
  }
  const places = MAP_PLACES.filter((p) => p.floor === floor)
  // 큰 덩어리를 먼저 그려 작은 곳(트리·홀)이 위에 오게
  const area = (p: MapPlace) => { const b = shapeBox(p.shape); return p.shape.kind === 'circle' ? Math.PI * p.shape.r ** 2 : b.w * b.h }
  const ordered = [...places].sort((a, b) => area(b) - area(a))

  return (
    <div style={{ position: 'fixed', top: 62, left: 12, zIndex: 3, fontFamily: 'inherit' }}>
      <button
        onClick={toggle}
        aria-expanded={open}
        style={{
          border: 0, borderRadius: 999, padding: '8px 14px', fontWeight: 700, fontSize: 13, fontFamily: 'inherit', cursor: 'pointer',
          background: open ? 'var(--ink)' : 'rgba(255,250,242,.94)', color: open ? '#fff' : 'var(--ink)', boxShadow: '0 4px 14px rgba(0,0,0,.25)',
        }}
      >
        🗺 약도
      </button>
      {open && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          style={{
            marginTop: 8, width: 236, maxWidth: 'calc(100vw - 24px)', background: 'rgba(255,250,242,.97)', borderRadius: 16, padding: 10,
            boxShadow: '0 10px 30px rgba(0,0,0,.3)', color: 'var(--ink)',
          }}
        >
          <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
            {FLOORS.map((f) => (
              <button
                key={f}
                onClick={() => setFloor(f)}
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
          <svg viewBox="0 0 200 150" width="100%" role="img" aria-label={`${floor} 약도`} style={{ display: 'block', background: 'var(--cream)', borderRadius: 10 }}>
            {/* 건물 윤곽: 조각마다 굵은 테두리를 먼저, 그 위에 같은 조각을 테두리 없이 채워 조각 사이 선을 지운다 → 한 덩어리 */}
            {[true, false].map((edge) => (
              <g key={edge ? 'edge' : 'fill'} pointerEvents="none">
                {BUILDING[floor].map((b, i) => {
                  const st = edge
                    ? { fill: 'none', stroke: 'var(--brown)', strokeWidth: 2.6, strokeDasharray: b.open ? '3 2' : undefined }
                    : { fill: b.open ? 'var(--sand)' : '#fffaf2', stroke: 'none' }
                  return b.c ? <circle key={i} cx={b.c.cx} cy={b.c.cy} r={b.c.r} {...st} /> : <path key={i} d={b.d} strokeLinejoin="round" {...st} />
                })}
              </g>
            ))}
            {ROOM_NAMES[floor].map((n) => (
              <text key={n.t} x={n.x} y={n.y} fontSize={5.5} textAnchor="middle" fill="var(--brown)" opacity={0.55} pointerEvents="none">{n.t}</text>
            ))}
            {ordered.map((p) => {
              const here = p.room === room && !p.at && p.room !== 'outside' // 바깥은 주차장·광장이 한 방이라 표시하지 않는다
              const fill = here ? 'var(--wood)' : 'var(--wood-light)'
              const common = {
                fill, stroke: 'var(--brown)', strokeWidth: here ? 1.6 : 0.8, strokeLinejoin: 'round' as const, style: { cursor: 'pointer' }, onClick: () => jumpTo(p),
              }
              const b = shapeBox(p.shape)
              const cx = p.shape.kind === 'path' && p.shape.lx !== undefined ? p.shape.lx : b.x + b.w / 2
              const cy = p.shape.kind === 'path' && p.shape.ly !== undefined ? p.shape.ly : b.y + b.h / 2
              const small = p.shape.kind === 'circle' && p.shape.r < 10
              // 글자가 모양 밖으로 넘치지 않게: 좁은 곳은 이모지를 빼고 글자를 줄인다 (글자 자리를 따로 준 곳은 그대로)
              const own = p.shape.kind === 'path' && p.shape.lx !== undefined
              const name = p.short ?? p.label
              const withEmoji = !!p.emoji && (own || b.w > 34)
              const text = `${withEmoji ? `${p.emoji} ` : ''}${name}`
              const fs = own ? 7 : Math.max(4.5, Math.min(7, b.w / (name.length + (withEmoji ? 1.5 : 0))))
              return (
                <g key={p.label}>
                  <title>{p.label}</title>
                  {p.shape.kind === 'path' ? (
                    <path d={p.shape.d} {...common} />
                  ) : (
                    <circle cx={p.shape.cx} cy={p.shape.cy} r={p.shape.r} {...common} />
                  )}
                  {small ? (
                    <text x={cx} y={cy + 3} fontSize={7} textAnchor="middle" pointerEvents="none">{p.emoji}</text>
                  ) : (
                    <text x={cx} y={p.top && !(p.shape.kind === 'path' && p.shape.ly !== undefined) ? b.y + 9 : cy + fs / 3} fontSize={fs} fontWeight={700} textAnchor="middle" fill="var(--ink)" pointerEvents="none" paintOrder="stroke" stroke="#fffaf2" strokeWidth={1.6}>
                      {text}
                    </text>
                  )}
                </g>
              )
            })}
            {/* 지금 내 위치 */}
            {floorOf(room) === floor && (() => {
              const m = toMap(room, pos[0], pos[1])
              if (!m) return null
              return (
                <g pointerEvents="none">
                  <circle cx={m[0]} cy={m[1]} r={6} fill="var(--ink)" opacity={0.18}>
                    <animate attributeName="r" values="4;8;4" dur="1.6s" repeatCount="indefinite" />
                  </circle>
                  <circle cx={m[0]} cy={m[1]} r={3.4} fill="var(--ink)" stroke="#fff" strokeWidth={1.2} />
                  <text x={m[0]} y={m[1] - 6} fontSize={7} fontWeight={700} textAnchor="middle" fill="var(--ink)">나</text>
                </g>
              )
            })()}
          </svg>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 8 }}>
            {places.map((p) => (
              <button
                key={p.label}
                onClick={() => go(p)}
                style={{
                  border: '1px solid var(--wood-light)', borderRadius: 999, padding: '4px 9px', fontSize: 12, fontFamily: 'inherit', cursor: 'pointer',
                  background: p.room === room && !p.at && p.room !== 'outside' ? 'var(--wood-light)' : '#fff', color: 'var(--ink)',
                }}
              >
                {p.emoji ? `${p.emoji} ` : ''}{p.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
