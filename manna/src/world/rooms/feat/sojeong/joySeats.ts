/**
 * 기쁨홀 극장 의자 어디에나 앉기 (소정 작업, 사용자 요청). 줄 사이(넓힌 통로)를 걷다가 '이 줄에 앉기' 를 누르면
 * 그 줄에서 비어 있는(QT 하는 사람·다른 접속자가 없는) 가장 가까운 의자에 무대를 보고 앉는다.
 */
import { CHURCH, isWalkable } from '../../../../config/church'
import type { ActionSpot } from '../../../Controls'
import { usePeers } from '../../../../net/presence'
import { usePlayer } from '../../../../state/player'
import { SEAT_ROW_GAP, SEAT_ROW_X, SEAT_SECTIONS, seats } from '../../joy/layout'
import { JOY_QT } from './qt/qtGroups'
import { freeSeat, type SeatLine } from './sarangSeats'

/** 줄(x) × 구역마다 한 줄: 의자들 · 그 줄 바로 뒤(서쪽) 통로에 2m 마다 서는 곳 */
export const JOY_SEAT_LINES: SeatLine[] = SEAT_ROW_X.flatMap((x) => SEAT_SECTIONS.map(([z0, z1]): SeatLine => {
  const ss = seats().filter(([sx, sz]) => Math.abs(sx - x) < 0.01 && sz >= z0 - 0.01 && sz <= z1 + 0.01)
  const aisles: [number, number][] = []
  for (let z = z0 + 0.6; z <= z1 - 0.5; z += 2) aisles.push([x - SEAT_ROW_GAP / 2, Math.round(z * 100) / 100])
  return { room: 'joy', seats: ss, aisles: aisles.filter((a) => isWalkable(CHURCH.rooms.joy, ...a)) }
}))
const NPC: [number, number][] = JOY_QT.map((s) => [s.x, s.z])

export function joySeatSpots(): ActionSpot[] {
  return JOY_SEAT_LINES.flatMap((l) => l.aisles.map((a): ActionSpot => ({
    x: a[0],
    z: a[1],
    radius: 1.1,
    label: '이 줄에 앉기',
    run() {
      const peers = Object.values(usePeers.getState().peers).filter((p) => p.pose === 'sit').map((p): [number, number] => [p.pos[0], p.pos[1]])
      const seat = freeSeat(l, usePlayer.getState().pos, [...NPC, ...peers])
      usePlayer.setState({ pos: seat, facing: Math.PI / 2 }) // 무대(동)를 본다
      usePlayer.getState().sit()
    },
  })))
}
