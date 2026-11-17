/**
 * 개역한글(1961, 저작권 만료) 본문 — public/bible/krv/{01..66}.json 을 필요한 책만 불러와 메모리에 둔다.
 * 데이터는 scripts/build-bible.mjs 로 만든다(출처·라이선스는 그 파일 주석과 README). 앱 실행 중 외부 서버 호출 없음.
 */

const NAMES = [
  '창세기', '출애굽기', '레위기', '민수기', '신명기', '여호수아', '사사기', '룻기', '사무엘상', '사무엘하',
  '열왕기상', '열왕기하', '역대상', '역대하', '에스라', '느헤미야', '에스더', '욥기', '시편', '잠언',
  '전도서', '아가', '이사야', '예레미야', '예레미야애가', '에스겔', '다니엘', '호세아', '요엘', '아모스',
  '오바댜', '요나', '미가', '나훔', '하박국', '스바냐', '학개', '스가랴', '말라기',
  '마태복음', '마가복음', '누가복음', '요한복음', '사도행전', '로마서', '고린도전서', '고린도후서', '갈라디아서', '에베소서',
  '빌립보서', '골로새서', '데살로니가전서', '데살로니가후서', '디모데전서', '디모데후서', '디도서', '빌레몬서', '히브리서', '야고보서',
  '베드로전서', '베드로후서', '요한일서', '요한이서', '요한삼서', '유다서', '요한계시록',
]

/** 개역한글 66권 (no 1 = 창세기 … 66 = 요한계시록) */
export const BOOKS: { no: number; name: string }[] = NAMES.map((name, i) => ({ no: i + 1, name }))

export function bookNo(name: string): number | null {
  const i = NAMES.indexOf(name.trim())
  return i < 0 ? null : i + 1
}

export interface Passage {
  book: string
  chapter: number
  verse_from: number
  verse_to: number
}

interface BookJson {
  book: string
  /** chapters[c-1][v-1] = 절 본문 (한국어판에서 앞 절에 합쳐진 절은 "") */
  chapters: string[][]
}

const cache = new Map<number, Promise<BookJson>>()

/** 테스트용 */
export function clearBibleCache() {
  cache.clear()
}

function loadBook(no: number): Promise<BookJson> {
  let p = cache.get(no)
  if (!p) {
    const url = `${import.meta.env.BASE_URL}bible/krv/${String(no).padStart(2, '0')}.json`
    p = fetch(url).then(async (r) => {
      if (!r.ok) throw new Error('bible_load_failed')
      return (await r.json()) as BookJson
    })
    // 실패는 캐시하지 않는다 (다음에 다시 시도)
    p.catch(() => cache.delete(no))
    cache.set(no, p)
  }
  return p
}

/** 본문 한 구간. 없는 책/장/절이면 Error('passage_not_found'). 빈 절(한국어판에 없는 절)은 건너뛴다 */
export async function loadPassage(p: Passage): Promise<{ n: number; text: string }[]> {
  const no = bookNo(p.book)
  if (!no) throw new Error('passage_not_found')
  const { chapter: c, verse_from: from, verse_to: to } = p
  if (!Number.isInteger(c) || !Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to < from) {
    throw new Error('passage_not_found')
  }
  const verses = (await loadBook(no)).chapters[c - 1]
  if (!verses || to > verses.length) throw new Error('passage_not_found')
  const out: { n: number; text: string }[] = []
  for (let n = from; n <= to; n++) if (verses[n - 1]) out.push({ n, text: verses[n - 1] })
  if (!out.length) throw new Error('passage_not_found')
  return out
}
