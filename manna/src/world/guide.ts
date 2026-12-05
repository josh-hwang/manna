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

export interface FindPathOptions {
  /** 막혀서 우회해야 할 좌표 목록 (1초 이상 정체 시 추가) */
  blocked?: Vec2[]
  /** 막힌 좌표를 피하는 반경 (m) */
  avoidRadius?: number
}

function isBlockedPoint(pt: Vec2, start: Vec2, blocked: Vec2[] | undefined, avoidR: number): boolean {
  if (!blocked || blocked.length === 0) return false
  // 출발 바로 직후 반경(0.35m)은 빠져나올 수 있게 허용
  if (Math.hypot(pt[0] - start[0], pt[1] - start[1]) <= 0.35) return false
  return blocked.some((b) => Math.hypot(pt[0] - b[0], pt[1] - b[1]) < avoidR)
}

/** a → b 직선 구간이 장애물·벽·우회 지점을 건드리지 않고 통과 가능한지 확인 */
export function hasLineOfSight(
  room: Room,
  a: Vec2,
  b: Vec2,
  opts?: { blocked?: Vec2[]; avoidRadius?: number; start?: Vec2 },
): boolean {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1])
  if (len < 1e-4) return true
  const steps = Math.max(2, Math.ceil(len / 0.25))
  const avoidR = opts?.avoidRadius ?? 0.85
  const start = opts?.start ?? a
  for (let i = 1; i < steps; i++) {
    const t = i / steps
    const px = a[0] + (b[0] - a[0]) * t
    const pz = a[1] + (b[1] - a[1]) * t
    if (!isWalkable(room, px, pz)) return false
    if (isBlockedPoint([px, pz], start, opts?.blocked, avoidR)) return false
  }
  return true
}

/**
 * 한 방 안에서 from → goal 까지의 걷기 가능한 바닥 경로 (격자 BFS + 시선 직선 단순화).
 * 세밀한 격자([0.75m, 0.45m])를 우선 시도하고, 막힌 우회 지점(blocked)이 있으면 피해 간다.
 */
export function findFloorPath(room: Room, from: Vec2, goal: Vec2, opts?: FindPathOptions): Vec2[] {
  const start = isWalkable(room, from[0], from[1]) ? from : nearestWalkable(room, from[0], from[1])
  const end = doorWalkTarget(room, goal)
  const avoidR = opts?.avoidRadius ?? 0.85
  if (Math.hypot(end[0] - start[0], end[1] - start[1]) < 0.8 && hasLineOfSight(room, start, end, { ...opts, avoidRadius: avoidR, start })) {
    return [start, end]
  }

  for (const stepSize of [0.75, 0.45]) {
    const res = gridBfs(room, start, end, stepSize, opts?.blocked, avoidR)
    if (res) return simplifyPath(room, [start, ...res, end], { blocked: opts?.blocked, avoidRadius: avoidR, start })
  }
  // 우회 반경 조건 때문에 실패했으면 반경을 줄여 재시도
  if (opts?.blocked?.length) {
    for (const stepSize of [0.75, 0.45]) {
      const res = gridBfs(room, start, end, stepSize, opts.blocked, 0.45)
      if (res) return simplifyPath(room, [start, ...res, end], { blocked: opts.blocked, avoidRadius: 0.45, start })
    }
  }
  return [start, end]
}

function gridBfs(room: Room, start: Vec2, end: Vec2, cell: number, blocked?: Vec2[], avoidR = 0.85): Vec2[] | null {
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
  const maxIter = 16000
  let iter = 0

  while (q.length > 0 && iter++ < maxIter) {
    const [i, j] = q.shift()!
    const wcur = toWorld(i, j)
    if (Math.abs(i - ei) <= 1 && Math.abs(j - ej) <= 1 && hasLineOfSight(room, wcur, end, { blocked, avoidRadius: avoidR, start })) {
      found = [i, j]
      break
    }
    for (const [di, dj] of dirs) {
      const ni = i + di, nj = j + dj
      const nk = key(ni, nj)
      if (seen.has(nk)) continue
      const [wx, wz] = toWorld(ni, nj)
      if (!isWalkable(room, wx, wz)) continue
      if (isBlockedPoint([wx, wz], start, blocked, avoidR)) continue
      if (di !== 0 && dj !== 0) {
        const [ax, az] = toWorld(i + di, j)
        const [bx, bz] = toWorld(i, j + dj)
        if (!isWalkable(room, ax, az) || !isWalkable(room, bx, bz)) continue
        if (isBlockedPoint([ax, az], start, blocked, avoidR) || isBlockedPoint([bx, bz], start, blocked, avoidR)) continue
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

/** 연속 점 중 벽·장애물에 걸리지 않는 선에서만 직선으로 단순화한다 */
function simplifyPath(room: Room, pts: Vec2[], opts?: { blocked?: Vec2[]; avoidRadius?: number; start?: Vec2 }): Vec2[] {
  if (pts.length <= 2) return pts
  const out: Vec2[] = [pts[0]]
  let anchor = 0
  while (anchor < pts.length - 1) {
    let next = anchor + 1
    for (let j = pts.length - 1; j > anchor + 1; j--) {
      if (hasLineOfSight(room, pts[anchor], pts[j], opts)) {
        next = j
        break
      }
    }
    out.push(pts[next])
    anchor = next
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
  blockedSpots: Vec2[]
  startGuide(room: RoomId, label: string, autoWalk?: boolean): void
  setAutoWalk(on: boolean): void
  addBlocked(pt: Vec2): void
  clearBlocked(): void
  stopGuide(): void
}

export const useGuide = create<GuideState>((set) => ({
  targetRoom: null,
  targetLabel: null,
  autoWalk: false,
  blockedSpots: [],
  startGuide(room, label, autoWalk = true) {
    set({ targetRoom: room, targetLabel: label, autoWalk, blockedSpots: [] })
  },
  setAutoWalk(on) {
    set({ autoWalk: on })
  },
  addBlocked(pt) {
    set((s) => {
      if (s.blockedSpots.some((b) => Math.hypot(b[0] - pt[0], b[1] - pt[1]) < 0.35)) return s
      return { blockedSpots: [...s.blockedSpots.slice(-11), pt] }
    })
  },
  clearBlocked() {
    set({ blockedSpots: [] })
  },
  stopGuide() {
    set({ targetRoom: null, targetLabel: null, autoWalk: false, blockedSpots: [] })
  },
}))
