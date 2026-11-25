import { expect, it, vi } from 'vitest'
import { PREVIEW_PASSAGE, pickPassage, resolvePassage, seoulToday } from './useQt'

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

const TODAY = '2026-11-17'
const row = (day: string, book: string, chapter = 3, verse_from = 16, verse_to = 16) => ({ day, book, chapter, verse_from, verse_to })
const fakeLoad = vi.fn(async (p: { book: string; verse_from: number; verse_to: number }) => {
  if (p.book === '요한' || p.verse_to > 36) throw new Error('passage_not_found')
  if (p.book === '네트워크') throw new Error('bible_load_failed')
  return [{ n: p.verse_from, text: `${p.book} 본문` }]
})

it('pickPassage: 오늘 등록본이 정상이면 그대로, todayMissing=false', async () => {
  const r = await pickPassage([row(TODAY, '요한복음')], TODAY, fakeLoad)
  expect(r.passage.book).toBe('요한복음')
  expect(r.todayMissing).toBe(false)
  expect(r.verses).toEqual([{ n: 16, text: '요한복음 본문' }])
})

it('pickPassage: 오늘 등록이 잘못되면(책 이름·절 범위) 가장 최근의 정상 본문 + todayMissing', async () => {
  const r = await pickPassage([row(TODAY, '요한'), row('2026-11-16', '시편', 3, 30, 40), row('2026-11-15', '로마서')], TODAY, fakeLoad)
  expect(r.passage).toEqual({ book: '로마서', chapter: 3, verse_from: 16, verse_to: 16 })
  expect(r.todayMissing).toBe(true)
})

it('pickPassage: 정상 본문이 하나도 없으면 요한복음 3:1-15 + todayMissing', async () => {
  const r = await pickPassage([row(TODAY, '요한')], TODAY, fakeLoad)
  expect(r.passage).toEqual(PREVIEW_PASSAGE)
  expect(r.todayMissing).toBe(true)
  const r2 = await pickPassage([], TODAY, fakeLoad)
  expect(r2.passage).toEqual(PREVIEW_PASSAGE)
})

it('pickPassage: passage_not_found 가 아닌 오류(불러오기 실패)는 그대로 던진다', async () => {
  await expect(pickPassage([row(TODAY, '네트워크')], TODAY, fakeLoad)).rejects.toThrow('bible_load_failed')
})
