/** 두란노 서점 앞 상호작용 지점: 오른편 지상주차장 유리 양문 앞 '준비 중' */
import { toast } from '../../../ui/Toast'
import type { ActionSpot } from '../../Controls'
import { PARKING_DOOR } from './layout'

export const PLAZA_SPOTS: ActionSpot[] = [
  { x: PARKING_DOOR.spot[0], z: PARKING_DOOR.spot[1], label: '지상주차장 (준비 중)', run: () => toast('지상주차장은 준비 중이에요') },
]
