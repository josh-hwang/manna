/** 서 있는 사람마다 '💬 OO님과 대화하기' 지점 */
import type { RoomId } from '../../../../../config/church'
import type { ActionSpot } from '../../../../Controls'
import { useDm } from '../chat/dm'
import { npcsIn } from './npcs'

export const npcChatSpots = (room: RoomId): ActionSpot[] =>
  npcsIn(room).map((n) => ({
    x: n.x,
    z: n.z,
    radius: 2.0,
    label: `💬 ${n.name}님과 대화하기`,
    run: () => useDm.getState().open({ id: n.id, nickname: n.name }),
  }))
