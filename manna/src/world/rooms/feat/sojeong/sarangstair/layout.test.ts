import { describe, expect, it } from 'vitest'
import { CHURCH } from '../../../../../config/church'
import { FOYER_DOOR, FOYER_LANDING, LEVEL, LOBBY_DOOR, LOBBY_LANDING, PASSAGE, SHAFT, ssFloorY, ssLevelsAt, ssSetLevel, ssWalkable } from './layout'

describe('사랑홀 가는 계단 (남, 영상 IMG_7888)', () => {
  const room = CHURCH.rooms.sarangstair

  it('B1 로비 ↔ 1F 사랑홀 로비만 잇는다 (원형커피숍 갈래 없음)', () => {
    expect(room.doors.map((d) => [d.to, d.pair])).toEqual([['foyer', 'foyer-sarangstair'], ['lobby', 'b1-stair-s']])
    expect(CHURCH.rooms.lobby.doors.find((d) => d.pair === 'b1-stair-s')!.to).toBe('sarangstair')
    expect(CHURCH.rooms.cafe.doors.some((d) => d.to === 'lobby')).toBe(false)
  })

  it('B1 바닥에서 걸어서 1F 까지 오른다 (왼편 줄 → 쉼 단 → 오른편 줄 → 가운데 바닥 → … → 1F)', () => {
    ssSetLevel(LEVEL.E)
    let y = ssFloorY(...FOYER_LANDING, LEVEL.E)
    expect(y).toBe(LEVEL.E)
    // 한 바퀴: 층 바닥(남) → 서 줄 북으로 → 쉼 단 → 동 줄 남으로 → 층 바닥
    const lap: [number, number][] = []
    for (let z = 6; z >= 0.6; z -= 0.1) lap.push([-1.4, z])
    for (let x = -1.4; x <= 1.4; x += 0.1) lap.push([x, 0.6])
    for (let z = 0.6; z <= 6; z += 0.1) lap.push([1.4, z])
    for (let x = 1.4; x >= 0; x -= 0.1) lap.push([x, 6])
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

  it('문은 그 층 높이에서만 열린다 · 도착은 문에서 1.5m 이상 · 계단이 끝나 화평홀이 보이는 입구에서 B1 로비로 바로 이동한다', () => {
    const lobbyDoor = room.doors.find((d) => d.to === 'lobby')!
    const foyerDoor = room.doors.find((d) => d.to === 'foyer')!
    expect(lobbyDoor.y).toBe(LEVEL.T)
    expect(foyerDoor.y).toBe(LEVEL.E)
    expect(Math.hypot(LOBBY_DOOR[0] - LOBBY_LANDING[0], LOBBY_DOOR[1] - LOBBY_LANDING[1])).toBeGreaterThanOrEqual(1.5)
    expect(Math.hypot(FOYER_DOOR[0] - FOYER_LANDING[0], FOYER_DOOR[1] - FOYER_LANDING[1])).toBeGreaterThanOrEqual(1.5)
    expect(ssLevelsAt(...LOBBY_LANDING)).toContain(LEVEL.T)
    expect(FOYER_DOOR[1]).toBeLessThanOrEqual(SHAFT.z1)
    expect(PASSAGE.z1).toBeLessThanOrEqual(9.5)
  })
})
