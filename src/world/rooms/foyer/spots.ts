/** B1 화평홀·기쁨홀 로비 상호작용 지점: 화평홀·기쁨홀 문 앞 '준비 중' */
import { toast } from '../../../ui/Toast'
import type { ActionSpot } from '../../Controls'
import { HALLS } from './layout'

export const FOYER_SPOTS: ActionSpot[] = HALLS.map((h): ActionSpot => ({
  x: h.spot[0],
  z: h.spot[1],
  label: `${h.name} (준비 중)`,
  run: () => toast(`${h.name}은(는) 준비 중이에요`),
}))
