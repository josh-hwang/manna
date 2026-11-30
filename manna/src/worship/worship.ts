/**
 * 예배 화면 상태.
 * 1순위: 유튜브 라이브 (채널에서 자동 감지)
 * 2순위: Supabase services 테이블
 * 3순위: 유튜브 최신 영상 (RSS, 양재캠퍼스 우선)
 * 4순위: Supabase sermons 테이블
 */
import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import { isVideoId } from './viewers'
import { fetchYouTubeData } from './youtube'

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
    // 1) 유튜브 채널에서 자동으로 가져오기
    try {
      const yt = await fetchYouTubeData()
      if (yt.liveVideoId && isVideoId(yt.liveVideoId)) {
        const liveService: Service = {
          video_id: yt.liveVideoId, title: yt.liveTitle ?? '실시간 예배',
          starts_at: new Date().toISOString(),
          ends_at: new Date(Date.now() + 4 * 3600_000).toISOString(),
        }
        const ytSermons: Sermon[] = yt.videos
          .filter((v) => v.id !== yt.liveVideoId && isVideoId(v.id))
          .map((v) => ({ id: `yt-${v.id}`, title: v.title, preacher: '온누리교회', youtube_id: v.id, preached_on: v.published.slice(0, 10) }))
        get().setData(liveService, ytSermons)
        return
      }
      if (yt.videos.length > 0) {
        const ytSermons: Sermon[] = yt.videos.filter((v) => isVideoId(v.id))
          .map((v) => ({ id: `yt-${v.id}`, title: v.title, preacher: '온누리교회', youtube_id: v.id, preached_on: v.published.slice(0, 10) }))
        if (env.VITE_SUPABASE_URL) {
          const [svc, ser] = await Promise.all([
            supabase.from('services').select('video_id,title,starts_at,ends_at').lte('starts_at', new Date().toISOString()).gt('ends_at', new Date().toISOString()).order('starts_at', { ascending: false }).limit(1),
            supabase.from('sermons').select('id,title,preacher,youtube_id,preached_on').order('preached_on', { ascending: false }),
          ])
          const dbLive = (!svc.error && svc.data?.[0]) as Service | undefined
          const dbSermons = (!ser.error ? (ser.data ?? []) : []) as Sermon[]
          const dbIds = new Set(dbSermons.map((s) => s.youtube_id))
          get().setData(dbLive ?? null, [...dbSermons, ...ytSermons.filter((s) => !dbIds.has(s.youtube_id))])
        } else {
          get().setData(null, ytSermons)
        }
        return
      }
    } catch { /* 유튜브 실패 → Supabase 폴백 */ }

    // 2) Supabase 폴백
    if (!env.VITE_SUPABASE_URL) return
    const now = new Date().toISOString()
    const [svc, ser] = await Promise.all([
      supabase.from('services').select('video_id,title,starts_at,ends_at').lte('starts_at', now).gt('ends_at', now).order('starts_at', { ascending: false }).limit(1),
      supabase.from('sermons').select('id,title,preacher,youtube_id,preached_on').order('preached_on', { ascending: false }),
    ])
    if (svc.error || ser.error) return
    get().setData(((svc.data ?? [])[0] as Service | undefined) ?? null, (ser.data ?? []) as Sermon[])
  },
}))
