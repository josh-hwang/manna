import { describe, expect, it } from 'vitest'
import { CHURCH } from '../config/church'
import { GUIDE_DESTINATIONS, clearLine, findFloorPath, findRoomRoute, hasLineOfSight, sampleArrows, useGuide } from './guide'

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
    const route = findRoomRoute('lobby', 'sarangstair', lobby.spawn)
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

  it('경로 단순화가 장애물 모서리를 통과하지 않고, blocked 지점이 추가되면 우회 경로를 찾는다', () => {
    const lobby = CHURCH.rooms.lobby
    const route = findRoomRoute('lobby', 'cafe', lobby.spawn)
    const path = findFloorPath(lobby, lobby.spawn, route[0].doorAt)
    for (let i = 0; i < path.length - 1; i++) {
      expect(hasLineOfSight(lobby, path[i], path[i + 1])).toBe(true)
    }
    const mid: [number, number] = [(path[0][0] + path[1][0]) / 2, (path[0][1] + path[1][1]) / 2]
    const detour = findFloorPath(lobby, lobby.spawn, route[0].doorAt, { blocked: [mid], avoidRadius: 1.0 })
    expect(detour.length).toBeGreaterThanOrEqual(2)
    for (let i = 0; i < detour.length - 1; i++) {
      expect(hasLineOfSight(lobby, detour[i], detour[i + 1])).toBe(true)
    }
    useGuide.getState().startGuide('cafe', '원형커피숍')
    useGuide.getState().addBlocked(mid)
    expect(useGuide.getState().blockedSpots).toHaveLength(1)
    useGuide.getState().stopGuide()
    expect(useGuide.getState().blockedSpots).toHaveLength(0)
  })

  it('막힌 곳은 돌아간다: 장의자·기둥·장애물을 가로지르지 않는 경로 (사랑홀·로비·커피숍·B2·두란노)', () => {
    for (const id of ['sanctuary', 'lobby', 'cafe', 'b2', 'duranno'] as const) {
      const room = CHURCH.rooms[id]
      for (const d of room.doors) {
        const path = findFloorPath(room, room.spawn, d.at)
        for (let i = 1; i < path.length; i++) expect(clearLine(room, path[i - 1], path[i]), `${id} → ${d.to} 구간 ${i}`).toBe(true)
      }
    }
  })

  it('사랑홀 회중석 한가운데에서 뒤 출입문까지: 장의자를 피해 통로로 꺾어 간다', () => {
    const room = CHURCH.rooms.sanctuary
    const back = room.doors.find((d) => d.to === 'lobby')!
    const from: [number, number] = [3, 14] // 장의자 줄 사이
    const path = findFloorPath(room, from, back.at)
    expect(clearLine(room, path[0], path[path.length - 1])).toBe(false) // 곧장은 못 간다
    expect(path.length).toBeGreaterThan(2)
    for (let i = 1; i < path.length; i++) expect(clearLine(room, path[i - 1], path[i])).toBe(true)
  })
})
