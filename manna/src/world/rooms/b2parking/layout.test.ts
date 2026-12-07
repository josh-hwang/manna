import { describe, expect, it } from 'vitest'
import { CHURCH, isWalkable } from '../../../config/church'
import { CAR_SHAPE } from '../feat/sojeong/parking/layout'
import { BAYS, CARS, DOOR, DOOR_S, HALF_D, HALF_W, PARK_LINES, PILLARS, STALL, WHEEL_STOPS } from './layout'

describe('B2주차장 배치 (b2parking)', () => {
  it('모든 주차칸과 주차선은 주차장 바닥 범위 안에 있고 기둥·출입구와 겹치지 않는다', () => {
    expect(BAYS.length).toBeGreaterThanOrEqual(16)
    expect(PARK_LINES.length).toBeGreaterThan(BAYS.length)
    expect(WHEEL_STOPS).toHaveLength(BAYS.length)

    for (const [x0, z0, x1, z1] of PARK_LINES) {
      expect(Math.max(Math.abs(x0), Math.abs(x1))).toBeLessThanOrEqual(HALF_W)
      expect(Math.max(Math.abs(z0), Math.abs(z1))).toBeLessThanOrEqual(HALF_D)
    }

    for (const b of BAYS) {
      const alongZ = Math.abs(Math.cos(b.ry)) > 0.5
      const hw = (alongZ ? STALL.w : STALL.l) / 2
      const hd = (alongZ ? STALL.l : STALL.w) / 2
      expect(Math.abs(b.x) + hw).toBeLessThanOrEqual(HALF_W)
      expect(Math.abs(b.z) + hd).toBeLessThanOrEqual(HALF_D)

      for (const [px, pz] of PILLARS) {
        const hitPillar = Math.abs(b.x - px) < hw + 0.5 && Math.abs(b.z - pz) < hd + 0.5
        expect(hitPillar).toBe(false)
      }
      for (const d of [DOOR.land, DOOR_S.land]) {
        const hitDoor = Math.abs(b.x - d[0]) < hw + 0.8 && Math.abs(b.z - d[1]) < hd + 0.8
        expect(hitDoor).toBe(false)
      }
    }
  })

  it('모든 주차 차량은 주차칸 정중앙에 정렬돼 있고 선 안에 여유 있게 들어간다', () => {
    expect(CARS.length).toBeGreaterThan(0)
    expect(CAR_SHAPE.w).toBeLessThan(STALL.w - 0.6)
    expect(CAR_SHAPE.l).toBeLessThan(STALL.l - 0.6)

    for (const c of CARS) {
      const bay = BAYS.find((b) => Math.hypot(b.x - c.x, b.z - c.z) < 1e-6 && b.ry === c.ry)
      expect(bay, `(${c.x}, ${c.z}, ry=${c.ry})`).toBeDefined()
    }

    for (let i = 0; i < CARS.length; i++) {
      for (let j = i + 1; j < CARS.length; j++) {
        expect(Math.hypot(CARS[i].x - CARS[j].x, CARS[i].z - CARS[j].z)).toBeGreaterThan(2.5)
      }
    }
  })

  it('출입구 도착 지점과 중앙 주행 통로는 걷기 가능하다', () => {
    const room = CHURCH.rooms.b2parking
    expect(isWalkable(room, DOOR.land[0], DOOR.land[1])).toBe(true)
    expect(isWalkable(room, DOOR_S.land[0], DOOR_S.land[1])).toBe(true)
    expect(isWalkable(room, 0, 0)).toBe(true)
  })
})
