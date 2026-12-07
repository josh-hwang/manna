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
  doorY?: number
  pair?: string
}

/**
 * 현재 방(fromRoom)에서 목표 방(toRoom)까지의 최단 문/계단 경유 순서 (BFS).
 * 같은 목적지 방으로 가는 문이 여러 개면 출발 좌표(fromPos)에서 가장 가까운 문을 고른다.
 */
export function findRoomRoute(
  fromRoom: RoomId,
  toRoom: RoomId,
  fromPos: Vec2 = CHURCH.rooms[fromRoom].spawn,
  fromY?: number,
): RouteStep[] {
  if (fromRoom === toRoom) return []
  const queue: RoomId[] = [fromRoom]
  const prev = new Map<RoomId, { from: RoomId; to: RoomId }>()
  const visited = new Set<RoomId>([fromRoom])

  while (queue.length > 0) {
    const cur = queue.shift()!
    if (cur === toRoom) break
    for (const d of CHURCH.rooms[cur].doors) {
      if (visited.has(d.to)) continue
      // 사랑홀 2층은 반드시 2층 로비를 통해서만 (흰 계단 직행 금지 — 새신자 안내용)
      if (toRoom === 'sanctuary2f' && cur === 'sanctuary' && d.to === 'sanctuary2f') continue
      if (toRoom === 'sanctuary2f' && cur === 'sanctuary2f' && d.to === 'sanctuary') continue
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
  let curY: number | undefined = fromY ?? CHURCH.rooms[curRoom].floorY?.(curPos[0], curPos[1])
  for (const nextRoom of hops) {
    const candidates = CHURCH.rooms[curRoom].doors.filter((d) => d.to === nextRoom)
    let best = candidates[0]
    let bestD = Infinity
    for (const c of candidates) {
      // 지금 있는 방에서는 직선거리가 아니라 실제로 걸어가는 거리로 고른다 (벽 너머 가까운 문으로 안내하지 않게)
      const dist = curRoom === fromRoom && candidates.length > 1
        ? walkLength(CHURCH.rooms[curRoom], curPos, [c.at[0], c.at[1]], { startY: curY, goalY: c.y })
        : Math.hypot(c.at[0] - curPos[0], c.at[1] - curPos[1]) + (c.y !== undefined && curY !== undefined ? Math.abs(c.y - curY) : 0)
      if (dist < bestD) {
        bestD = dist
        best = c
      }
    }
    steps.push({ from: curRoom, to: nextRoom, doorAt: [best.at[0], best.at[1]], doorY: best.y, pair: best.pair })
    const dest = CHURCH.rooms[nextRoom]
    const landing = best.pair ? dest.landings?.[best.pair] : undefined
    curPos = landing?.at ?? dest.arrivals?.[curRoom] ?? dest.spawn
    curY = landing?.y ?? dest.floorY?.(curPos[0], curPos[1])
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
  /** 현재 서 있는 층 높이 (겹친 계단실에서 층 구분용) */
  startY?: number
  /** 목표 문/도착 지점 높이 (겹친 계단실에서 층 구분용) */
  goalY?: number
}

function isBlockedPoint(pt: Vec2, start: Vec2, blocked: Vec2[] | undefined, avoidR: number): boolean {
  if (!blocked || blocked.length === 0) return false
  // 출발 바로 직후 반경(0.35m)은 빠져나올 수 있게 허용
  if (Math.hypot(pt[0] - start[0], pt[1] - start[1]) <= 0.35) return false
  return blocked.some((b) => Math.hypot(pt[0] - b[0], pt[1] - b[1]) < avoidR)
}

/** a → b 직선을 따라 걸을 수 있는가 (0.15m 간격으로 확인) — 벽·장애물을 가로지르는 지름길을 막는다 */
export function clearLine(room: Room, a: Vec2, b: Vec2): boolean {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1])
  const n = Math.max(1, Math.ceil(len / 0.15))
  for (let i = 1; i < n; i++) {
    const t = i / n
    if (!isWalkable(room, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)) return false
  }
  return true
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
  const steps = Math.max(2, Math.ceil(len / 0.15))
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

/** U자형 다층 계단실(hpstair·sarangstair) 층간 경로를 계단 참·경사를 따라 생성한다 */
function uStairPath(room: Room, from: Vec2, goal: Vec2, opts?: FindPathOptions): Vec2[] {
  const FLIGHT_Z0 = 1.5
  const FLIGHT_Z1 = 5.5
  const NORTH_Z = 0.9
  const SOUTH_Z = 6.2
  const W_X = -1.45
  const E_X = 1.45
  // hpstair: E(+1.45) 남→북 오름, W(-1.45) 북→남 오름 / sarangstair: 정반대
  const upNorthX = room.id === 'hpstair' ? E_X : W_X
  const upSouthX = room.id === 'hpstair' ? W_X : E_X
  const avoidR = opts?.avoidRadius ?? 0.85
  const blocked = opts?.blocked

  const pushPt = (pts: Vec2[], p: Vec2) => {
    const last = pts[pts.length - 1]
    if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) >= 0.05) pts.push(p)
  }

  // 계단 폭(2.5m) 안에서 장애물을 피하는 X 레인을 선택한다
  const pickLaneX = (baseX: number, zA: number, zB: number): number => {
    if (!blocked?.length) return baseX
    const zMin = Math.min(zA, zB) - 0.3
    const zMax = Math.max(zA, zB) + 0.3
    for (const offset of [0, -0.65, 0.65]) {
      const cx = baseX + offset
      const hits = blocked.some((b) => b[1] >= zMin && b[1] <= zMax && Math.abs(b[0] - cx) < Math.min(avoidR, 0.75))
      if (!hits) return cx
    }
    return baseX
  }

  const traceY = (x: number, zA: number, zB: number, y0: number): number => {
    if (!room.floorY) return y0
    let y = y0
    const steps = 8
    for (let i = 1; i <= steps; i++) {
      y = room.floorY(x, zA + ((zB - zA) * i) / steps, y)
    }
    return y
  }

  let cy = opts?.startY ?? room.floorY?.(from[0], from[1]) ?? 0
  const goalY = opts?.goalY ?? cy
  const pts: Vec2[] = [[from[0], from[1]]]
  let cx = from[0]
  let cz = from[1]

  for (let step = 0; step < 12; step++) {
    if (Math.abs(goalY - cy) < 0.8 && cz >= FLIGHT_Z1) break
    const goingUp = goalY > cy
    if (cz >= FLIGHT_Z1) {
      const baseX = goingUp ? upNorthX : upSouthX
      const fx = pickLaneX(baseX, FLIGHT_Z0, FLIGHT_Z1)
      pushPt(pts, [fx, SOUTH_Z])
      pushPt(pts, [fx, FLIGHT_Z1])
      pushPt(pts, [fx, FLIGHT_Z0])
      pushPt(pts, [fx, NORTH_Z])
      cy = traceY(fx, FLIGHT_Z1, NORTH_Z, cy)
      cx = fx
      cz = NORTH_Z
    } else if (cz <= FLIGHT_Z0) {
      const baseX = goingUp ? upSouthX : upNorthX
      const fx = pickLaneX(baseX, FLIGHT_Z0, FLIGHT_Z1)
      pushPt(pts, [fx, NORTH_Z])
      pushPt(pts, [fx, FLIGHT_Z0])
      pushPt(pts, [fx, FLIGHT_Z1])
      pushPt(pts, [fx, SOUTH_Z])
      cy = traceY(fx, NORTH_Z, FLIGHT_Z1, cy)
      cx = fx
      cz = SOUTH_Z
    } else {
      // 이미 계단 경사 중간이면 방향에 맞춰 북/남 끝으로 먼저 빠져나간다
      const onUpNorth = Math.abs(cx - upNorthX) < Math.abs(cx - upSouthX)
      const baseX = onUpNorth ? upNorthX : upSouthX
      const headNorth = onUpNorth ? goingUp : !goingUp
      const targetZ = headNorth ? NORTH_Z : SOUTH_Z
      const fx = pickLaneX(baseX, cz, targetZ)
      if (Math.abs(fx - cx) > 0.08) pushPt(pts, [fx, cz])
      pushPt(pts, [fx, headNorth ? FLIGHT_Z0 : FLIGHT_Z1])
      pushPt(pts, [fx, targetZ])
      cy = traceY(fx, cz, targetZ, cy)
      cx = fx
      cz = targetZ
    }
  }

  // 남쪽 참(S)에서 목적지 문(통로 포함)까지 직선/장애물 우회 연결
  const sWalkable = (x: number, z: number) =>
    (Math.abs(x) <= 2.35 && z >= 5.65 && z <= 8.2) ||
    (z >= 5.65 && Math.abs(x - goal[0]) <= 0.7 && z >= 7.7 && z <= Math.max(8.2, goal[1] + 0.15)) ||
    (z >= 5.65 && Math.hypot(x - goal[0], z - goal[1]) <= 0.8)

  if (blocked?.length && pts.length <= 2) {
    const x0 = -2.4, z0 = 5.6, cell = 0.35
    const x1 = 2.4, z1 = Math.max(8.6, goal[1] + 0.2)
    const nx = Math.ceil((x1 - x0) / cell) + 1, nz = Math.ceil((z1 - z0) / cell) + 1
    const snapS = (p: Vec2) => {
      const ci = Math.round((p[0] - x0) / cell), cj = Math.round((p[1] - z0) / cell)
      let best = -1, bd = Infinity
      for (let dj = -4; dj <= 4; dj++) for (let di = -4; di <= 4; di++) {
        const i = ci + di, j = cj + dj
        if (i < 0 || j < 0 || i >= nx || j >= nz) continue
        const w: Vec2 = [x0 + i * cell, z0 + j * cell]
        if (!sWalkable(w[0], w[1])) continue
        const d = Math.hypot(w[0] - p[0], w[1] - p[1])
        if (d < bd) { bd = d; best = j * nx + i }
      }
      return best
    }
    const s = snapS([cx, cz]), e = snapS(goal)
    if (s >= 0 && e >= 0) {
      const prev = new Int32Array(nx * nz).fill(-1)
      const q = new Int32Array(nx * nz)
      let head = 0, tail = 0
      q[tail++] = s
      prev[s] = s
      const dirs: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]
      let found = false
      while (head < tail) {
        const k = q[head++]
        if (k === e) { found = true; break }
        const i = k % nx, j = Math.floor(k / nx)
        for (const [di, dj] of dirs) {
          const ni = i + di, nj = j + dj
          if (ni < 0 || nj < 0 || ni >= nx || nj >= nz) continue
          const nk = nj * nx + ni
          if (prev[nk] !== -1) continue
          const w: Vec2 = [x0 + ni * cell, z0 + nj * cell]
          if (!sWalkable(w[0], w[1])) continue
          if (isBlockedPoint(w, [cx, cz], blocked, avoidR)) continue
          prev[nk] = k
          q[tail++] = nk
        }
      }
      if (found) {
        const leg: Vec2[] = []
        for (let k = e; k !== s; k = prev[k]) leg.unshift([x0 + (k % nx) * cell, z0 + Math.floor(k / nx) * cell])
        for (const p of leg) pushPt(pts, p)
        pushPt(pts, goal)
        return pts
      }
    }
  }

  if (goal[1] > 8.2 && Math.abs(cx - goal[0]) > 0.55) {
    pushPt(pts, [Math.max(-0.65, Math.min(0.65, goal[0])), 7.8])
  }
  pushPt(pts, goal)
  return pts
}

/**
 * 한 방 안에서 from → goal 까지의 걷기 가능한 바닥 경로.
 * 격자 위에서 길을 찾아(막히면 돌아가는 길) 직선으로 걸을 수 있는 곳만 이어 붙인다 (벽·장애물을 가로지르지 않는다).
 * 1m → 0.5m → 0.35m 격자 순으로 찾아 좁은 계단·통로와 장애물 우회를 모두 처리한다.
 * 막힌 우회 지점(blocked)이 있으면 피해 간다.
 */
export function findFloorPath(room: Room, from: Vec2, goal: Vec2, opts?: FindPathOptions): Vec2[] {
  if (room.id === 'hpstair' || room.id === 'sarangstair') {
    return uStairPath(room, from, goal, opts)
  }
  const start = isWalkable(room, from[0], from[1]) ? from : nearestWalkable(room, from[0], from[1])
  const end = doorWalkTarget(room, goal)
  const avoidR = opts?.avoidRadius ?? 0.85
  const hasBlocked = !!opts?.blocked?.length
  // 직선으로 갈 수 있고 우회 지점도 없으면 바로
  if (!hasBlocked && clearLine(room, start, end)) return [start, end]
  if (hasBlocked && hasLineOfSight(room, start, end, { ...opts, avoidRadius: avoidR, start })) return [start, end]

  const cells = [1.0, 0.5, 0.35]
  for (const cell of cells) {
    const res = gridSearch(room, start, end, cell, opts?.blocked, avoidR)
    if (res) return simplifyPath(room, [start, ...res, end], { blocked: opts?.blocked, avoidRadius: avoidR, start })
  }
  // 우회 반경 조건 때문에 실패했으면 반경을 단계적으로 줄여 재시도
  if (hasBlocked) {
    for (const r of [0.45, 0.25]) {
      for (const cell of [0.5, 0.35]) {
        const res = gridSearch(room, start, end, cell, opts.blocked, r)
        if (res) return simplifyPath(room, [start, ...res, end], { blocked: opts.blocked, avoidRadius: r, start })
      }
    }
    // 어떤 우회 반경으로도 못 찾으면 최소한 고정 벽은 피하는 격자 경로를 반환한다
    const base = gridSearch(room, start, end, 0.35)
    if (base) return simplifyPath(room, [start, ...base, end], { start })
  }
  return [start, end]
}

/** 경로를 따라 걷는 길이 (못 찾으면 직선거리 + 벌점) */
export function walkLength(room: Room, from: Vec2, goal: Vec2, opts?: FindPathOptions): number {
  const path = findFloorPath(room, from, goal, opts)
  let len = 0
  for (let i = 1; i < path.length; i++) len += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1])
  const last = path[path.length - 1]
  // 끝까지 이어지지 않으면 (start·end 두 점뿐인데 직선이 막힘) 멀리 있는 것으로 본다
  if (room.id !== 'hpstair' && room.id !== 'sarangstair' && path.length === 2 && !clearLine(room, path[0], last)) len += 1000
  if (opts?.startY !== undefined && opts?.goalY !== undefined) len += Math.abs(opts.goalY - opts.startY)
  return len
}

/** 격자 너비 우선 탐색 (바닥 범위 전체, 배열로 빠르게). 대각선은 양옆 칸도 걸을 수 있을 때만. blocked 지점을 피해 간다. */
function gridSearch(room: Room, start: Vec2, end: Vec2, cell: number, blocked?: Vec2[], avoidR = 0.85): Vec2[] | null {
  const { floor } = room
  const x0 = floor.x - floor.w / 2, z0 = floor.z - floor.d / 2
  const nx = Math.ceil(floor.w / cell) + 1, nz = Math.ceil(floor.d / cell) + 1
  if (nx * nz > 400_000) return null
  const toWorld = (k: number): Vec2 => [x0 + (k % nx) * cell, z0 + Math.floor(k / nx) * cell]
  const state = new Int8Array(nx * nz) // 0 모름, 1 걸을 수 있음, -1 막힘
  const ok = (i: number, j: number) => {
    if (i < 0 || j < 0 || i >= nx || j >= nz) return false
    const k = j * nx + i
    if (state[k] === 0) state[k] = isWalkable(room, x0 + i * cell, z0 + j * cell) ? 1 : -1
    return state[k] === 1
  }
  /** p 에서 직선으로 닿는 가장 가까운 걸을 수 있는 칸 */
  const snap = (p: Vec2): number => {
    const ci = Math.round((p[0] - x0) / cell), cj = Math.round((p[1] - z0) / cell)
    for (const reach of [2, 5]) {
      let best = -1, bd = Infinity
      for (let dj = -reach; dj <= reach; dj++) for (let di = -reach; di <= reach; di++) {
        const i = ci + di, j = cj + dj
        if (!ok(i, j)) continue
        const w: Vec2 = [x0 + i * cell, z0 + j * cell]
        const d = Math.hypot(w[0] - p[0], w[1] - p[1])
        if (d < bd && clearLine(room, p, w)) {
          bd = d
          best = j * nx + i
        }
      }
      if (best >= 0) return best
    }
    return -1
  }
  const s = snap(start), e = snap(end)
  if (s < 0 || e < 0) return null

  const prev = new Int32Array(nx * nz).fill(-1)
  const queue = new Int32Array(nx * nz)
  let head = 0, tail = 0
  queue[tail++] = s
  prev[s] = s
  const dirs: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]
  let found = false
  while (head < tail) {
    const k = queue[head++]
    if (k === e) {
      found = true
      break
    }
    const i = k % nx, j = Math.floor(k / nx)
    for (const [di, dj] of dirs) {
      const ni = i + di, nj = j + dj
      if (!ok(ni, nj)) continue
      const nk = nj * nx + ni
      if (prev[nk] !== -1) continue
      if (di !== 0 && dj !== 0 && (!ok(i + di, j) || !ok(i, j + dj))) continue
      // 칸 가운데는 걸을 수 있어도 그 사이에 얇은 벽·난간이 있을 수 있다
      if (!clearLine(room, toWorld(k), toWorld(nk))) continue
      // 막힌 우회 지점을 피한다
      if (isBlockedPoint(toWorld(nk), start, blocked, avoidR)) continue
      prev[nk] = k
      queue[tail++] = nk
    }
  }
  if (!found) return null
  const path: Vec2[] = []
  for (let k = e; ; k = prev[k]) {
    path.unshift(toWorld(k))
    if (k === s) break
  }
  return path
}

/** 연속 점 중 벽·장애물·우회 지점에 걸리지 않는 선에서만 직선으로 단순화한다 */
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
  avoidRadius: number
  startGuide(room: RoomId, label: string, autoWalk?: boolean): void
  setAutoWalk(on: boolean): void
  addBlocked(pt: Vec2, avoidRadius?: number): void
  setAvoidRadius(r: number): void
  clearBlocked(): void
  stopGuide(): void
}

export const useGuide = create<GuideState>((set) => ({
  targetRoom: null,
  targetLabel: null,
  autoWalk: false,
  blockedSpots: [],
  avoidRadius: 0.85,
  startGuide(room, label, autoWalk = true) {
    set({ targetRoom: room, targetLabel: label, autoWalk, blockedSpots: [], avoidRadius: 0.85 })
  },
  setAutoWalk(on) {
    set({ autoWalk: on })
  },
  addBlocked(pt, avoidRadius) {
    set((s) => {
      const dup = s.blockedSpots.some((b) => Math.hypot(b[0] - pt[0], b[1] - pt[1]) < 0.35)
      if (dup) {
        return avoidRadius !== undefined && avoidRadius !== s.avoidRadius ? { avoidRadius } : s
      }
      return {
        blockedSpots: [...s.blockedSpots.slice(-11), pt],
        ...(avoidRadius !== undefined ? { avoidRadius } : {}),
      }
    })
  },
  setAvoidRadius(r) {
    set({ avoidRadius: r })
  },
  clearBlocked() {
    set({ blockedSpots: [], avoidRadius: 0.85 })
  },
  stopGuide() {
    set({ targetRoom: null, targetLabel: null, autoWalk: false, blockedSpots: [], avoidRadius: 0.85 })
  },
}))
