#!/usr/bin/env node
/**
 * 개역한글(1961, Korean Revised Version) 원본 JSON → public/bible/krv/{01..66}.json (책별)
 *
 * 원본 출처 (저장소에 넣지 않는다 — 내려받아 이 스크립트에 경로로 넘긴다):
 *   https://raw.githubusercontent.com/scrollmapper/bible_databases/59b18c5af5845728c275d5b7178ad0d024172b1f/formats/json/KorRV.json
 *   (scrollmapper/bible_databases, 커밋 59b18c5, 2026-10-24 · CrossWire SWORD 모듈 KorRV "개역성경")
 *   sha256 ffdafc000a0555f87c889c03638b631ff27d033fe9aed0ef89b38d04b576c4bf
 * 라이선스: 본문 = Public Domain (sources/ko/KorRV/README.md "License: Public Domain";
 *   개역한글판은 1961년 발행, 저작권 보호기간 만료). 저장소 코드 = MIT.
 *   개역개정(1998, 대한성서공회 저작권)과 다르다 — 아래 요한복음 3:16 검사로 확인한다.
 *
 * 사용: node scripts/build-bible.mjs <KorRV.json 경로>
 *
 * 원본 메모: 원본은 KJV 절 체계를 따르며, 한국어판에서 앞 절에 합쳐 번역된 절·없는 절(마 18:11 등)은
 * 빈 문자열("")이다. 그대로 둔다(절 번호가 밀리지 않게). 화면(src/qt/bible.ts)이 빈 절을 건너뛴다.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/** 개역한글 66권 이름 — src/qt/bible.ts BOOKS 와 같은 순서·이름 (bible.test.ts 가 확인) */
export const BOOK_NAMES = [
  '창세기', '출애굽기', '레위기', '민수기', '신명기', '여호수아', '사사기', '룻기', '사무엘상', '사무엘하',
  '열왕기상', '열왕기하', '역대상', '역대하', '에스라', '느헤미야', '에스더', '욥기', '시편', '잠언',
  '전도서', '아가', '이사야', '예레미야', '예레미야애가', '에스겔', '다니엘', '호세아', '요엘', '아모스',
  '오바댜', '요나', '미가', '나훔', '하박국', '스바냐', '학개', '스가랴', '말라기',
  '마태복음', '마가복음', '누가복음', '요한복음', '사도행전', '로마서', '고린도전서', '고린도후서', '갈라디아서', '에베소서',
  '빌립보서', '골로새서', '데살로니가전서', '데살로니가후서', '디모데전서', '디모데후서', '디도서', '빌레몬서', '히브리서', '야고보서',
  '베드로전서', '베드로후서', '요한일서', '요한이서', '요한삼서', '유다서', '요한계시록',
]

function fail(msg) {
  console.error(`build-bible: ${msg}`)
  process.exit(1)
}

const src = process.argv[2]
if (!src) fail('사용: node scripts/build-bible.mjs <KorRV.json 경로>')

const data = JSON.parse(readFileSync(src, 'utf8'))
if (!Array.isArray(data.books) || data.books.length !== 66) fail(`책이 66권이 아니에요: ${data.books?.length}`)

const books = data.books.map((b, i) => ({
  book: BOOK_NAMES[i],
  chapters: b.chapters.map((ch, c) => {
    if (ch.chapter !== c + 1) fail(`${BOOK_NAMES[i]} 장 순서가 이상해요: ${ch.chapter}`)
    return ch.verses.map((v, n) => {
      if (v.verse !== n + 1) fail(`${BOOK_NAMES[i]} ${c + 1}장 절 순서가 이상해요: ${v.verse}`)
      if (/[<>{}]/.test(v.text)) fail(`${BOOK_NAMES[i]} ${c + 1}:${n + 1} 에 표시 문자가 남아 있어요`)
      return v.text.replace(/\s+/g, ' ').trim()
    })
  }),
}))

// 검증: 개역한글인지(개역개정 아님) + 장·절 수
const at = (b, c, v) => books[b - 1].chapters[c - 1][v - 1]
const checks = [
  ['창세기 1:1', at(1, 1, 1), '태초에 하나님이 천지를 창조하시니라'],
  ['요한복음 3:16', at(43, 3, 16), '하나님이 세상을 이처럼 사랑하사 독생자를 주셨으니 이는 저를 믿는 자마다 멸망치 않고 영생을 얻게 하려 하심이니라'],
  ['시편 119 절 수', books[18].chapters[118].length, 176],
  ['요한복음 3 절 수', books[42].chapters[2].length, 36],
  ['시편 장 수', books[18].chapters.length, 150],
  ['전체 장 수', books.reduce((s, b) => s + b.chapters.length, 0), 1189],
]
for (const [name, got, want] of checks) {
  if (got !== want) fail(`${name} 검증 실패: ${JSON.stringify(got)} ≠ ${JSON.stringify(want)}`)
  console.log(`ok ${name}: ${got}`)
}

const out = join(dirname(fileURLToPath(import.meta.url)), '../public/bible/krv')
mkdirSync(out, { recursive: true })
books.forEach((b, i) => writeFileSync(join(out, `${String(i + 1).padStart(2, '0')}.json`), JSON.stringify(b)))
const verses = books.reduce((s, b) => s + b.chapters.reduce((t, c) => t + c.length, 0), 0)
console.log(`wrote 66 books, ${verses} verses → ${out}`)
