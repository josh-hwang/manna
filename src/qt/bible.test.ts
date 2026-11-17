import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BOOKS, bookNo, clearBibleCache, loadPassage } from './bible'

const JN316 = '하나님이 세상을 이처럼 사랑하사 독생자를 주셨으니 이는 저를 믿는 자마다 멸망치 않고 영생을 얻게 하려 하심이니라'
const publicBook = (no: number) =>
  JSON.parse(
    readFileSync(fileURLToPath(new URL(`../../public/bible/krv/${String(no).padStart(2, '0')}.json`, import.meta.url)), 'utf8'),
  ) as { book: string; chapters: string[][] }

describe('BOOKS', () => {
  it('66권, 창세기…요한계시록, 번호 1..66', () => {
    expect(BOOKS).toHaveLength(66)
    expect(BOOKS[0]).toEqual({ no: 1, name: '창세기' })
    expect(BOOKS[65]).toEqual({ no: 66, name: '요한계시록' })
    expect(BOOKS.map((b) => b.no)).toEqual(Array.from({ length: 66 }, (_, i) => i + 1))
  })

  it('bookNo: 이름 → 번호, 없으면 null (앞뒤 공백 허용)', () => {
    expect(bookNo('요한복음')).toBe(43)
    expect(bookNo('창세기')).toBe(1)
    expect(bookNo(' 시편 ')).toBe(19)
    expect(bookNo('요한')).toBeNull()
  })

  it('public/bible/krv 파일의 책 이름이 BOOKS와 같다 (개역한글 본문)', () => {
    for (const b of BOOKS) expect(publicBook(b.no).book).toBe(b.name)
    expect(publicBook(43).chapters[2][15]).toBe(JN316)
    expect(publicBook(1).chapters[0][0]).toBe('태초에 하나님이 천지를 창조하시니라')
    expect(publicBook(19).chapters[118]).toHaveLength(176)
  })
})

describe('loadPassage', () => {
  const fetchMock = vi.fn()
  beforeEach(() => {
    clearBibleCache()
    fetchMock.mockReset()
    fetchMock.mockImplementation(async (url: string) => {
      const no = Number(/(\d\d)\.json$/.exec(url)![1])
      return { ok: true, json: async () => publicBook(no) }
    })
    vi.stubGlobal('fetch', fetchMock)
  })
  afterEach(() => vi.unstubAllGlobals())

  it('요한복음 3:16-16 → 개역한글 본문, /bible/krv/43.json', async () => {
    const vs = await loadPassage({ book: '요한복음', chapter: 3, verse_from: 16, verse_to: 16 })
    expect(vs).toEqual([{ n: 16, text: JN316 }])
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/bible\/krv\/43\.json$/)
  })

  it('범위는 절 번호와 함께 순서대로', async () => {
    const vs = await loadPassage({ book: '요한복음', chapter: 3, verse_from: 1, verse_to: 15 })
    expect(vs.map((v) => v.n)).toEqual(Array.from({ length: 15 }, (_, i) => i + 1))
    expect(vs[0].text).toMatch(/^바리새인 중에 니고데모라/)
  })

  it('두 번째 호출은 fetch 하지 않는다 (메모리 캐시)', async () => {
    await loadPassage({ book: '요한복음', chapter: 3, verse_from: 16, verse_to: 16 })
    await loadPassage({ book: '요한복음', chapter: 1, verse_from: 1, verse_to: 3 })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('없는 책/장/절 → passage_not_found', async () => {
    const bad = [
      { book: '요한', chapter: 1, verse_from: 1, verse_to: 1 },
      { book: '요한복음', chapter: 22, verse_from: 1, verse_to: 1 },
      { book: '요한복음', chapter: 3, verse_from: 30, verse_to: 40 },
      { book: '요한복음', chapter: 3, verse_from: 0, verse_to: 2 },
      { book: '요한복음', chapter: 3, verse_from: 5, verse_to: 4 },
    ]
    for (const p of bad) await expect(loadPassage(p)).rejects.toThrow('passage_not_found')
  })

  it('한국어판에 없는(앞 절에 합쳐진) 빈 절은 건너뛴다 — 마태복음 18:10-12', async () => {
    const vs = await loadPassage({ book: '마태복음', chapter: 18, verse_from: 10, verse_to: 12 })
    expect(vs.map((v) => v.n)).toEqual([10, 12])
  })

  it('불러오기 실패는 캐시하지 않는다', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, json: async () => ({}) })
    await expect(loadPassage({ book: '요한복음', chapter: 3, verse_from: 16, verse_to: 16 })).rejects.toThrow()
    await expect(loadPassage({ book: '요한복음', chapter: 3, verse_from: 16, verse_to: 16 })).resolves.toHaveLength(1)
  })
})
