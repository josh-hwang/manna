/** B1 화평홀·기쁨홀 로비 상호작용 지점: 화평홀·기쁨홀·자모실 문 앞, 두 홀 사이 복도 입구 '준비 중' */
import { toast } from '../../../ui/Toast'
import type { ActionSpot } from '../../Controls'
import { CORRIDOR, HALLS } from './layout'

export const FOYER_SPOTS: ActionSpot[] = [
  ...HALLS.map((h): ActionSpot => ({
    x: h.spot[0],
    z: h.spot[1],
    label: `${h.name} (준비 중)`,
    run: () => toast(`${h.name}은(는) 준비 중이에요`),
  })),
  // 화평홀과 기쁨홀 사이 복도
  { x: CORRIDOR.spot[0], z: CORRIDOR.spot[1], label: `${CORRIDOR.label} (준비 중)`, run: () => toast(`${CORRIDOR.label}은(는) 준비 중이에요`) },
]
