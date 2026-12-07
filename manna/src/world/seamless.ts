/**
 * 사랑홀 1층 ↔ 2층은 같은 건물을 높이만 바꿔 보는 것이라, 흰 계단을 걸어 오르내릴 때는 화면을 끊지 않는다 (사용자 요청):
 * 장면을 다시 만들지 않고, 검은 막 없이, 걷던 자리·방향·시점 그대로 방만 바꾼다. 순수 데이터라 three 없이 테스트한다.
 */
import type { RoomId } from '../config/church'

export const isSarangHall = (room: RoomId) => room === 'sanctuary' || room === 'sanctuary2f'

/** 걸어서 이어지는 문(흰 계단)인가 */
export const isSeamlessDoor = (from: RoomId, to: RoomId, pair?: string) =>
  isSarangHall(from) && isSarangHall(to) && !!pair?.startsWith('sarang-stair')

/** 2층 장면은 본당을 발코니 높이만큼 내려 놓은 것 — 방을 바꿀 때 카메라를 이만큼 옮기면 같은 곳을 본다 */
export const HALL_LIFT = 6
export const hallShift = (to: RoomId) => (to === 'sanctuary2f' ? -HALL_LIFT : HALL_LIFT)
