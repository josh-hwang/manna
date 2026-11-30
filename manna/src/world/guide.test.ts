import { describe, expect, it } from 'vitest'
import { CHURCH } from '../config/church'
import { GUIDE_DESTINATIONS, findFloorPath, findRoomRoute, sampleArrows } from './guide'

describe('길잡이 동선 탐색 (guide)', () => {
  it('길잡이 목록의 모든 홀은 CHURCH.rooms에 등록되어 있다', () => {
    for (const d of GUIDE_DESTINATIONS) {
      expect(CHURCH.rooms[d.room], d.room).toBeDefined()
    }
  })

  it('지상주차장(outside) → B2 드림홀(dream) · 시온홀(zion)까지 문/계단 경유 경로를 찾는다', () => {
    const toDream = findRoomRoute('outside', 'dream')
    expect(toDream.length).toBeGreaterThanOrEqual(2)
    expect(toDream[toDream.length - 1].to).toBe('dream')

    const toZion = findRoomRoute('outside', 'zion')
    expect(toZion.length).toBeGreaterThanOrEqual(2)
    expect(toZion[toZion.length - 1].to).toBe('zion')
  })

  it('사랑홀 로비에서 첫 목적지 문까지 바닥 경로와 화살표를 생성한다', () => {
    const lobby = CHURCH.rooms.lobby
    const route = findRoomRoute('lobby', 'cafe', lobby.spawn)
    expect(route.length).toBe(1)
    const path = findFloorPath(lobby, lobby.spawn, route[0].doorAt)
    expect(path.length).toBeGreaterThanOrEqual(2)
    const arrows = sampleArrows(path, 1.5)
    expect(arrows.length).toBeGreaterThan(0)
    for (const a of arrows) {
      expect(Number.isFinite(a.x)).toBe(true)
      expect(Number.isFinite(a.z)).toBe(true)
      expect(Number.isFinite(a.yaw)).toBe(true)
    }
  })
})
