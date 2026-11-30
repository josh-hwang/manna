/** B2 드림홀 상호작용: 원탁 자리에 앉기 */
import { freeSeatFor } from '../../../cafe/spots'
import { usePeers } from '../../../net/presence'
import { usePlayer } from '../../../state/player'
import type { ActionSpot } from '../../Controls'
import { DREAM_TABLES } from './layout'

export const DREAM_SPOTS: ActionSpot[] = DREAM_TABLES.map((t): ActionSpot => ({
  x: t.x,
  z: t.z,
  radius: 1.9,
  label: '자리에 앉기',
  run() {
    const occupied = Object.values(usePeers.getState().peers)
      .filter((p) => p.pose === 'sit')
      .map((p): [number, number] => [p.pos[0], p.pos[1]])
    const seat = freeSeatFor(t.seats, occupied, usePlayer.getState().pos)
    usePlayer.setState({ pos: seat, facing: Math.atan2(t.x - seat[0], t.z - seat[1]) })
    usePlayer.getState().sit()
  },
}))
