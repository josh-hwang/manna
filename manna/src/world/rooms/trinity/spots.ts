/** B2 트리니티 학생식당 상호작용: 식탁 자리에 앉기 */
import { freeSeatFor } from '../../../cafe/spots'
import { usePeers } from '../../../net/presence'
import { usePlayer } from '../../../state/player'
import type { ActionSpot } from '../../Controls'
import { TRINITY_TABLES } from './layout'

export const TRINITY_SPOTS: ActionSpot[] = TRINITY_TABLES.map((t): ActionSpot => ({
  x: t.x,
  z: t.z,
  radius: 2.0,
  label: '자리에 앉기',
  run() {
    const occupied = Object.values(usePeers.getState().peers)
      .filter((p) => p.pose === 'sit')
      .map((p): [number, number] => [p.pos[0], p.pos[1]])
    const seat = freeSeatFor(t.seats, occupied, usePlayer.getState().pos)
    usePlayer.setState({ pos: seat, facing: seat[1] < t.z ? 0 : Math.PI })
    usePlayer.getState().sit()
  },
}))
