/**
 * 점프 — 순수 계산 (three 없이 테스트).
 * - 땅에서 누르면 점프, 공중에서 한 번 더 누르면 2단 점프(한 바퀴 회전)
 * - 누르고 있으면(held) 땅에 닿을 때마다 다시 뛴다 (연속 점프)
 * 이동·충돌은 여전히 2D x/z 이고, 점프는 캐릭터를 위로 그려 줄 뿐이다.
 */
export const JUMP_SPEED = 5.6
export const DOUBLE_JUMP_SPEED = 5.2
export const GRAVITY = 16
export const MAX_JUMPS = 2
/** 2단 점프 회전이 한 바퀴 도는 시간 (초) */
export const SPIN_TIME = 0.45

export interface JumpState {
  /** 발 위 높이 (m) */
  y: number
  /** 위로 향하는 속도 (m/s) */
  vy: number
  /** 이번 공중에서 뛴 횟수 (0 = 땅) */
  jumps: number
  /** 2단 점프 회전 남은 비율 1 → 0 */
  spin: number
}

export const createJump = (): JumpState => ({ y: 0, vy: 0, jumps: 0, spin: 0 })

export const onGround = (j: JumpState) => j.y === 0 && j.vy === 0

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
  if (held && onGround(j)) pressJump(j)
  if (j.y > 0 || j.vy !== 0) {
    j.vy -= GRAVITY * dt
    j.y = Math.max(0, j.y + j.vy * dt)
    if (j.y === 0) {
      j.vy = 0
      j.jumps = 0
    }
  }
  if (j.spin > 0) j.spin = Math.max(0, j.spin - dt / SPIN_TIME)
}

/** 2단 점프 회전 각도 (라디안) — 캐릭터가 보는 방향에 더한다 */
export const spinAngle = (j: JumpState) => (j.spin > 0 ? (1 - j.spin) * Math.PI * 2 : 0)

/** 앉거나 방을 옮길 때: 땅으로 */
export function resetJump(j: JumpState): void {
  j.y = 0
  j.vy = 0
  j.jumps = 0
  j.spin = 0
}
