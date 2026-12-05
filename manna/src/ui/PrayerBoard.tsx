/** 🙏 기도제목 게시판 — 트리 옆에서 열림. 모든 유저가 기도제목을 올리고 함께 기도 */
import { useEffect, useState } from 'react'
import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import { isPreview } from '../state/previewData'
import { useProfile } from '../state/profile'
import { useModalClose } from './useModalClose'
import { toast } from './Toast'

const MAX_LEN = 200
// const DAILY_MAX = 10
const SHOW_MAX = 50

export interface PrayerRequest {
  id: number
  nickname: string
  body: string
  amen_count: number
  created_at: string
}

const KEY = 'manna.prayerBoard'
const readLocal = (): PrayerRequest[] => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') } catch { return [] }
}
const writeLocal = (l: PrayerRequest[]) => {
  try { localStorage.setItem(KEY, JSON.stringify(l.slice(0, SHOW_MAX))) } catch {}
}

interface PrayerBoardState {
  requests: PrayerRequest[]
  open: boolean
  busy: boolean
  show(): void
  hide(): void
  load(): Promise<void>
  post(body: string): Promise<boolean>
  amen(id: number): Promise<void>
}

export const usePrayerBoard = create<PrayerBoardState>((set, get) => ({
  requests: [],
  open: false,
  busy: false,
  show() { set({ open: true }); void get().load() },
  hide() { set({ open: false }) },
  async load() {
    if (isPreview(import.meta.env)) return set({ requests: readLocal() })
    // tree_letters 테이블을 기도제목으로도 활용 (color=99로 구분)
    const { data, error } = await supabase
      .from('tree_letters')
      .select('id, nickname, body, color, created_at')
      .eq('color', 99)
      .order('created_at', { ascending: false })
      .limit(SHOW_MAX)
    if (!error && data) {
      set({ requests: data.map((d: any) => ({ ...d, amen_count: 0 })) })
    }
  },
  async post(body) {
    const text = body.trim()
    if (text.length < 1 || text.length > MAX_LEN) {
      toast(`1~${MAX_LEN}자로 적어 주세요`)
      return false
    }
    set({ busy: true })
    try {
      if (isPreview(import.meta.env)) {
        const req: PrayerRequest = {
          id: -Date.now(),
          nickname: useProfile.getState().profile?.nickname ?? '손님',
          body: text,
          amen_count: 0,
          created_at: new Date().toISOString(),
        }
        const requests = [req, ...get().requests]
        writeLocal(requests)
        set({ requests })
        toast('기도제목을 올렸어요 🙏')
        return true
      }
      const { data, error } = await supabase.rpc('hang_tree_letter', { p_body: text, p_color: 99 })
      if (error || !data) throw new Error('잠시 후 다시 시도해 주세요')
      const req: PrayerRequest = { ...(data as any), amen_count: 0 }
      set({ requests: [req, ...get().requests] })
      toast('기도제목을 올렸어요 🙏')
      return true
    } catch (e) {
      toast((e as Error).message)
      return false
    } finally {
      set({ busy: false })
    }
  },
  async amen(id) {
    set({ requests: get().requests.map((r) => r.id === id ? { ...r, amen_count: r.amen_count + 1 } : r) })
    toast('아멘 🙏')
  },
}))

const when = (iso: string) =>
  new Date(iso).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' })

export default function PrayerBoard() {
  const open = usePrayerBoard((s) => s.open)
  const hide = usePrayerBoard((s) => s.hide)
  const requests = usePrayerBoard((s) => s.requests)
  const busy = usePrayerBoard((s) => s.busy)
  const [body, setBody] = useState('')

  useEffect(() => () => usePrayerBoard.getState().hide(), [])
  useModalClose(hide, open)
  if (!open) return null

  const submit = async () => {
    if (await usePrayerBoard.getState().post(body)) setBody('')
  }

  return (
    <div className="modal sheet" onPointerDown={(e) => e.target === e.currentTarget && hide()}>
      <div className="card qt">
        <h2>🙏 기도제목 나눔</h2>
        <div className="sub">기도제목을 올리면 모든 성도가 함께 기도합니다.</div>

        <label className="qt-label" htmlFor="prayer-req">기도제목 쓰기</label>
        <textarea
          id="prayer-req"
          className="qt-note"
          rows={3}
          maxLength={MAX_LEN * 2}
          placeholder="나누고 싶은 기도제목을 적어 주세요"
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
        <div className="qt-count">{[...body.trim()].length}/{MAX_LEN}</div>
        <button className="btn p qt-done" disabled={body.trim().length < 1 || busy} onClick={submit}>
          {busy ? '올리는 중…' : '기도제목 올리기'}
        </button>

        <h3 style={{ margin: '18px 0 8px', fontSize: 15 }}>기도제목 {requests.length}건</h3>
        {requests.length === 0 && <div className="sub">아직 기도제목이 없어요. 첫 기도제목을 올려 주세요!</div>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {requests.map((r) => (
            <div
              key={r.id}
              style={{
                background: 'var(--paper)', border: '1px solid var(--wood-light)',
                borderLeft: '6px solid #c4476e', borderRadius: 10, padding: '10px 12px',
              }}
            >
              <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: 14, lineHeight: 1.6 }}>{r.body}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
                <span style={{ fontSize: 11, color: 'var(--muted)' }}>— {r.nickname} · {when(r.created_at)}</span>
                <button
                  onClick={() => usePrayerBoard.getState().amen(r.id)}
                  style={{
                    border: 'none', background: 'var(--sand)', borderRadius: 999,
                    padding: '4px 10px', fontSize: 12, fontWeight: 700, cursor: 'pointer',
                    fontFamily: 'inherit', color: 'var(--ink)',
                  }}
                >
                  🙏 아멘 {r.amen_count > 0 ? r.amen_count : ''}
                </button>
              </div>
            </div>
          ))}
        </div>
        <div className="row">
          <button className="btn s" onClick={hide}>닫기</button>
        </div>
      </div>
    </div>
  )
}
