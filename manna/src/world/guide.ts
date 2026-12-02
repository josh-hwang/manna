import { create } from 'zustand'
import { CHURCH, isWalkable, type Room, type RoomId } from '../config/church'
import { nearestWalkable, type Vec2 } from './movement'

export interface GuideDestination {
  room: RoomId
  label: string
  floor: '1F' | '2F' | 'B1' | 'B2'
  emoji?: string
}

/** 홀별 길잡이 목적지 목록 (일단 모임명 대신 각 홀로 바로 안내/이동) */
export const GUIDE_DESTINATIONS: GuideDestination[] = [
  { room: 'sanctuary', label: '사랑홀', floor: '1F', emoji: '⛪' },
  { room: 'lobby', label: '사랑홀 로비', floor: '1F', emoji: '🏛️' },
  { room: 'duranno', label: '두란노 서점', floor: '1F', emoji: '📚' },
  { room: 'seongyo', label: '선교동 · 두란노홀', floor: '1F', emoji: '🙏' },
  { room: 'outside', label: '사랑홀 앞 광장', floor: '1F', emoji: '🎄' },
  { room: 'sanctuary2f', label: '사랑홀 2층', floor: '2F', emoji: '⛪' },
  { room: 'lobby2f', label: '2층 로비', floor: '2F', emoji: '🏛️' },
  { room: 'duranno2f', label: '두란노 2층 카페', floor: '2F', emoji: '☕' },
  { room: 'cafe', label: '원형커피숍', floor: 'B1', emoji: '☕' },
  { room: 'hwapyeong', label: '화평홀', floor: 'B1', emoji: '🕊️' },
  { room: 'joy', label: '기쁨홀', floor: 'B1', emoji: '✨' },
  { room: 'foyer', label: '화평·기쁨홀 로비', floor: 'B1', emoji: '🚶' },
  { room: 'dream', label: '드림홀', floor: 'B2', emoji: '⭕' },
  { room: 'trinity', label: '트리니티 학생식당', floor: 'B2', emoji: '🍽️' },
  { room: 'visionA', label: '비전홀A', floor: 'B2', emoji: '🚪' },
  { room: 'visionB', label: '비전홀B', floor: 'B2', emoji: '🚪' },
  { room: 'sharon', label: '샤론홀', floor: 'B2', emoji: '🚪' },
  { room: 'chungseong', label: '충성홀', floor: 'B2', emoji: '🚪' },
  { room: 'zion', label: '시온홀', floor: 'B2', emoji: '🚪' },
  { room: 'jds', label: 'JDS홀', floor: 'B2', emoji: '🚪' },
  { room: 'b2', label: '식당 · B2 로비', floor: 'B2', emoji: '🧭' },
  { room: 'b2parking', label: 'B2주차장', floor: 'B2', emoji: '🅿️' },
]

export interface RouteStep {
  from: RoomId
  to: RoomId
  doorAt: Vec2
  pair?: string
}

/**
 * 현재 방(fromRoom)에서 목표 방(toRoom)까지의 최단 문/계단 경유 순서 (BFS).
 * 같은 목적지 방으로 가는 문이 여러 개면 출발 좌표(fromPos)에서 가장 가까운 문을 고른다.
 */
export function findRoomRoute(fromRoom: RoomId, toRoom: RoomId, fromPos: Vec2 = CHURCH.rooms[fromRoom].spawn): RouteStep[] {
  if (fromRoom === toRoom) return []
  const queue: RoomId[] = [fromRoom]
  const prev = new Map<RoomId, { from: RoomId; to: RoomId }>()
  const visited = new Set<RoomId>([fromRoom])

  while (queue.length > 0) {
    const cur = queue.shift()!
    if (cur === toRoom) break
    for (const d of CHURCH.rooms[cur].doors) {
      if (visited.has(d.to)) continue
      visited.add(d.to)
      prev.set(d.to, { from: cur, to: d.to })
      queue.push(d.to)
    }
  }
  if (!visited.has(toRoom)) return []

  const hops: RoomId[] = []
  let node: RoomId | undefined = toRoom
  while (node && node !== fromRoom) {
    hops.unshift(node)
    node = prev.get(node)?.from
  }

  const steps: RouteStep[] = []
  let curRoom = fromRoom
  let curPos: Vec2 = fromPos
  for (const nextRoom of hops) {
    const candidates = CHURCH.rooms[curRoom].doors.filter((d) => d.to === nextRoom)
    let best = candidates[0]
    let bestD = Infinity
    for (const c of candidates) {
      const dist = Math.hypot(c.at[0] - curPos[0], c.at[1] - curPos[1])
      if (dist < bestD) {
        bestD = dist
        best = c
      }
    }
    steps.push({ from: curRoom, to: nextRoom, doorAt: [best.at[0], best.at[1]], pair: best.pair })
    const dest = CHURCH.rooms[nextRoom]
    curPos = (best.pair ? dest.landings?.[best.pair]?.at : undefined) ?? dest.arrivals?.[curRoom] ?? dest.spawn
    curRoom = nextRoom
  }
  return steps
}

/** 문 좌표(wall 바로 안/밖)까지 걸어갈 수 있는 가장 가까운 바닥 지점 */
export function doorWalkTarget(room: Room, doorAt: Vec2): Vec2 {
  if (isWalkable(room, doorAt[0], doorAt[1])) return [doorAt[0], doorAt[1]]
  // doorHit 반경(1.0m) 안의 walkable 지점을 먼저 찾는다
  for (const r of [0.3, 0.55, 0.8]) {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2
      const px = doorAt[0] + Math.cos(a) * r
      const pz = doorAt[1] + Math.sin(a) * r
      if (isWalkable(room, px, pz)) return [px, pz]
    }
  }
  return nearestWalkable(room, doorAt[0], doorAt[1])
}

/**
 * 한 방 안에서 from → goal 까지의 걷기 가능한 바닥 경로 (격자 BFS + 경로 단순화).
 * 0.9m 간격 격자 실패 시 0.5m 격자로 한 번 더 시도한다.
 */
export function findFloorPath(room: Room, from: Vec2, goal: Vec2): Vec2[] {
  const start = isWalkable(room, from[0], from[1]) ? from : nearestWalkable(room, from[0], from[1])
  const end = doorWalkTarget(room, goal)
  if (Math.hypot(end[0] - start[0], end[1] - start[1]) < 0.8) return [start, end]

  for (const stepSize of [1.0, 0.55]) {
    const res = gridBfs(room, start, end, stepSize)
    if (res) return simplifyPath([start, ...res, end], stepSize)
  }
  return [start, end]
}

function gridBfs(room: Room, start: Vec2, end: Vec2, cell: number): Vec2[] | null {
  const si = Math.round((start[0] - room.floor.x) / cell)
  const sj = Math.round((start[1] - room.floor.z) / cell)
  const ei = Math.round((end[0] - room.floor.x) / cell)
  const ej = Math.round((end[1] - room.floor.z) / cell)
  const key = (i: number, j: number) => `${i},${j}`
  const toWorld = (i: number, j: number): Vec2 => [room.floor.x + i * cell, room.floor.z + j * cell]

  const q: [number, number][] = [[si, sj]]
  const seen = new Set<string>([key(si, sj)])
  const parent = new Map<string, [number, number]>()
  const dirs: [number, number][] = [
    [1, 0], [-1, 0], [0, 1], [0, -1],
    [1, 1], [1, -1], [-1, 1], [-1, -1],
  ]

  let found: [number, number] | null = null
  const maxIter = 9000
  let iter = 0

  while (q.length > 0 && iter++ < maxIter) {
    const [i, j] = q.shift()!
    if (Math.abs(i - ei) <= 1 && Math.abs(j - ej) <= 1) {
      found = [i, j]
      break
    }
    for (const [di, dj] of dirs) {
      const ni = i + di, nj = j + dj
      const nk = key(ni, nj)
      if (seen.has(nk)) continue
      const [wx, wz] = toWorld(ni, nj)
      if (!isWalkable(room, wx, wz)) continue
      if (di !== 0 && dj !== 0) {
        const [ax, az] = toWorld(i + di, j)
        const [bx, bz] = toWorld(i, j + dj)
        if (!isWalkable(room, ax, az) || !isWalkable(room, bx, bz)) continue
      }
      seen.add(nk)
      parent.set(nk, [i, j])
      q.push([ni, nj])
    }
  }
  if (!found) return null

  const path: Vec2[] = []
  let cur: [number, number] | undefined = found
  while (cur && (cur[0] !== si || cur[1] !== sj)) {
    path.unshift(toWorld(cur[0], cur[1]))
    cur = parent.get(key(cur[0], cur[1]))
  }
  return path
}

/** 연속된 같은 방향/너무 가까운 점을 줄여 부드러운 꺾은선 경로로 만든다 */
function simplifyPath(pts: Vec2[], minDist: number): Vec2[] {
  const out: Vec2[] = [pts[0]]
  for (let i = 1; i < pts.length; i++) {
    const prev = out[out.length - 1]
    const p = pts[i]
    if (i < pts.length - 1 && Math.hypot(p[0] - prev[0], p[1] - prev[1]) < minDist * 0.75) continue
    out.push(p)
  }
  return out
}

/** 경로를 따라 일정 간격(spacing m)으로 화살표 위치·방향(yaw)을 찍는다 */
export function sampleArrows(pts: Vec2[], spacing = 1.6): { x: number; z: number; yaw: number }[] {
  const arrows: { x: number; z: number; yaw: number }[] = []
  let carry = spacing * 0.45
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i]
    const [bx, bz] = pts[i + 1]
    const len = Math.hypot(bx - ax, bz - az)
    if (len < 1e-4) continue
    const yaw = Math.atan2(bx - ax, bz - az)
    let d = carry
    while (d <= len) {
      const t = d / len
      arrows.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, yaw })
      d += spacing
    }
    carry = d - len
  }
  return arrows
}

interface GuideState {
  targetRoom: RoomId | null
  targetLabel: string | null
  autoWalk: boolean
  startGuide(room: RoomId, label: string, autoWalk?: boolean): void
  setAutoWalk(on: boolean): void
  stopGuide(): void
}

export const useGuide = create<GuideState>((set) => ({
  targetRoom: null,
  targetLabel: null,
  autoWalk: false,
  startGuide(room, label, autoWalk = true) {
    set({ targetRoom: room, targetLabel: label, autoWalk })
  },
  setAutoWalk(on) {
    set({ autoWalk: on })
  },
  stopGuide() {
    set({ targetRoom: null, targetLabel: null, autoWalk: false })
  },
}))
