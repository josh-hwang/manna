import { SEAT_SPOT } from './layout'
import { usePlayer } from '../../../state/player'
import { takeStandBack } from '../feat/sojeong/sarangSeats'

/**
 * standUp(): 회중석에서 일어날 때만 가로 통로 '자리에 앉아 예배드리기' 지점으로 옮긴다.
 * 강단 앞 기도(kneel)에서 일어나면 제자리에 그대로 선다. 반환값 = 구독 해제.
 */
export function watchStandUp(): () => void {
  return usePlayer.subscribe((s, prev) => {
    if (prev.pose === 'sit' && s.pose === 'stand' && (s.room === 'sanctuary' || s.room === 'sanctuary2f')) {
      // '이 줄에 앉기' 로 앉았으면 그 줄 통로 끝으로, 아니면 (1층) 가로 통로 지점으로
      const back = takeStandBack(s.room)
      if (back) usePlayer.setState({ pos: back, facing: Math.PI })
      else if (s.room === 'sanctuary') usePlayer.setState({ pos: [SEAT_SPOT.x, SEAT_SPOT.z], facing: Math.PI })
    }
  })
}
