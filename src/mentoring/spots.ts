/** 원형커피숍 양육 테이블 2개의 상호작용 지점. 양육자면 '양육 테이블 열기', 아니면 안내만. */
import { toast } from '../ui/Toast'
import type { ActionSpot } from '../world/Controls'
import { MENTOR_TABLES } from '../world/rooms/cafe/layout'
import { useMentoring } from './mentoring'

export const LOGIN_FIRST = '로그인 후 사용할 수 있어요'
export const NOT_MENTOR_HINT = '양육 코드를 받으셨다면 메뉴의 "양육 코드 입력"을 눌러 주세요'

export function mentorSpots(isMentor: boolean, preview: boolean): ActionSpot[] {
  return MENTOR_TABLES.map((t) => ({
    x: t.x,
    z: t.z,
    radius: 1.8,
    label: isMentor ? '양육 테이블 열기' : '양육 테이블 (양육자 전용)',
    run() {
      if (preview) return toast(LOGIN_FIRST)
      if (!isMentor) return toast(NOT_MENTOR_HINT)
      void useMentoring.getState().open(t.id)
    },
  }))
}
