/** B1 화평홀·기쁨홀 로비 상호작용 지점: 기쁨홀·믿음홀·온유홀·자모실 문 앞 '준비 중' (화평홀·기쁨홀 문은 실제로 들어간다) */
import { toast } from '../../../ui/Toast'
import type { ActionSpot } from '../../Controls'
import { freeSeatFor } from '../../../cafe/spots'
import { usePeers } from '../../../net/presence'
import { usePlayer } from '../../../state/player'
import { CLOSED_DOORS, HALLS, SOFAS, SOFA_FACING, closedSpot } from './layout'

export const FOYER_SPOTS: ActionSpot[] = HALLS.filter(() => false).map((h): ActionSpot => ({
  x: h.spot[0],
  z: h.spot[1],
  label: `${h.name} (준비 중)`,
  run: () => toast(`${h.name}은(는) 준비 중이에요`),
})).concat(CLOSED_DOORS.map((c): ActionSpot => {
  const [x, z] = closedSpot(c)
  return { x, z, label: `${c.name} (준비 중)`, run: () => toast(`${c.name}은(는) 준비 중이에요`) }
}))

/** 남쪽 벽 소파: 다가가면 '소파에 앉기' → 비어 있는 가장 가까운 소파에 앉아 북쪽(복도)을 본다 */
const SOFA_ROW_CENTER: [number, number] = [SOFAS.reduce((a, s) => a + s[0], 0) / SOFAS.length, Math.min(...SOFAS.map((s) => s[1])) - 1.2]
FOYER_SPOTS.push({
  x: SOFA_ROW_CENTER[0],
  z: SOFA_ROW_CENTER[1],
  radius: 4.2,
  label: '소파에 앉기',
  run() {
    const occupied = Object.values(usePeers.getState().peers)
      .filter((p) => p.pose === 'sit')
      .map((p): [number, number] => [p.pos[0], p.pos[1]])
    const seat = freeSeatFor(SOFAS, occupied, usePlayer.getState().pos)
    usePlayer.setState({ pos: seat, facing: SOFA_FACING })
    usePlayer.getState().sit()
  },
})
