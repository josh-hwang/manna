import { CHURCH, type RoomId } from '../config/church'

/**
 * 왼쪽 위 장소 표시 (<b>tag</b>name). 사랑홀에 앉아 예배 중이면 레퍼런스 loop()처럼
 * '<b>예배 중</b>사랑홀 회중석', 그 밖에는 '<b>1F</b>방 이름'.
 */
export function placeLabel(room: RoomId, seated: boolean): { tag: string; name: string } {
  if (room === 'sanctuary' && seated) return { tag: '예배 중', name: '사랑홀 회중석' }
  return { tag: '1F', name: CHURCH.rooms[room].name }
}
