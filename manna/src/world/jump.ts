/**
 * 점프 — 순수 계산 (three 없이 테스트).
 * - 땅에서 누르면 점프, 공중에서 한 번 더 누르면 2단 점프(한 바퀴 회전)
 * - 누르고 있으면(held) 땅에 닿을 때마다 다시 뛴다 (연속 점프)
 * - base = 지금 서 있을 수 있는 단 높이 (무대 위면 그 높이, 아니면 0). 단에서 걸어 나가면 떨어진다.
 * 이동·충돌은 여전히 2D x/z 이고, 높이는 캐릭터를 위로 그리고 단을 지나갈 수 있는지만 정한다.
 */
export const JUMP_SPEED = 5.6
export const DOUBLE_JUMP_SPEED = 5.2
export const GRAVITY = 16
export const MAX_JUMPS = 2
/** 2단 점프 회전이 한 바퀴 도는 시간 (초) */
export const SPIN_TIME = 0.45

export interface JumpState {
  /** 방 바닥 위 발 높이 (m) */
  y: number
  /** 위로 향하는 속도 (m/s) */
  vy: number
  /** 이번 공중에서 뛴 횟수 (0 = 땅) */
  jumps: number
  /** 2단 점프 회전 남은 비율 1 → 0 */
  spin: number
  /** 지금 착지할 수 있는 높이 (무대 위 = 무대 높이, 바닥 = 0) — 매 프레임 바깥에서 정한다 */
  base: number
}

export const createJump = (): JumpState => ({ y: 0, vy: 0, jumps: 0, spin: 0, base: 0 })

export const onGround = (j: JumpState) => j.y <= j.base && j.vy === 0

/** 점프 버튼을 새로 눌렀을 때. 뛰었으면 true */
export function pressJump(j: JumpState): boolean {
  if (onGround(j)) {
    j.vy = JUMP_SPEED
    j.jumps = 1
    return true
  }
  if (j.jumps < MAX_JUMPS) {
    j.vy = DOUBLE_JUMP_SPEED
    j.jumps = MAX_JUMPS
    j.spin = 1
    return true
  }
  return false
}

/** 한 프레임 진행. held = 점프 키를 누르고 있는 중 (땅에 닿으면 곧장 다시 뛴다) */
export function stepJump(j: JumpState, dt: number, held: boolean): void {
  // 낮은 단으로 걸어 올라섰으면 그 높이로
  if (j.y < j.base && j.vy <= 0) {
    j.y = j.base
    j.vy = 0
    j.jumps = 0
  }
  if (held && onGround(j)) pressJump(j)
  if (j.y > j.base || j.vy !== 0) {
    j.vy -= GRAVITY * dt
    j.y += j.vy * dt
    if (j.y <= j.base && j.vy <= 0) {
      j.y = j.base
      j.vy = 0
      j.jumps = 0
    }
  }
  if (j.spin > 0) j.spin = Math.max(0, j.spin - dt / SPIN_TIME)
}

/** 2단 점프 회전 각도 (라디안) — 캐릭터가 보는 방향에 더한다 */
export const spinAngle = (j: JumpState) => (j.spin > 0 ? (1 - j.spin) * Math.PI * 2 : 0)

/** 앉거나 방을 옮길 때: 그 자리 단 높이(기본 바닥)로 곧장 */
export function resetJump(j: JumpState, base = 0): void {
  j.base = base
  j.y = base
  j.vy = 0
  j.jumps = 0
  j.spin = 0
}
