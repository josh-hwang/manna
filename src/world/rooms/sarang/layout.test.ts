import { describe, expect, it } from 'vitest'
import { CHURCH, isWalkable } from '../../../config/church'
import { SARANG_OBSTACLES, SCREEN_ANCHOR, SCREEN_SPOT, SEATED_CAMERA, SEAT_SPOT, constrainSarangCamera, BAL } from './layout'

const hall = CHURCH.rooms.sanctuary

describe('사랑홀 배치', () => {
  it('sanctuary는 사랑홀 치수를 쓴다', () => {
    expect(hall.name).toBe('사랑홀')
    expect(hall.floor).toEqual({ x: 0, z: 9.05, w: 47, d: 44.7 })
    expect(hall.spawn).toEqual([0, 29.6])
    expect(hall.doors).toEqual([{ to: 'lobby', at: [0, 30.4] }])
    expect(hall.obstacles).toBe(SARANG_OBSTACLES)
  })
  it('SCREEN_SPOT(설교 선택)은 큰 왼쪽 스크린 아래이고, 가로 통로에서 걸어갈 수 있다', () => {
    expect(Math.abs(SCREEN_SPOT.x - SCREEN_ANCHOR.position[0])).toBeLessThan(2)
    // 가로 통로 → 왼쪽 세로 통로(x=-9) → 강단 앞 통로(z=0.8) → SCREEN_SPOT
    const path: [number, number][] = []
    for (let z = 13.5; z >= 0.8; z -= 0.1) path.push([-9, z])
    for (let x = -9; x >= SCREEN_SPOT.x; x -= 0.1) path.push([x, 0.8])
    for (const [x, z] of path) expect(isWalkable(hall, x, z), `${x},${z}`).toBe(true)
  })

  it('spawn·문·SEAT_SPOT은 걸을 수 있다', () => {
    expect(isWalkable(hall, ...hall.spawn)).toBe(true)
    for (const d of hall.doors) expect(isWalkable(hall, ...d.at)).toBe(true)
    expect(SEAT_SPOT).toEqual({ x: 0, z: 13.5 })
    expect(isWalkable(hall, SEAT_SPOT.x, SEAT_SPOT.z)).toBe(true)
  })
  it('장의자 섹션·기둥·강단은 막혀 있다', () => {
    expect(isWalkable(hall, 4.5, 20)).toBe(false)
    expect(isWalkable(hall, -4.5, 6)).toBe(false)
    expect(isWalkable(hall, -14, 18)).toBe(false)
    expect(isWalkable(hall, 0, -5)).toBe(false)
    expect(isWalkable(hall, 16.6, 3)).toBe(false) // 흰 사선 계단
  })
  it('가운데 통로와 가로 통로는 걸을 수 있다', () => {
    for (let z = 1; z <= 29.6; z += 0.5) expect(isWalkable(hall, 0, z)).toBe(true)
    expect(isWalkable(hall, 4.5, 13.6)).toBe(true)
    expect(isWalkable(hall, -9, 20)).toBe(true) // 섹션 사이 통로
  })
  it('스크린 앵커는 강단 왼쪽 큰 LED 스크린', () => {
    expect(SCREEN_ANCHOR).toEqual({ position: [-13.2, 6.8, -12.4], width: 7.2, height: 4.2 })
  })
  it('앉은 시점은 레퍼런스 seat 카메라', () => {
    expect(SEATED_CAMERA.position).toEqual([-0.4, 1.75, 10.6])
    expect(SEATED_CAMERA.lookAt).toEqual([-0.4, 8.75, -9.4])
  })
})

describe('constrainSarangCamera (레퍼런스 카메라 클램프)', () => {
  it('발코니 아래에서는 BAL-.35 아래로', () => {
    const c = { x: 0, y: 9, z: 30 }
    constrainSarangCamera(c, 0, 26)
    expect(c.y).toBeCloseTo(BAL - 0.35)
  })
  it('플레이어가 발코니 아래면 카메라가 밖이어도 낮춘다', () => {
    const c = { x: 0, y: 9, z: 5 }
    constrainSarangCamera(c, 21, 5)
    expect(c.y).toBeCloseTo(BAL - 0.35)
  })
  it('본당 한가운데는 15까지, 벽 안쪽으로 클램프', () => {
    const c = { x: 30, y: 20, z: 40 }
    constrainSarangCamera(c, 0, 0)
    expect(c.x).toBe(23.4)
    expect(c.z).toBe(31.6)
    const d = { x: 0, y: 20, z: 5 }
    constrainSarangCamera(d, 0, 5)
    expect(d.y).toBe(15)
  })
})
