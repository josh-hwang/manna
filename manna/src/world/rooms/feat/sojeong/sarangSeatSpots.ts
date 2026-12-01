/** 사랑홀 1·2층 '여기 앉기' 지점 (sarangSeats.ts 의 줄마다 통로 끝). World 의 sanctuary · sanctuary2f spots 에 더한다. */
import type { ActionSpot } from '../../../Controls'
import { usePeers } from '../../../../net/presence'
import { usePlayer } from '../../../../state/player'
import { SEAT_LINES, freeSeat, setStandBack, type SeatLine } from './sarangSeats'

export function seatSpots(room: SeatLine['room']): ActionSpot[] {
  return SEAT_LINES.filter((l) => l.room === room).flatMap((l) => l.aisles.map((a): ActionSpot => ({
    x: a[0],
    z: a[1],
    radius: 1.3,
    label: '이 줄에 앉기',
    run() {
      const peers = Object.values(usePeers.getState().peers)
        .filter((p) => p.pose === 'sit')
        .map((p): [number, number] => [p.pos[0], p.pos[1]])
      const seat = freeSeat(l, usePlayer.getState().pos, peers)
      setStandBack(room, a)
      usePlayer.setState({ pos: seat, facing: Math.PI }) // 강단을 본다
      usePlayer.getState().sit()
    },
  })))
}
