/** B1 화평홀·기쁨홀 로비 상호작용 지점: 기쁨홀·믿음홀·온유홀·자모실 문 앞 '준비 중' (화평홀·기쁨홀 문은 실제로 들어간다) */
import { toast } from '../../../ui/Toast'
import type { ActionSpot } from '../../Controls'
import { freeSeatFor } from '../../../cafe/spots'
import { usePeers } from '../../../net/presence'
import { usePlayer } from '../../../state/player'
import { CLOSED_DOORS, HALLS, SOFA_GROUPS, closedSpot, sofasOf } from './layout'

export const FOYER_SPOTS: ActionSpot[] = HALLS.filter(() => false).map((h): ActionSpot => ({
  x: h.spot[0],
  z: h.spot[1],
  label: `${h.name} (준비 중)`,
  run: () => toast(`${h.name}은(는) 준비 중이에요`),
})).concat(CLOSED_DOORS.map((c): ActionSpot => {
  const [x, z] = closedSpot(c)
  return { x, z, label: `${c.name} (준비 중)`, run: () => toast(`${c.name}은(는) 준비 중이에요`) }
}))

/** 벽 소파 두 곳: 다가가면 '소파에 앉기' → 그 곳의 비어 있는 가장 가까운 소파에 앉아 복도를 본다 */
for (const g of SOFA_GROUPS) {
  const sofas = sofasOf(g)
  const front = sofas.slice(5)
  FOYER_SPOTS.push({
    x: front.reduce((a, s) => a + s.x, 0) / front.length,
    z: front[0].z - Math.sign(g.wallZ) * 1.3,
    radius: 4.4,
    label: '소파에 앉기',
    run() {
      const occupied = Object.values(usePeers.getState().peers)
        .filter((p) => p.pose === 'sit')
        .map((p): [number, number] => [p.pos[0], p.pos[1]])
      const seat = freeSeatFor(sofas.map((s): [number, number] => [s.x, s.z]), occupied, usePlayer.getState().pos)
      usePlayer.setState({ pos: seat, facing: g.facing })
      usePlayer.getState().sit()
    },
  })
}
