/**
 * 원형커피숍 QT 테이블 패널 (시안 cafe-layout.html "2. QT 테이블에서 묵상").
 * 오늘의 본문(개역한글) + 묵상 한 줄 + "QT 마치기" → complete_qt (+2, 하루 1회).
 * 일어나면(또는 방을 옮기면) 닫힌다. 닫기/Esc 는 패널만 닫고 계속 앉아 있다(하단 바 '📖 QT'로 다시 연다).
 */
import { useCallback, useEffect, useState } from 'react'
import { create } from 'zustand'
import { usePlayer } from '../state/player'
import { isPreview } from '../state/previewData'
import { ERRORS, useProfile } from '../state/profile'
import { toast } from '../ui/Toast'
import { useModalClose } from '../ui/useModalClose'
import type { Passage } from './bible'
import { useQt } from './useQt'

/** 묵상 한 줄 최대 글자 수 — 서버(Postgres char_length)와 같게 코드 포인트로 센다 */
export const NOTE_MAX = 200
const chars = (s: string) => Array.from(s).length

export const useQtPanel = create<{ open: boolean; show(): void; hide(): void }>((set) => ({
  open: false,
  show: () => set({ open: true }),
  hide: () => set({ open: false }),
}))

export function passageRef(p: Passage): string {
  const range = p.verse_from === p.verse_to ? `${p.verse_from}` : `${p.verse_from}-${p.verse_to}`
  return `${p.book} ${p.chapter}:${range}`
}

/** "하루 1번 · QT왕까지 27번 남음" (QT왕 30/150/300) */
function progressLine(count: number): string {
  const steps: [number, string][] = [[30, 'QT왕'], [150, 'QT왕 은'], [300, 'QT왕 금']]
  const next = steps.find(([n]) => count < n)
  return next ? `하루 1번 · ${next[1]}까지 ${next[0] - count}번 남음` : '하루 1번 · QT왕 금 칭호를 받았어요'
}

export default function QtPanel({ preview = isPreview(import.meta.env) }: { preview?: boolean }) {
  const open = useQtPanel((s) => s.open)
  const qt = usePlayer((s) => s.qt)

  // 일어나면 닫힘 / 커피숍을 떠나면(언마운트) 닫힌 상태로
  useEffect(() => {
    if (!qt) useQtPanel.getState().hide()
  }, [qt])
  useEffect(() => () => useQtPanel.getState().hide(), [])

  if (!open || !qt) return null
  return <QtSheet preview={preview} />
}

function QtSheet({ preview }: { preview: boolean }) {
  const hide = useQtPanel((s) => s.hide)
  const qtCount = useProfile((s) => s.profile?.qt_count ?? 0)
  const view = useQt(preview)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [finished, setFinished] = useState(false)
  useModalClose(hide)

  const ready = view.status === 'ready'
  const done = finished || (ready && view.doneToday)
  const empty = !note.trim()

  const submit = useCallback(async () => {
    const p_note = note.trim()
    if (!p_note || busy) return
    if (preview) {
      toast('미리보기에서는 달란트가 저장되지 않아요')
      return
    }
    setBusy(true)
    try {
      await useProfile.getState().applyRpc('complete_qt', { p_note })
      toast('QT를 마쳤어요 +2')
      setFinished(true)
    } catch (e) {
      const msg = (e as Error).message
      toast(msg)
      if (msg === ERRORS.already_done) setFinished(true)
    } finally {
      setBusy(false)
    }
  }, [note, busy, preview])

  const title = view.status === 'ready' ? `📖 오늘의 QT · ${passageRef(view.passage)}` : '📖 오늘의 QT'
  return (
    <div className="modal sheet" onPointerDown={(e) => e.target === e.currentTarget && hide()}>
      <div className="card qt">
        <h2>{title}</h2>
        {view.status === 'loading' && <div className="sub">말씀을 불러오는 중…</div>}
        {view.status === 'error' && (
          <div className="sub">
            본문을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.
            {view.retry && (
              <div className="row">
                <button className="btn s" onClick={view.retry}>다시 시도</button>
              </div>
            )}
          </div>
        )}
        {view.status === 'ready' && (
          <>
            {view.todayMissing && <div className="sub">오늘 등록된 QT 본문이 없어요 · 가장 최근 본문이에요</div>}
            <div className="verse qt-verses">
              {view.verses.map((v) => (
                <span key={v.n}>
                  <sup className="vn">{v.n}</sup>
                  {v.text}{' '}
                </span>
              ))}
            </div>
          </>
        )}
        <label className="qt-label" htmlFor="qt-note">오늘 마음에 남은 한 줄</label>
        <textarea
          id="qt-note"
          className="qt-note"
          rows={2}
          value={note}
          disabled={done}
          placeholder="말씀을 읽고 마음에 남은 한 줄을 적어 보세요"
          onChange={(e) => setNote(Array.from(e.target.value).slice(0, NOTE_MAX).join(''))}
        />
        <div className="qt-count">{chars(note)}/{NOTE_MAX}</div>
        <button className="btn p qt-done" disabled={!ready || empty || busy || done} onClick={submit}>
          {done ? '오늘 QT를 마쳤어요 ✓' : 'QT 마치기 (+2 달란트)'}
        </button>
        <div className="qt-progress">{progressLine(qtCount)}</div>
        <div className="row">
          <button className="btn s" onClick={hide}>닫기</button>
        </div>
      </div>
    </div>
  )
}
