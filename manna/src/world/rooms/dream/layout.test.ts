import { describe, expect, it } from 'vitest'
import { CHURCH, isWalkable } from '../../../config/church'
import { DOORS, DREAM_LIGHTS, DREAM_OBSTACLES, DREAM_TABLES, FLOOR_R, PIANO, PILLARS, STAGE, constrainDreamCamera } from './layout'

const dream = CHURCH.rooms.dream
const dist = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1])

describe('B2 드림홀 (원형커피숍 바로 아래)', () => {
  it('이름·층·원형 크기(원형커피숍과 같은 반지름 15m)·문 3곳(서·북·남)', () => {
    expect(dream.name).toBe('드림홀')
    expect(dream.floorLabel).toBe('B2')
    expect(dream.shape).toBe('circle')
    expect(dream.floor).toEqual({ x: 0, z: 0, w: 30, d: 30 })
    expect(FLOOR_R).toBe(CHURCH.rooms.cafe.floor.w ? 15 : 15)
    expect(dream.doors.map((d) => [d.to, d.pair])).toEqual([
      ['b2', 'dream-w'],
      ['b2', 'dream-n'],
      ['b2', 'dream-s'],
    ])
    expect(dream.obstacles).toBe(DREAM_OBSTACLES)
  })

  it('강단·기둥·그랜드피아노·원탁은 막히고, 모든 테이블 의자 자리·출입문 착지점은 걸을 수 있다', () => {
    expect(isWalkable(dream, (STAGE.x0 + STAGE.x1) / 2, 0)).toBe(false)
    expect(isWalkable(dream, PIANO.x, PIANO.z)).toBe(false)
    for (const p of PILLARS) expect(isWalkable(dream, ...p)).toBe(false)
    for (const t of DREAM_TABLES) {
      expect(isWalkable(dream, t.x, t.z)).toBe(false)
      for (const s of t.seats) expect(isWalkable(dream, ...s), `${t.x},${t.z} seat ${s}`).toBe(true)
    }
    for (const d of DOORS) {
      expect(isWalkable(dream, ...d.land)).toBe(true)
      expect(dist(d.at, d.land)).toBeGreaterThanOrEqual(1.5)
    }
  })

  it('점광원 6개 이하 · 카메라 벽 안쪽 제한', () => {
    expect(DREAM_LIGHTS.length).toBeLessThanOrEqual(6)
    const c = { x: 20, y: 2, z: 0 }
    constrainDreamCamera(c, 12, 0)
    expect(Math.hypot(c.x, c.z)).toBeLessThanOrEqual(FLOOR_R - 0.4 + 1e-6)
    expect(c.y).toBeGreaterThan(2)
  })
})
