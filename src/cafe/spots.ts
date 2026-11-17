/** 원형커피숍 상호작용 지점: 카운터 '커피 받기' + 둘레 문 '준비 중'. QT·양육 테이블 spot 은 Task 5·6 이 더한다. */
import { toast } from '../ui/Toast'
import type { ActionSpot } from '../world/Controls'
import { COUNTER_SPOT, HALL_DOORS } from '../world/rooms/cafe/layout'
import { useCoffeeMenu } from './CoffeeMenu'

export const CAFE_SPOTS: ActionSpot[] = [
  { x: COUNTER_SPOT.x, z: COUNTER_SPOT.z, label: '커피 받기', run: () => useCoffeeMenu.getState().show() },
  ...HALL_DOORS.map((d): ActionSpot => ({
    x: d.x,
    z: d.z,
    label: `${d.name} (준비 중)`,
    run: () => toast(`${d.name}은(는) 준비 중이에요`),
  })),
]
