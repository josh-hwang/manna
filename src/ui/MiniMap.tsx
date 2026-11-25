/**
 * 왼쪽 위 작은 '🗺 약도' 버튼 → 층별(B1·1F·2F) 간단한 약도. 장소를 누르면 바로 그곳으로 이동한다(점프).
 * 약도 모양은 사용자가 준 교회 약도를 단순하게 옮긴 것 (위 = 북, 아래 = 지상주차장 쪽).
 */
import { useEffect, useState } from 'react'
import { create } from 'zustand'
import { CHURCH, type RoomId } from '../config/church'
import { usePlayer } from '../state/player'
import { TREE, TREE_SPOT } from '../world/rooms/lobby/layout'
import { toast } from './Toast'

export type Floor = 'B1' | '1F' | '2F'
export interface MapPlace {
  label: string
  room: RoomId
  /** 문 짝 이름(그 방의 도착 자리) 또는 정확한 자리 */
  pair?: string
  at?: [number, number]
  facing?: number
  floor: Floor
  /** 약도 위 모양 (viewBox 0 0 200 150) */
  shape: { kind: 'rect'; x: number; y: number; w: number; h: number } | { kind: 'circle'; cx: number; cy: number; r: number }
  emoji?: string
  /** 약도 안 짧은 이름 (없으면 label) · 글자를 모양 위쪽에 */
  short?: string
  top?: boolean
}

export const MAP_PLACES: MapPlace[] = [
  // ---- B1 ----
  { label: '원형커피숍', room: 'cafe', short: '커피숍', floor: 'B1', emoji: '☕', shape: { kind: 'circle', cx: 45, cy: 70, r: 32 } },
  { label: '화평홀·기쁨홀 로비', room: 'foyer', short: '복도 로비', top: true, floor: 'B1', shape: { kind: 'rect', x: 84, y: 22, w: 104, h: 108 } },
  { label: '화평홀', room: 'hwapyeong', floor: 'B1', shape: { kind: 'rect', x: 92, y: 46, w: 34, h: 62 } },
  { label: '기쁨홀', room: 'joy', floor: 'B1', shape: { kind: 'rect', x: 142, y: 44, w: 38, h: 66 } },
  // ---- 1F ----
  { label: '사랑홀 앞 광장', room: 'outside', pair: 'plaza-lobby', short: '광장', floor: '1F', emoji: '🎄', shape: { kind: 'circle', cx: 52, cy: 52, r: 30 } },
  { label: '사랑홀 로비', room: 'lobby', short: '로비', top: true, floor: '1F', shape: { kind: 'rect', x: 86, y: 18, w: 22, h: 72 } },
  { label: '로비 트리 · 편지', room: 'lobby', at: TREE_SPOT, facing: Math.atan2(TREE.x - TREE_SPOT[0], TREE.z - TREE_SPOT[1]), floor: '1F', emoji: '✉️', shape: { kind: 'circle', cx: 97, cy: 54, r: 7 } },
  { label: '사랑홀', room: 'sanctuary', floor: '1F', emoji: '⛪', shape: { kind: 'rect', x: 112, y: 14, w: 52, h: 80 } },
  { label: '지상주차장', room: 'outside', short: '주차장', at: CHURCH.rooms.outside.spawn, facing: CHURCH.rooms.outside.arriveFacing, floor: '1F', emoji: '🅿️', shape: { kind: 'rect', x: 10, y: 100, w: 120, h: 40 } },
  { label: '두란노 서점 앞 길', room: 'plaza', short: '길', floor: '1F', shape: { kind: 'rect', x: 134, y: 100, w: 22, h: 40 } },
  { label: '두란노 서점', room: 'duranno', short: '서점', floor: '1F', emoji: '📚', shape: { kind: 'rect', x: 158, y: 100, w: 34, h: 40 } },
  // ---- 2F ----
  { label: '2층 로비', room: 'lobby2f', short: '로비', floor: '2F', shape: { kind: 'rect', x: 70, y: 18, w: 34, h: 76 } },
  { label: '사랑홀 2층', room: 'sanctuary2f', floor: '2F', emoji: '⛪', shape: { kind: 'rect', x: 108, y: 14, w: 60, h: 84 } },
  { label: '두란노 2층 카페', room: 'duranno2f', short: '두란노 카페', floor: '2F', emoji: '☕', shape: { kind: 'rect', x: 140, y: 106, w: 52, h: 34 } },
]

const FLOORS: Floor[] = ['B1', '1F', '2F']

// ---------- 내 위치 · 동선 ----------
/** 방 좌표 (x, z) → 약도 좌표. 방의 대표 모양(그 방의 첫 장소, at 없는 것)에 방 바닥을 맞춰 넣는다 (x→가로, z→세로, 위 = 북) */
export function toMap(room: RoomId, x: number, z: number): [number, number] | null {
  if (room === 'outside') {
    // 바깥은 광장 원(중심 -40,0 · 반지름 32)과 그 남쪽 주차장을 한 그림에 — 광장 원을 약도 원에 맞춘 같은 축척
    const k = 30 / 32
    return [clampV(52 + (x + 40) * k, 2, 198), clampV(52 + z * k, 2, 148)]
  }
  const p = MAP_PLACES.find((q) => q.room === room && !q.at)
  if (!p) return null
  const f = CHURCH.rooms[room].floor
  if (p.shape.kind === 'circle') {
    const R = room === 'cafe' ? 15 : Math.min(f.w, f.d) / 2
    const k = p.shape.r / R
    return [p.shape.cx + (x - f.x) * k, p.shape.cy + (z - f.z) * k]
  }
  const { x: sx, y: sy, w, h } = p.shape
  const u = clampV((x - (f.x - f.w / 2)) / f.w, 0, 1), v = clampV((z - (f.z - f.d / 2)) / f.d, 0, 1)
  return [sx + u * w, sy + v * h]
}
const clampV = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

interface TrailPoint { room: RoomId; x: number; z: number }
const TRAIL_MAX = 400
/** 걸어온 길 (최근 TRAIL_MAX 점, 0.5m 마다) — 앱이 켜져 있는 동안 늘 기록한다 */
export const useTrail = create<{ points: TrailPoint[] }>(() => ({ points: [] }))
export function recordTrail(room: RoomId, x: number, z: number) {
  const pts = useTrail.getState().points
  const last = pts[pts.length - 1]
  if (last && last.room === room && Math.hypot(last.x - x, last.z - z) < 0.5) return
  useTrail.setState({ points: [...pts.slice(-(TRAIL_MAX - 1)), { room, x, z }] })
}
let unsub: (() => void) | null = null
function startTrail() {
  if (unsub) return
  const s = usePlayer.getState()
  recordTrail(s.room, s.pos[0], s.pos[1])
  unsub = usePlayer.subscribe((st) => recordTrail(st.room, st.pos[0], st.pos[1]))
}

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

const floorOf = (room: RoomId): Floor => {
  const l = CHURCH.rooms[room].floorLabel
  return l === 'B1' || l === '2F' ? l : '1F'
}

export default function MiniMap() {
  const room = usePlayer((s) => s.room)
  const pos = usePlayer((s) => s.pos)
  const trail = useTrail((s) => s.points)
  useEffect(startTrail, [])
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
  const area = (p: MapPlace) => (p.shape.kind === 'rect' ? p.shape.w * p.shape.h : Math.PI * p.shape.r ** 2)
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
            {ordered.map((p) => {
              const here = p.room === room && !p.at && p.room !== 'outside' // 바깥은 주차장·광장이 한 방이라 표시하지 않는다
              const fill = here ? 'var(--wood)' : 'var(--wood-light)'
              const common = {
                fill, stroke: 'var(--brown)', strokeWidth: here ? 2 : 1, style: { cursor: 'pointer' }, onClick: () => jumpTo(p),
              }
              const cx = p.shape.kind === 'rect' ? p.shape.x + p.shape.w / 2 : p.shape.cx
              const cy = p.shape.kind === 'rect' ? p.shape.y + p.shape.h / 2 : p.shape.cy
              const small = p.shape.kind === 'circle' && p.shape.r < 10
              return (
                <g key={p.label}>
                  <title>{p.label}</title>
                  {p.shape.kind === 'rect' ? (
                    <rect x={p.shape.x} y={p.shape.y} width={p.shape.w} height={p.shape.h} rx={4} {...common} />
                  ) : (
                    <circle cx={p.shape.cx} cy={p.shape.cy} r={p.shape.r} {...common} />
                  )}
                  {small ? (
                    <text x={cx} y={cy + 3} fontSize={9} textAnchor="middle" pointerEvents="none">{p.emoji}</text>
                  ) : (
                    <text x={cx} y={p.top && p.shape.kind === 'rect' ? p.shape.y + 10 : cy + 3} fontSize={8} fontWeight={700} textAnchor="middle" fill="var(--ink)" pointerEvents="none">
                      {p.emoji ? `${p.emoji} ` : ''}{p.short ?? p.label}
                    </text>
                  )}
                </g>
              )
            })}
            {/* 걸어온 길: 같은 방에서 이어진 점끼리 선으로 (문을 지나면 끊는다) */}
            {(() => {
              const segs: string[] = []
              let cur: string[] = [], prevRoom: RoomId | null = null
              for (const t of trail) {
                const onFloor = floorOf(t.room) === floor
                const m = onFloor ? toMap(t.room, t.x, t.z) : null
                if (!m || t.room !== prevRoom) {
                  if (cur.length > 1) segs.push(cur.join(' '))
                  cur = []
                }
                if (m) cur.push(`${m[0].toFixed(1)},${m[1].toFixed(1)}`)
                prevRoom = t.room
              }
              if (cur.length > 1) segs.push(cur.join(' '))
              return segs.map((pts, i) => (
                <polyline key={i} points={pts} fill="none" stroke="var(--brown)" strokeWidth={1.6} strokeDasharray="3 2" strokeLinecap="round" opacity={0.75} pointerEvents="none" />
              ))
            })()}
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
