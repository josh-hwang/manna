import { describe, expect, it } from 'vitest'
import { CHURCH } from '../config/church'
import { CAM_DIST, followCamera } from './camera'
import { constrainSarangCamera } from './rooms/sarang/layout'

const hall = CHURCH.rooms.sanctuary
const flat = (c: { x: number; z: number }, px: number, pz: number) => Math.hypot(c.x - px, c.z - pz)

describe('followCamera (레퍼런스 3인칭 카메라 공식)', () => {
  it('거리 5.6, 기본 pitch .25: 뒤로 5.6·cos(.25), 위로 1.4+5.6·sin(.25)', () => {
    const c = followCamera(0, 0, 0, 0.25)
    expect(CAM_DIST).toBe(5.6)
    expect(c.x).toBeCloseTo(0)
    expect(c.z).toBeCloseTo(5.6 * Math.cos(0.25))
    expect(c.y).toBeCloseTo(1.4 + 5.6 * Math.sin(0.25))
  })

  it('사랑홀 가운데 통로 (0,20): 장의자는 카메라를 막지 않아 거리를 다 쓴다', () => {
    const c = followCamera(0, 20, 0, 0.25)
    constrainSarangCamera(c, 0, 20)
    expect(Math.hypot(c.x, c.y - 1.4, c.z - 20)).toBeGreaterThanOrEqual(5)
    expect(flat(c, 0, 20)).toBeGreaterThanOrEqual(4.5)
  })

  it('사랑홀 spawn: 뒤 벽에 눌리지 않고 거리를 다 쓰며 강단(-z)을 본다', () => {
    const [px, pz] = hall.spawn
    const c = followCamera(px, pz, 0, 0.25)
    constrainSarangCamera(c, px, pz)
    expect(flat(c, px, pz)).toBeGreaterThanOrEqual(4.5)
    expect(c.z).toBeGreaterThan(pz) // 카메라가 뒤(+z)에 있으니 -z(강단)를 본다
  })
})
