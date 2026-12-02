import { describe, expect, it } from 'vitest'
import { CHURCH, isWalkable } from '../../../../config/church'
import { usePlayer } from '../../../../state/player'
import { JOY_SEAT_LINES, joySeatSpots } from './joySeats'
import { JOY_QT } from './qt/qtGroups'

describe('기쁨홀 의자에 앉기 (사용자 요청)', () => {
  it('줄마다 통로에 앉기 지점이 있고 걸을 수 있다', () => {
    expect(JOY_SEAT_LINES.length).toBeGreaterThanOrEqual(21)
    for (const l of JOY_SEAT_LINES) {
      expect(l.seats.length).toBeGreaterThan(5)
      for (const a of l.aisles) expect(isWalkable(CHURCH.rooms.joy, ...a), `${a}`).toBe(true)
    }
  })

  it('누르면 그 줄 빈 의자에 무대를 보고 앉는다 (QT 하는 사람 자리는 피한다)', () => {
    const spots = joySeatSpots()
    usePlayer.setState({ room: 'joy', pos: [spots[0].x, spots[0].z] })
    spots[0].run()
    const s = usePlayer.getState()
    expect(s.pose).toBe('sit')
    expect(s.facing).toBeCloseTo(Math.PI / 2)
    expect(JOY_QT.some((q) => Math.hypot(q.x - s.pos[0], q.z - s.pos[1]) < 0.3)).toBe(false)
    usePlayer.getState().stand()
  })
})
