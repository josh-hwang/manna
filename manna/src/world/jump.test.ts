import { describe, expect, it } from 'vitest'
import { MAX_JUMPS, createJump, onGround, pressJump, resetJump, spinAngle, stepJump } from './jump'

/** 땅에 닿을 때까지 진행 (최대 5초) */
function land(j: ReturnType<typeof createJump>, held = false) {
  for (let t = 0; t < 5 && !onGround(j); t += 1 / 60) stepJump(j, 1 / 60, held)
}

describe('점프', () => {
  it('땅에서 누르면 뛰어올랐다가 다시 땅에 내려온다', () => {
    const j = createJump()
    expect(pressJump(j)).toBe(true)
    stepJump(j, 1 / 60, false)
    expect(j.y).toBeGreaterThan(0)
    let peak = 0
    for (let i = 0; i < 300 && !onGround(j); i++) {
      stepJump(j, 1 / 60, false)
      peak = Math.max(peak, j.y)
    }
    expect(peak).toBeGreaterThan(0.6)
    expect(peak).toBeLessThan(1.5)
    expect(onGround(j)).toBe(true)
    expect(j.jumps).toBe(0)
  })

  it('공중에서 한 번 더 누르면 2단 점프하고 한 바퀴 돈다', () => {
    const j = createJump()
    pressJump(j)
    for (let i = 0; i < 10; i++) stepJump(j, 1 / 60, false)
    const vyBefore = j.vy
    expect(pressJump(j)).toBe(true)
    expect(j.vy).toBeGreaterThan(vyBefore)
    expect(j.jumps).toBe(MAX_JUMPS)
    stepJump(j, 0.2, false)
    expect(spinAngle(j)).toBeGreaterThan(0)
    expect(spinAngle(j)).toBeLessThan(Math.PI * 2)
  })

  it('2단 점프 뒤에는 공중에서 더 뛰지 않는다', () => {
    const j = createJump()
    pressJump(j)
    stepJump(j, 1 / 60, false)
    pressJump(j)
    stepJump(j, 1 / 60, false)
    expect(pressJump(j)).toBe(false)
  })

  it('누르고 있으면 땅에 닿을 때마다 다시 뛴다 (연속 점프)', () => {
    const j = createJump()
    let takeoffs = 0
    let wasGround = true
    for (let i = 0; i < 60 * 4; i++) {
      stepJump(j, 1 / 60, true)
      if (wasGround && !onGround(j)) takeoffs++
      wasGround = onGround(j)
    }
    expect(takeoffs).toBeGreaterThanOrEqual(3)
  })

  it('손을 떼면 착지 후 멈춘다', () => {
    const j = createJump()
    stepJump(j, 1 / 60, true)
    land(j, false)
    stepJump(j, 1 / 60, false)
    expect(onGround(j)).toBe(true)
  })

  it('무대(base) 위에 착지하고, 무대에서 걸어 나가면 바닥으로 떨어진다', () => {
    const j = createJump()
    pressJump(j)
    for (let i = 0; i < 20; i++) stepJump(j, 1 / 60, false) // 올라가는 중에 무대 위로
    j.base = 0.5
    land(j)
    expect(j.y).toBe(0.5)
    expect(j.jumps).toBe(0)
    j.base = 0 // 무대 밖으로
    stepJump(j, 1 / 60, false)
    expect(j.y).toBeLessThan(0.5)
    land(j)
    expect(j.y).toBe(0)
  })

  it('낮은 단으로 걸어 올라서면 그 높이로 바로 선다', () => {
    const j = createJump()
    j.base = 0.3
    stepJump(j, 1 / 60, false)
    expect(j.y).toBe(0.3)
    expect(onGround(j)).toBe(true)
  })

  it('resetJump 는 곧장 땅으로', () => {
    const j = createJump()
    pressJump(j)
    stepJump(j, 0.1, false)
    resetJump(j)
    expect(onGround(j)).toBe(true)
    expect(spinAngle(j)).toBe(0)
  })
})
