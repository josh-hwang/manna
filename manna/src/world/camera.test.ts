import { describe, expect, it } from 'vitest'
import { CHURCH } from '../config/church'
import { CAM_DIST, arrivalYaw, firstPersonCamera, followCamera, gazeHeadingDeg, mapRotationDeg } from './camera'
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

describe('arrivalYaw', () => {
  it('들어올 때 카메라는 내 등 뒤: 북쪽(π)을 보면 yaw 0, 그 밖에는 facing - π', () => {
    expect(arrivalYaw(Math.PI)).toBeCloseTo(0)
    const f = -0.6
    const c = followCamera(0, 0, arrivalYaw(f), 0)
    // 카메라 → 나 방향이 내가 보는 방향과 같다
    expect(Math.atan2(-c.x, -c.z)).toBeCloseTo(f)
  })
})

describe('firstPersonCamera & 시선 각도', () => {
  it('1인칭 시점은 아바타 뒷통수·어깨가 보이도록 바로 뒤(1.85m)에서 앞을 본다', () => {
    const standCam = firstPersonCamera(1, 0, 2, 0, 0, 'stand')
    expect(standCam.position.x).toBeCloseTo(1)
    expect(standCam.position.z).toBeCloseTo(2 + 1.85)
    expect(standCam.position.y).toBeGreaterThan(1.8) // 머리 위쪽 뒤에서 내려다봄
    expect(standCam.lookAt.z).toBeLessThan(2)
    const kneelCam = firstPersonCamera(1, 0, 2, 0, 0, 'kneel')
    expect(kneelCam.position.y).toBeLessThan(standCam.position.y)
  })

  it('yaw -π/2(동쪽 +x)를 보면 시선 각도 +90°, 약도 회전 각도 -90°가 되어 동쪽이 위(12시)를 향한다', () => {
    expect(gazeHeadingDeg(0)).toBeCloseTo(0)
    expect(gazeHeadingDeg(-Math.PI / 2)).toBeCloseTo(90)
    expect(mapRotationDeg(-Math.PI / 2)).toBeCloseTo(-90)
  })
})
