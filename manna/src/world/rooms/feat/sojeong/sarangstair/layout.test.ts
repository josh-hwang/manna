import { describe, expect, it } from 'vitest'
import { CHURCH } from '../../../../../config/church'
import { FOYER_DOOR, FOYER_LANDING, FOYER_SIDE_DOOR, FOYER_SIDE_LANDING, LEVEL, LOBBY_DOOR, LOBBY_LANDING, ssFloorY, ssLevelsAt, ssSetLevel, ssWalkable, toFoyer } from './layout'

describe('사랑홀 가는 계단 (남, 영상 IMG_7888)', () => {
  const room = CHURCH.rooms.sarangstair

  it('B1 로비 ↔ 1F 사랑홀 로비만 잇는다 (원형커피숍 갈래 없음)', () => {
    expect(room.doors.map((d) => [d.to, d.pair])).toEqual([['foyer', 'foyer-sarangstair'], ['lobby', 'b1-stair-s']])
    expect(CHURCH.rooms.lobby.doors.find((d) => d.pair === 'b1-stair-s')!.to).toBe('sarangstair')
    expect(CHURCH.rooms.cafe.doors.some((d) => d.to === 'lobby')).toBe(false)
  })

  it('B1 바닥에서 걸어서 1F 까지 오른다 (오른편 줄 → 쉼 단 → 왼편 줄 → 가운데 바닥 → … → 1F)', () => {
    ssSetLevel(LEVEL.E)
    let y = ssFloorY(...FOYER_LANDING, LEVEL.E)
    expect(y).toBe(LEVEL.E)
    // 한 바퀴: 층 바닥(남) → 동 줄 북으로 → 쉼 단 → 서 줄 남으로 → 층 바닥
    const lap: [number, number][] = []
    for (let z = 6; z >= 0.6; z -= 0.1) lap.push([1.4, z])
    for (let x = 1.4; x >= -1.4; x -= 0.1) lap.push([x, 0.6])
    for (let z = 0.6; z <= 6; z += 0.1) lap.push([-1.4, z])
    for (let x = -1.4; x <= 0; x += 0.1) lap.push([x, 6])
    for (let i = 0; i < 2; i++) {
      for (const [x, z] of lap) {
        expect(ssWalkable(x, z), `${x},${z}`).toBe(true)
        const ny = ssFloorY(x, z, y)
        expect(Math.abs(ny - y)).toBeLessThanOrEqual(0.2 + 1e-9)
        y = ny
      }
    }
    expect(y).toBeCloseTo(LEVEL.T)
    // 1F 에서는 B1 통로로 못 나간다
    expect(ssWalkable(...FOYER_DOOR)).toBe(false)
    expect(ssFloorY(...LOBBY_LANDING, y)).toBeCloseTo(LEVEL.T)
  })

  it('문은 그 층 높이에서만 열린다 · 도착은 문에서 1.5m 이상', () => {
    const lobbyDoor = room.doors.find((d) => d.to === 'lobby')!
    expect(lobbyDoor.y).toBe(LEVEL.T)
    expect(room.doors.find((d) => d.to === 'foyer')!.y).toBe(LEVEL.E)
    expect(Math.hypot(LOBBY_DOOR[0] - LOBBY_LANDING[0], LOBBY_DOOR[1] - LOBBY_LANDING[1])).toBeGreaterThanOrEqual(1.5)
    expect(ssLevelsAt(...LOBBY_LANDING)).toContain(LEVEL.T)
  })

  it('B1 로비 쪽과 끊기지 않는다: 문을 밟는 자리 = 건너편 도착 자리', () => {
    // 이 방 문(반경 1m 앞) → 로비 도착
    expect(toFoyer(FOYER_DOOR[0], FOYER_DOOR[1] - 1)).toEqual(FOYER_SIDE_LANDING)
    // 로비 문(반경 1m 앞) → 이 방 도착
    const [fx, fz] = toFoyer(...FOYER_LANDING)
    expect(fx).toBeCloseTo(FOYER_SIDE_DOOR[0])
    expect(fz).toBeCloseTo(FOYER_SIDE_DOOR[1] - 1)
  })
})
