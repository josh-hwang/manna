/** 원형커피숍 QT 테이블 3개의 'QT 하기' — 빈 의자에 앉아(QT 모드) 오늘의 QT 패널을 연다. */
import { usePeers } from '../net/presence'
import { usePlayer } from '../state/player'
import type { ActionSpot } from '../world/Controls'
import { QT_TABLES, qtSeats } from '../world/rooms/cafe/layout'
import { useQtPanel } from './QtPanel'

/** 이 거리 안에 다른 사람이 앉아 있으면 그 의자는 찬 것으로 본다 */
const TAKEN_R = 0.3

/** 테이블의 두 의자 중 비어 있고 from 에서 가까운 쪽 (둘 다 차면 가까운 쪽) */
export function qtSeatFor(
  t: { x: number; z: number },
  occupied: [number, number][],
  from: [number, number],
): [number, number] {
  const d = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1])
  const seats = [...qtSeats(t)].sort((a, b) => d(a, from) - d(b, from))
  return seats.find((s) => !occupied.some((o) => d(o, s) < TAKEN_R)) ?? seats[0]
}

export const QT_SPOTS: ActionSpot[] = QT_TABLES.map((t) => ({
  x: t.x,
  z: t.z,
  radius: 1.8,
  label: 'QT 하기',
  run() {
    const occupied = Object.values(usePeers.getState().peers)
      .filter((p) => p.pose === 'sit')
      .map((p): [number, number] => [p.pos[0], p.pos[1]])
    const seat = qtSeatFor(t, occupied, usePlayer.getState().pos)
    // facing 0 = +z 를 봄 → 의자에서 테이블 쪽
    usePlayer.setState({ pos: seat, facing: Math.atan2(t.x - seat[0], t.z - seat[1]) })
    usePlayer.getState().sit({ qt: true })
    useQtPanel.getState().show()
  },
}))
