import { describe, expect, it } from 'vitest'
import { CHURCH, isWalkable, type Room } from '../config/church'
import { doorAt, joystickToMove, nearestWalkable, slide, step } from './movement'

const room: Room = {
  id: 'lobby',
  name: 'test',
  floorLabel: '1F',
  floor: { x: 0, z: 0, w: 12, d: 12 },
  spawn: [0, 3],
  doors: [{ to: 'cafe', at: [5, 0] }],
  obstacles: [{ x0: -1, x1: 1, z0: -1, z1: 1 }],
}

describe('step', () => {
  it('moves speed*dt toward target', () => {
    expect(step([0, 0], [10, 0], 2, 1)).toEqual([2, 0])
  })
  it('never overshoots the target', () => {
    expect(step([0, 0], [1, 0], 2, 1)).toEqual([1, 0])
  })
  it('moves diagonally by distance, not per axis', () => {
    const [x, z] = step([0, 0], [3, 4], 5, 0.5)
    expect(x).toBeCloseTo(1.5)
    expect(z).toBeCloseTo(2)
  })
})

describe('slide', () => {
  it('moves freely in open space', () => {
    expect(slide(room, [3, 3], 0.5, -0.5)).toEqual([3.5, 2.5])
  })
  it('stops only the blocked axis when moving diagonally into an obstacle', () => {
    // 장애물 오른쪽 면(x1+0.3 = 1.3)에 붙어 있는 상태에서 왼쪽-아래로 대각선 이동
    const [x, z] = slide(room, [1.35, 0], -0.2, 0.3)
    expect(x).toBe(1.35) // x축은 막힘
    expect(z).toBeCloseTo(0.3) // z축은 미끄러짐
  })
  it('stops at the floor edge on the blocked axis only', () => {
    const [x, z] = slide(room, [4.9, 2], 0.3, 0.3)
    expect(x).toBe(4.9)
    expect(z).toBeCloseTo(2.3)
  })
})

describe('joystickToMove', () => {
  it('pushing up moves toward camera forward (z decreases) when yaw=0', () => {
    const [dx, dz] = joystickToMove(0, -1, 0, 4, 1)
    expect(dx).toBeCloseTo(0)
    expect(dz).toBeCloseTo(-4)
  })
  it('rotates with camera yaw', () => {
    const [dx, dz] = joystickToMove(0, -1, Math.PI / 2, 4, 1)
    expect(dx).toBeCloseTo(-4)
    expect(dz).toBeCloseTo(0)
  })
  it('clamps magnitude to 1', () => {
    const [dx, dz] = joystickToMove(3, 4, 0, 1, 1)
    expect(Math.hypot(dx, dz)).toBeCloseTo(1)
  })
  it('ignores a tiny dead-zone input', () => {
    expect(joystickToMove(0.05, 0, 0, 4, 1)).toEqual([0, 0])
  })
})

describe('nearestWalkable', () => {
  it('returns a walkable point for coordinates outside the floor', () => {
    const [x, z] = nearestWalkable(room, 40, -40)
    expect(isWalkable(room, x, z)).toBe(true)
    expect(x).toBeCloseTo(5)
    expect(z).toBeCloseTo(-5)
  })
  it('returns a walkable point for coordinates inside an obstacle', () => {
    const p = nearestWalkable(room, 0.2, 0)
    expect(isWalkable(room, ...p)).toBe(true)
    expect(Math.hypot(p[0] - 0.2, p[1])).toBeLessThan(1.5)
  })
  it('keeps already walkable points', () => {
    expect(nearestWalkable(room, 3, 3)).toEqual([3, 3])
  })
})

describe('doorAt', () => {
  it('returns the target room within 0.5m', () => {
    expect(doorAt(room, 5, 0.5)).toBe('cafe')
  })
  it('returns null 3m away', () => {
    expect(doorAt(room, 2, 0)).toBeNull()
  })
  it('respects a custom radius', () => {
    expect(doorAt(room, 3, 0, 2.5)).toBe('cafe')
  })
  it('real rooms: a door resolves at its own coordinate', () => {
    for (const r of Object.values(CHURCH.rooms))
      for (const d of r.doors) expect(doorAt(r, ...d.at, 1, d.y)).toBe(d.to) // 층이 겹친 계단실은 그 문 층 높이에서
  })
})
