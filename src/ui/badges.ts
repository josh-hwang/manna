import { prayerTitle, worshipTitle } from '../rewards/rewards'
import type { Profile } from '../state/profile'

/** 닉네임 앞 칭호 이모지: 👑 예배왕, 🙏 기도왕 (R5) */
export function badgesFor(p: Pick<Profile, 'attendance_count' | 'prayer_count'>): string {
  return (worshipTitle(p.attendance_count) !== 'none' ? '👑' : '') + (prayerTitle(p.prayer_count) !== 'none' ? '🙏' : '')
}
