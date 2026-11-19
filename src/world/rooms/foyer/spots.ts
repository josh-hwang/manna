/** B1 화평홀·기쁨홀 로비 상호작용 지점: 기쁨홀·믿음홀·온유홀·자모실 문 앞 '준비 중' (화평홀 문은 실제로 들어간다) */
import { toast } from '../../../ui/Toast'
import type { ActionSpot } from '../../Controls'
import { CLOSED_DOORS, HALLS, closedSpot } from './layout'

export const FOYER_SPOTS: ActionSpot[] = HALLS.filter((h) => h.name !== '화평홀').map((h): ActionSpot => ({
  x: h.spot[0],
  z: h.spot[1],
  label: `${h.name} (준비 중)`,
  run: () => toast(`${h.name}은(는) 준비 중이에요`),
})).concat(CLOSED_DOORS.map((c): ActionSpot => {
  const [x, z] = closedSpot(c)
  return { x, z, label: `${c.name} (준비 중)`, run: () => toast(`${c.name}은(는) 준비 중이에요`) }
}))
