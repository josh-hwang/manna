/**
 * 오늘의 QT 본문: qt_passages 에서 day <= 오늘(Asia/Seoul) 중 가장 최근 1개 → 개역한글 본문.
 * 오늘 날짜 등록이 아니면 todayMissing. 미리보기(Supabase 없음)는 고정 본문 요한복음 3:1-15.
 */
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { isPreview } from '../state/previewData'
import { useProfile } from '../state/profile'
import { loadPassage, type Passage } from './bible'

export const PREVIEW_PASSAGE: Passage = { book: '요한복음', chapter: 3, verse_from: 1, verse_to: 15 }

export type QtView =
  | { status: 'loading' }
  | { status: 'error'; passage?: Passage }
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

async function fetchToday(): Promise<{ row: Row | null; done: boolean; today: string }> {
  const today = seoulToday()
  const uid = useProfile.getState().profile?.id ?? ''
  const [p, l] = await Promise.all([
    supabase
      .from('qt_passages')
      .select('day, book, chapter, verse_from, verse_to')
      .lte('day', today)
      .order('day', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase.from('qt_logs').select('day').eq('user_id', uid).eq('day', today).maybeSingle(),
  ])
  if (p.error) throw p.error
  return { row: (p.data as Row | null) ?? null, done: !l.error && !!l.data, today }
}

export function useQt(preview = isPreview(import.meta.env)): QtView {
  const [view, setView] = useState<QtView>({ status: 'loading' })

  useEffect(() => {
    let alive = true
    const run = async () => {
      let passage: Passage | undefined
      try {
        const got = preview ? { row: null, done: false, today: '' } : await fetchToday()
        const r = preview ? { passage: PREVIEW_PASSAGE, todayMissing: false } : resolvePassage(got.row, got.today)
        passage = r.passage
        const verses = await loadPassage(r.passage)
        if (alive) setView({ status: 'ready', passage: r.passage, verses, todayMissing: r.todayMissing, doneToday: got.done })
      } catch {
        if (alive) setView({ status: 'error', passage })
      }
    }
    void run()
    return () => {
      alive = false
    }
  }, [preview])

  return view
}
