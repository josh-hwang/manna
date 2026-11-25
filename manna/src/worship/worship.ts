/**
 * 예배 화면 상태. 실시간 예배 = services 테이블에서 지금(now) starts_at~ends_at 사이인 행 (R8).
 * 없으면 설교(sermons) 중 사용자가 고른 것, 기본은 가장 최근 설교.
 */
import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import { isVideoId } from './viewers'

export interface Service { video_id: string; title: string; starts_at: string; ends_at: string }
export interface Sermon { id: number | string; title: string; preacher: string; youtube_id: string; preached_on: string }

type Env = { VITE_SUPABASE_URL?: string; [k: string]: unknown }

interface WorshipState {
  mode: 'live' | 'sermon'
  videoId: string | null
  /** iOS 자동재생 규칙: 사용자가 한 번 눌러야 iframe을 만든다 */
  started: boolean
  live: Service | null
  /** 최신순 */
  sermons: Sermon[]
  pickerOpen: boolean
  /** 사용자가 직접 설교를 골랐는지 (다시 불러와도 유지) */
  picked: boolean
  pick(sermonId: string): void
  goLive(): void
  start(): void
  openPicker(): void
  closePicker(): void
  setData(live: Service | null, sermons: Sermon[]): void
  load(env?: Env): Promise<void>
}

export const INITIAL = {
  mode: 'sermon' as const,
  videoId: null,
  started: false,
  live: null,
  sermons: [] as Sermon[],
  pickerOpen: false,
  picked: false,
}

/** 잘못된 id는 관리자가 알아보도록 id마다 한 번만 경고 */
const warned = new Set<string>()
function validId(id: unknown, what: string): boolean {
  if (isVideoId(id)) return true
  const key = String(id)
  if (!warned.has(key)) {
    warned.add(key)
    console.warn(`[만나] 잘못된 YouTube 영상 id라 건너뜀 (${what}):`, id)
  }
  return false
}

const byNewest = (a: Sermon, b: Sermon) => (a.preached_on < b.preached_on ? 1 : a.preached_on > b.preached_on ? -1 : 0)

export const useWorship = create<WorshipState>((set, get) => ({
  ...INITIAL,

  pick(sermonId) {
    const s = get().sermons.find((x) => String(x.id) === sermonId)
    if (!s) return
    set({ mode: 'sermon', videoId: s.youtube_id, started: true, picked: true, pickerOpen: false })
  },

  goLive() {
    const live = get().live
    if (!live) return
    set({ mode: 'live', videoId: live.video_id, started: true, picked: false, pickerOpen: false })
  },

  start() {
    if (get().videoId) set({ started: true })
    else set({ pickerOpen: true })
  },

  openPicker() {
    set({ pickerOpen: true })
  },

  closePicker() {
    set({ pickerOpen: false })
  },

  setData(rawLive, list) {
    const live = rawLive && validId(rawLive.video_id, 'services.video_id') ? rawLive : null
    const sermons = list.filter((x) => validId(x.youtube_id, 'sermons.youtube_id')).sort(byNewest)
    const s = get()
    const newest = sermons[0]?.youtube_id ?? null
    if (live && !s.picked) set({ live, sermons, mode: 'live', videoId: live.video_id })
    else if (!live && s.mode === 'live') set({ live, sermons, mode: 'sermon', videoId: newest, picked: false })
    else if (!s.picked) set({ live, sermons, mode: 'sermon', videoId: newest })
    else set({ live, sermons })
  },

  async load(env = import.meta.env) {
    if (!env.VITE_SUPABASE_URL) return // 미리보기 (R9)
    const now = new Date().toISOString()
    const [svc, ser] = await Promise.all([
      supabase
        .from('services')
        .select('video_id,title,starts_at,ends_at')
        .lte('starts_at', now)
        .gt('ends_at', now)
        .order('starts_at', { ascending: false })
        .limit(1),
      supabase.from('sermons').select('id,title,preacher,youtube_id,preached_on').order('preached_on', { ascending: false }),
    ])
    // 실패하면 이전 상태 유지
    if (svc.error || ser.error) return
    get().setData(((svc.data ?? [])[0] as Service | undefined) ?? null, (ser.data ?? []) as Sermon[])
  },
}))
