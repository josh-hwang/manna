/** 서 있는 사람마다 '💬 OO님과 대화하기' 지점 */
import type { RoomId } from '../../../../../config/church'
import type { ActionSpot } from '../../../../Controls'
import { useDm } from '../chat/dm'
import { FOYER_SOFA_SITTERS } from '../qt/qtGroups'
import { honorific, npcsIn } from './npcs'

const SOFA_NAMES = ['나오미', '사무엘', '루디아', '바울', '마리아', '디모데', '룻', '베드로', '드보라', '야곱', '리브가', '요한', '미리암', '갈렙']
/** 앉아 있는 사람(대화 상대): B1 로비 복도 1인 소파 (사용자 요청) */
const SEATED: Partial<Record<RoomId, { id: string; name: string; x: number; z: number }[]>> = {
  foyer: FOYER_SOFA_SITTERS.map((s, i) => ({ id: `npc:sofa:${i}`, name: SOFA_NAMES[i % SOFA_NAMES.length], x: s.x, z: s.z })),
}

const chatSpot = (id: string, name: string, x: number, z: number, radius: number): ActionSpot => ({
  x, z, radius,
  label: `💬 ${honorific(name)}과 대화하기`,
  run: () => useDm.getState().open({ id, nickname: name }),
})

/** 서 있는 사람 + (그 방에 있으면) 소파에 앉은 사람마다 '💬 OO님과 대화하기' */
export const npcChatSpots = (room: RoomId): ActionSpot[] => [
  ...npcsIn(room).map((n) => chatSpot(n.id, n.name, n.x, n.z, 2.0)),
  ...(SEATED[room] ?? []).map((n) => chatSpot(n.id, n.name, n.x, n.z, 1.8)),
]
