// @vitest-environment jsdom
/** 실제 useQt + 가짜 Supabase/fetch: 관리자가 본문을 잘못 등록해도 QT는 마칠 수 있다 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { usePlayer } from '../state/player'
import { PREVIEW_PROFILE } from '../state/previewData'
import { useProfile } from '../state/profile'
import { useUi } from '../state/ui'
import BOOK_NAMES from './books.json'
import { BOOKS, clearBibleCache } from './bible'
import QtPanel, { useQtPanel } from './QtPanel'
import { seoulToday } from './useQt'

const db = vi.hoisted(() => ({
  passages: [] as object[],
  done: false,
}))

vi.mock('../lib/supabase', () => {
  const query = (table: string) => {
    const result = () =>
      table === 'qt_passages'
        ? { data: db.passages, error: null }
        : { data: db.done ? { day: 'x' } : null, error: null }
    const q: Record<string, unknown> = {}
    for (const m of ['select', 'lte', 'order', 'limit', 'eq']) q[m] = () => q
    q.maybeSingle = async () => result()
    q.then = (ok: (v: unknown) => unknown, bad?: (e: unknown) => unknown) => Promise.resolve(result()).then(ok, bad)
    return q
  }
  return { supabase: { from: query } }
})

/** vitest 는 저장소 루트에서 실행된다 (jsdom 환경에서는 import.meta.url 이 file: 이 아니다) */
const ROOT = process.cwd()
const publicBook = (no: number) =>
  JSON.parse(readFileSync(join(ROOT, `public/bible/krv/${String(no).padStart(2, '0')}.json`), 'utf8'))
const fetchMock = vi.fn()

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})
beforeEach(() => {
  clearBibleCache()
  fetchMock.mockReset()
  fetchMock.mockImplementation(async (url: string) => ({ ok: true, json: async () => publicBook(Number(/(\d\d)\.json$/.exec(url)![1])) }))
  vi.stubGlobal('fetch', fetchMock)
  db.done = false
  useProfile.setState({ profile: { ...PREVIEW_PROFILE, id: 'u1' } })
  usePlayer.getState().changeRoom('cafe')
  usePlayer.getState().sit({ qt: true })
  useQtPanel.setState({ open: true })
  useUi.setState({ modals: 0 })
})

const today = seoulToday()
const button = () => screen.getByRole('button', { name: /QT 마치기|오늘 QT를 마쳤어요/ }) as HTMLButtonElement
const type = (v: string) => act(() => void fireEvent.change(screen.getByLabelText('오늘 마음에 남은 한 줄'), { target: { value: v } }))

it('오늘 책 이름이 잘못되면 → 가장 최근 정상 본문 + 안내, 입력하면 버튼 활성', async () => {
  db.passages = [
    { day: today, book: '요한', chapter: 3, verse_from: 1, verse_to: 5 },
    { day: '2020-01-02', book: '시편', chapter: 23, verse_from: 1, verse_to: 2 },
  ]
  render(<QtPanel preview={false} />)
  expect(await screen.findByText('📖 오늘의 QT · 시편 23:1-2')).toBeTruthy()
  expect(screen.getByText('오늘 등록된 QT 본문이 없어요 · 가장 최근 본문이에요')).toBeTruthy()
  expect(screen.getByText(/여호와는 나의 목자시니/)).toBeTruthy()
  expect(button().disabled).toBe(true)
  type('부족함이 없으리로다')
  expect(button().disabled).toBe(false)
})

it('절 범위가 잘못되고 다른 정상 본문도 없으면 → 요한복음 3:1-15 + 안내', async () => {
  db.passages = [{ day: today, book: '요한복음', chapter: 3, verse_from: 1, verse_to: 99 }]
  render(<QtPanel preview={false} />)
  expect(await screen.findByText('📖 오늘의 QT · 요한복음 3:1-15')).toBeTruthy()
  expect(screen.getByText('오늘 등록된 QT 본문이 없어요 · 가장 최근 본문이에요')).toBeTruthy()
  type('한 줄')
  expect(button().disabled).toBe(false)
})

it('오늘 이미 했고 등록이 잘못돼도 → 버튼 비활성', async () => {
  db.done = true
  db.passages = [{ day: today, book: '요한', chapter: 3, verse_from: 1, verse_to: 5 }]
  render(<QtPanel preview={false} />)
  expect(await screen.findByText('📖 오늘의 QT · 요한복음 3:1-15')).toBeTruthy()
  type('한 줄')
  expect(button().disabled).toBe(true)
  expect(button().textContent).toBe('오늘 QT를 마쳤어요 ✓')
})

it('불러오기(네트워크) 실패 → 오류 + 다시 시도로 회복', async () => {
  db.passages = [{ day: today, book: '요한복음', chapter: 3, verse_from: 16, verse_to: 16 }]
  fetchMock.mockResolvedValueOnce({ ok: false, json: async () => ({}) })
  render(<QtPanel preview={false} />)
  expect(await screen.findByText(/본문을 불러오지 못했어요/)).toBeTruthy()
  await act(async () => void fireEvent.click(screen.getByRole('button', { name: '다시 시도' })))
  expect(await screen.findByText('📖 오늘의 QT · 요한복음 3:16')).toBeTruthy()
  expect(screen.queryByText(/오늘 등록된 QT 본문이 없어요/)).toBeNull()
})

it('책 이름 목록은 하나(books.json): bible.ts BOOKS 와 build-bible.mjs 가 같은 파일을 쓴다', () => {
  expect(BOOKS.map((b) => b.name)).toEqual(BOOK_NAMES)
  const script = readFileSync(join(ROOT, 'scripts/build-bible.mjs'), 'utf8')
  expect(script).toContain("src/qt/books.json")
  expect(script).not.toMatch(/'창세기'/)
})
