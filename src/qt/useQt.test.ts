import { expect, it } from 'vitest'
import { PREVIEW_PASSAGE, resolvePassage, seoulToday } from './useQt'

it('seoulToday: Asia/Seoul 날짜 (UTC 15:00 = 다음 날 0시)', () => {
  expect(seoulToday(new Date('2026-11-16T14:59:59Z'))).toBe('2026-11-16')
  expect(seoulToday(new Date('2026-11-16T15:00:00Z'))).toBe('2026-11-17')
})

it('resolvePassage: 오늘 등록본이면 todayMissing=false', () => {
  const row = { day: '2026-11-17', book: '시편', chapter: 23, verse_from: 1, verse_to: 6 }
  expect(resolvePassage(row, '2026-11-17')).toEqual({
    passage: { book: '시편', chapter: 23, verse_from: 1, verse_to: 6 },
    todayMissing: false,
  })
})

it('resolvePassage: 지난 날짜 본문이면 todayMissing=true', () => {
  const row = { day: '2026-11-15', book: '시편', chapter: 23, verse_from: 1, verse_to: 6 }
  expect(resolvePassage(row, '2026-11-17').todayMissing).toBe(true)
})

it('resolvePassage: 등록된 본문이 하나도 없으면 기본 본문(요한복음 3:1-15) + todayMissing', () => {
  expect(resolvePassage(null, '2026-11-17')).toEqual({ passage: PREVIEW_PASSAGE, todayMissing: true })
  expect(PREVIEW_PASSAGE).toEqual({ book: '요한복음', chapter: 3, verse_from: 1, verse_to: 15 })
})
