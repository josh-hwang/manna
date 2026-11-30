/**
 * 오늘의 QT 본문: qt_passages 에서 day <= 오늘(Asia/Seoul) 중 가장 최근 1개 → 개역한글 본문.
 * 오늘 날짜 등록이 아니거나 오늘 등록이 잘못됐으면(없는 책·절) 가장 최근의 정상 본문 + todayMissing. 미리보기(Supabase 없음)는 고정 본문 요한복음 3:1-15.
 */
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { isPreview } from '../state/previewData'
import { useProfile } from '../state/profile'
import { loadPassage, type Passage } from './bible'

export const PREVIEW_PASSAGE: Passage = { book: '요한복음', chapter: 3, verse_from: 1, verse_to: 15 }

export type QtView =
  | { status: 'loading' }
  /** 불러오기(네트워크) 실패 — retry 로 다시 시도 */
  | { status: 'error'; retry?: () => void }
  | {
      status: 'ready'
      passage: Passage
      verses: { n: number; text: string }[]
      todayMissing: boolean
      /** 오늘 이미 QT를 마침 (qt_logs 에 오늘 기록이 있음) */
      doneToday: boolean
    }

/** Asia/Seoul 기준 오늘 'YYYY-MM-DD' */
export function seoulToday(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}

type Row = Passage & { day: string }

/** 가장 최근 등록 줄 → 본문 + 오늘 등록인지. 등록이 하나도 없으면 기본 본문 */
export function resolvePassage(row: Row | null, today: string): { passage: Passage; todayMissing: boolean } {
  if (!row) return { passage: PREVIEW_PASSAGE, todayMissing: true }
  const { book, chapter, verse_from, verse_to } = row
  return { passage: { book, chapter, verse_from, verse_to }, todayMissing: row.day !== today }
}

/** 잘못된 등록을 건너뛰며 살펴볼 최근 등록 줄 수 */
const LOOKBACK = 10

type Verses = { n: number; text: string }[]

/**
 * 최근 등록 줄(최신순)에서 본문이 실제로 있는 첫 줄을 고른다. 관리자가 책 이름·절 범위를 잘못 적은 줄
 * (passage_not_found)은 건너뛴다 — 그래도 QT 보상은 받을 수 있게. 정상 줄이 없으면 기본 본문.
 * 오늘 날짜의 정상 줄이 아니면 todayMissing. passage_not_found 가 아닌 오류(불러오기 실패)는 그대로 던진다.
 */
export async function pickPassage(
  rows: Row[],
  today: string,
  load: (p: Passage) => Promise<Verses> = loadPassage,
): Promise<{ passage: Passage; verses: Verses; todayMissing: boolean }> {
  for (const row of rows) {
    const r = resolvePassage(row, today)
    try {
      return { ...r, verses: await load(r.passage) }
    } catch (e) {
      if ((e as Error).message !== 'passage_not_found') throw e
    }
  }
  return { passage: PREVIEW_PASSAGE, verses: await load(PREVIEW_PASSAGE), todayMissing: true }
}

async function fetchToday(): Promise<{ rows: Row[]; done: boolean; today: string }> {
  const today = seoulToday()
  const uid = useProfile.getState().profile?.id ?? ''
  const [p, l] = await Promise.all([
    supabase
      .from('qt_passages')
      .select('day, book, chapter, verse_from, verse_to')
      .lte('day', today)
      .order('day', { ascending: false })
      .limit(LOOKBACK),
    supabase.from('qt_logs').select('day').eq('user_id', uid).eq('day', today).maybeSingle(),
  ])
  if (p.error) throw p.error
  return { rows: (p.data as Row[] | null) ?? [], done: !l.error && !!l.data, today }
}

export function useQt(preview = isPreview(import.meta.env)): QtView {
  const [view, setView] = useState<QtView>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let alive = true
    setView({ status: 'loading' })
    const run = async () => {
      try {
        if (preview) {
          const verses = await loadPassage(PREVIEW_PASSAGE)
          if (alive) setView({ status: 'ready', passage: PREVIEW_PASSAGE, verses, todayMissing: false, doneToday: false })
          return
        }
        const got = await fetchToday()
        const r = await pickPassage(got.rows, got.today)
        if (alive) setView({ status: 'ready', ...r, doneToday: got.done })
      } catch {
        if (alive) setView({ status: 'error', retry: () => setAttempt((a) => a + 1) })
      }
    }
    void run()
    return () => {
      alive = false
    }
  }, [preview, attempt])

  return view
}
