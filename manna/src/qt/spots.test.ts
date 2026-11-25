import { beforeEach, expect, it } from 'vitest'
import { usePeers } from '../net/presence'
import { usePlayer } from '../state/player'
import { QT_TABLES, qtSeats } from '../world/rooms/cafe/layout'
import { useQtPanel } from './QtPanel'
import { QT_SPOTS, qtSeatFor } from './spots'

beforeEach(() => {
  usePlayer.getState().changeRoom('cafe')
  usePeers.setState({ peers: {} })
  useQtPanel.setState({ open: false })
})

it('QT 테이블마다 "QT 하기" (테이블 가운데)', () => {
  expect(QT_SPOTS).toHaveLength(3)
  QT_TABLES.forEach((t, i) => {
    expect(QT_SPOTS[i]).toMatchObject({ x: t.x, z: t.z, label: 'QT 하기' })
  })
})

it('qtSeatFor: 빈 의자 중 가까운 쪽, 둘 다 차면 가까운 쪽', () => {
  const t = QT_TABLES[0]
  const [w, e] = qtSeats(t)
  expect(qtSeatFor(t, [], [t.x + 2, t.z])).toEqual(e)
  expect(qtSeatFor(t, [], [t.x - 2, t.z])).toEqual(w)
  expect(qtSeatFor(t, [[e[0] + 0.05, e[1]]], [t.x + 2, t.z])).toEqual(w)
  expect(qtSeatFor(t, [w, e], [t.x + 2, t.z])).toEqual(e)
})

it('"QT 하기": 의자에 앉아 테이블을 보고, QT 모드 + 패널 열림', () => {
  const t = QT_TABLES[1]
  const [, e] = qtSeats(t)
  usePlayer.setState({ pos: [t.x + 1.6, t.z + 0.3] })
  QT_SPOTS[1].run()
  const s = usePlayer.getState()
  expect(s.pos).toEqual(e)
  expect(s.pose).toBe('sit')
  expect(s.qt).toBe(true)
  // 동쪽 의자 → 서쪽(테이블)을 본다: facing = atan2(dx, dz) = -π/2
  expect(s.facing).toBeCloseTo(-Math.PI / 2)
  expect(useQtPanel.getState().open).toBe(true)
})

it('다른 사람이 앉은 의자는 피한다', () => {
  const t = QT_TABLES[0]
  const [w, e] = qtSeats(t)
  usePeers.setState({
    peers: { x: { id: 'x', pos: [e[0], e[1]], pose: 'sit' } as never },
  })
  usePlayer.setState({ pos: [t.x + 1.6, t.z] })
  QT_SPOTS[0].run()
  expect(usePlayer.getState().pos).toEqual(w)
})
