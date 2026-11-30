/** B2 식당 · 로비 복도 상호작용 지점: 준비 중 문 앞 토스트 + 식당 식탁 앉기 */
import { freeSeatFor } from '../../../cafe/spots'
import { usePeers } from '../../../net/presence'
import { usePlayer } from '../../../state/player'
import { toast } from '../../../ui/Toast'
import type { ActionSpot } from '../../Controls'
import { B2_CLOSED_DOORS, DINING_TABLES } from './layout'

export const B2_SPOTS: ActionSpot[] = [
  ...B2_CLOSED_DOORS.map((d): ActionSpot => ({
    x: d.spot[0],
    z: d.spot[1],
    label: `${d.name} (준비 중)`,
    run: () => toast(`${d.name}은(는) 준비 중이에요`),
  })),
  ...DINING_TABLES.map((t): ActionSpot => ({
    x: t.x,
    z: t.z,
    radius: 2.0,
    label: '식당 자리에 앉기',
    run() {
      const occupied = Object.values(usePeers.getState().peers)
        .filter((p) => p.pose === 'sit')
        .map((p): [number, number] => [p.pos[0], p.pos[1]])
      const seat = freeSeatFor(t.chairs, occupied, usePlayer.getState().pos)
      usePlayer.setState({ pos: seat, facing: seat[1] < t.z ? 0 : Math.PI })
      usePlayer.getState().sit()
    },
  })),
]
