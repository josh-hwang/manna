import { isWalkable, type Room, type RoomId } from '../config/church'

export type Vec2 = [number, number]

/** 걷기 속도 (m/s) — 넓어진 공간에 맞게 빠르게 (사용자 요청, 예전 4.2) */
export const WALK_SPEED = 13
/** 조이스틱 데드존 (레퍼런스 loop()의 mag>.08) */
const DEAD_ZONE = 0.08

/** 가속·감속 비율 — 마인크래프트 느낌 (높을수록 빠르게 반응, 낮을수록 미끄러짐) */
const ACCEL = 18
const DECEL = 10

/** 관성 속도 상태 */
export const velocity = { x: 0, z: 0 }

/** pos에서 target 쪽으로 speed*dt 만큼 이동. target을 넘지 않는다. */
export function step(pos: Vec2, target: Vec2, speed: number, dt: number): Vec2 {
  const dx = target[0] - pos[0]
  const dz = target[1] - pos[1]
  const dist = Math.hypot(dx, dz)
  const max = speed * dt
  if (dist <= max) return [target[0], target[1]]
  const k = max / dist
  return [pos[0] + dx * k, pos[1] + dz * k]
}

/**
 * 레퍼런스 free() 방식: x축, z축을 따로 시도해서 막힌 축만 멈춘다(벽·장애물에 비비며 이동).
 * footY = 지금 발 높이 (점프 중이거나 무대 위면 그 높이의 단은 막지 않는다).
 */
export function slide(room: Room, pos: Vec2, dx: number, dz: number, footY = 0): Vec2 {
  let [x, z] = pos
  if (dx !== 0 && isWalkable(room, x + dx, z, footY)) x += dx
  if (dz !== 0 && isWalkable(room, x, z + dz, footY)) z += dz
  return [x, z]
}

/**
 * 관성 기반 조이스틱 이동 — 마인크래프트처럼 가속/감속.
 * 조이스틱 입력이 있으면 가속, 없으면 부드럽게 감속.
 */
export function joystickToMove(jx: number, jy: number, cameraYaw: number, speed: number, dt: number): Vec2 {
  const mag = Math.min(1, Math.hypot(jx, jy))

  if (mag > DEAD_ZONE) {
    // 입력 방향으로 가속
    const a = Math.atan2(jx, jy) + cameraYaw
    const targetVx = Math.sin(a) * speed * mag
    const targetVz = Math.cos(a) * speed * mag
    const accelK = 1 - Math.exp(-ACCEL * dt)
    velocity.x += (targetVx - velocity.x) * accelK
    velocity.z += (targetVz - velocity.z) * accelK
  } else {
    // 입력 없으면 감속 (미끄러지듯)
    const decelK = 1 - Math.exp(-DECEL * dt)
    velocity.x *= (1 - decelK)
    velocity.z *= (1 - decelK)
    // 거의 멈추면 완전히 정지
    if (Math.abs(velocity.x) < 0.01 && Math.abs(velocity.z) < 0.01) {
      velocity.x = 0
      velocity.z = 0
    }
  }

  return [velocity.x * dt, velocity.z * dt]
}

/** 머리 흔들림 (걸을 때 카메라 위아래 살짝 움직임) */
export function headBob(time: number, speed: number): number {
  if (speed < 0.5) return 0
  const intensity = Math.min(speed / WALK_SPEED, 1) * 0.04
  return Math.sin(time * 10) * intensity
}

/** 현재 이동 속도 (머리 흔들림에 사용) */
export function currentSpeed(): number {
  return Math.hypot(velocity.x, velocity.z)
}

/** (x,z)에서 가장 가까운 걸을 수 있는 지점. 바닥 밖이면 경계로 당기고, 장애물 안이면 주변을 원형으로 탐색한다. */
export function nearestWalkable(room: Room, x: number, z: number): Vec2 {
  const { floor } = room
  const hw = floor.w / 2 - 1
  const hd = floor.d / 2 - 1
  let cx = Math.min(floor.x + hw, Math.max(floor.x - hw, x))
  let cz = Math.min(floor.z + hd, Math.max(floor.z - hd, z))
  if (room.shape === 'circle') {
    const dx = x - floor.x, dz = z - floor.z
    const dist = Math.hypot(dx, dz)
    if (dist > hw) {
      cx = floor.x + (dx / dist) * hw
      cz = floor.z + (dz / dist) * hw
    }
  }
  if (isWalkable(room, cx, cz)) return [cx, cz]
  const maxR = Math.hypot(floor.w, floor.d)
  for (let r = 0.1; r <= maxR; r += 0.1) {
    const n = Math.max(16, Math.ceil(r * 24))
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      const px = cx + Math.cos(a) * r
      const pz = cz + Math.sin(a) * r
      if (isWalkable(room, px, pz)) return [px, pz]
    }
  }
  return [room.spawn[0], room.spawn[1]]
}

/** (x,z)에서 radius 미만인 가장 가까운 문 (to + pair) */
/** 층이 겹친 계단실: 문에 높이(y)가 있으면 내 높이가 그 근처일 때만 (y 를 모르면 늘 열린다) */
const onDoorLevel = (d: { y?: number }, y?: number) => d.y === undefined || y === undefined || Math.abs(y - d.y) < 1.2

export function doorHit(room: Room, x: number, z: number, radius = 1, y?: number): Room['doors'][number] | null {
  let best: Room['doors'][number] | null = null
  let bd = radius
  for (const d of room.doors) {
    if (!onDoorLevel(d, y)) continue
    const dist = Math.hypot(d.at[0] - x, d.at[1] - z)
    if (dist < bd) {
      bd = dist
      best = d
    }
  }
  return best
}

/** 도착 지점·방향: landings[pair] → arrivals[from] → spawn, 방향은 landing → arriveFacings[from] → arriveFacing → π */
export function pickArrival(dest: Room, from: RoomId, pair?: string): { at: Vec2; facing: number; y?: number } {
  const l = pair ? dest.landings?.[pair] : undefined
  if (l) return { at: [l.at[0], l.at[1]], facing: l.facing, y: l.y }
  const at = dest.arrivals?.[from] ?? dest.spawn
  return { at: [at[0], at[1]], facing: dest.arriveFacings?.[from] ?? dest.arriveFacing ?? Math.PI }
}

/** (x,z)가 문 좌표에서 radius 미만이면 그 문이 이어지는 방. 여러 개면 가장 가까운 문. */
export function doorAt(room: Room, x: number, z: number, radius = 1, y?: number): RoomId | null {
  let best: RoomId | null = null
  let bd = radius
  for (const d of room.doors) {
    if (!onDoorLevel(d, y)) continue
    const dist = Math.hypot(d.at[0] - x, d.at[1] - z)
    if (dist < bd) {
      bd = dist
      best = d.to
    }
  }
  return best
}

/** 각도 a를 b 쪽으로 최단 방향으로 k(0~1)만큼 회전 (레퍼런스 face/yaw 보간) */
export function turnToward(a: number, b: number, k: number): number {
  let d = b - a
  while (d > Math.PI) d -= 2 * Math.PI
  while (d < -Math.PI) d += 2 * Math.PI
  return a + d * k
}
