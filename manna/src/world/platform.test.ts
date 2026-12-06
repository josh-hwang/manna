import { describe, expect, it } from 'vitest'
import { CHURCH, STEP_UP, isWalkable, platformTop } from '../config/church'
import { STAGE as JOY_STAGE } from './rooms/joy/layout'
import { STAGE_STAIR } from './rooms/sarang/layout'
import { slide } from './movement'
import { JUMP_SPEED, GRAVITY } from './jump'

const joy = CHURCH.rooms.joy
const sarang = CHURCH.rooms.sanctuary
/** 기쁨홀 무대 가운데 */
const onStage: [number, number] = [(JOY_STAGE.x0 + JOY_STAGE.x1) / 2, 0]

describe('점프해서 무대 위로', () => {
  it('바닥에 선 채로는 기쁨홀 무대에 못 들어가고, 무대 높이까지 뛰면 들어간다', () => {
    expect(isWalkable(joy, onStage[0], onStage[1])).toBe(false)
    expect(isWalkable(joy, onStage[0], onStage[1], JOY_STAGE.h)).toBe(true)
    expect(platformTop(joy, onStage[0], onStage[1], JOY_STAGE.h)).toBe(JOY_STAGE.h)
    expect(platformTop(joy, onStage[0], onStage[1], 0)).toBe(0)
  })

  it('한 번 점프로 닿는 높이가 기쁨홀 무대 (걸어서 못 오르는 높이) 보다 높다', () => {
    const peak = (JUMP_SPEED * JUMP_SPEED) / (2 * GRAVITY)
    expect(peak).toBeGreaterThan(JOY_STAGE.h - STEP_UP)
  })

  it('공중에서는 무대 가장자리를 넘어 무대 위로 미끄러져 들어간다', () => {
    const edge: [number, number] = [JOY_STAGE.x0 - 1, 0]
    expect(isWalkable(joy, ...edge)).toBe(true)
    const [x] = slide(joy, edge, 1.2, 0, JOY_STAGE.h)
    expect(x).toBeCloseTo(edge[0] + 1.2)
    const [x0] = slide(joy, edge, 1.2, 0, 0)
    expect(x0).toBe(edge[0])
  })

  it('사랑홀 강단 앞 가장자리는 걸어서 넘을 수 없다', () => {
    // 강단 앞 가장자리 (장애물)
    expect(isWalkable(sarang, 0, -0.5, 0)).toBe(false)
    // 강단 양쪽 끝 계단 위치는 걸을 수 있다
    const stairX = (STAGE_STAIR.x0 + STAGE_STAIR.x1) / 2
    expect(isWalkable(sarang, stairX, 0.5)).toBe(true)
  })
})
