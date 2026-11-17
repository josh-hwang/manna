/**
 * 1:1 양육 테이블 (스펙 "1:1 양육").
 * 양육자가 테이블을 열면(open_mentoring) 4자리 코드가 나오고, 동반자가 그 코드로 들어온다(join_mentoring).
 * 두 사람은 비공개 Realtime broadcast 채널 'mentoring:{세션 id}' 로만 대화한다.
 *
 * 대화 내용은 어디에도 남기지 않는다: zustand persist 없음, localStorage·sessionStorage 없음,
 * console 출력 없음, DB 쓰기 없음. messages 는 메모리에만 있고 일어나거나 방을 옮기면 [] 가 된다.
 * 남는 것은 노트(save_mentoring_note)뿐이다.
 */
import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import { NICK_MAX } from '../net/presence'
import { usePlayer } from '../state/player'
import { ERRORS, toMessage, useProfile } from '../state/profile'
import { toast } from '../ui/Toast'
import { MENTOR_TABLES } from '../world/rooms/cafe/layout'

/** 메시지 한 개 최대 글자 수 (받은 쪽도 자른다) */
export const MSG_MAX = 500
/** 노트 칸마다 최대 글자 수 (서버 char_length 와 같게 코드 포인트로) */
export const NOTE_MAX = 500
/** 양육자 heartbeat 주기 (서버는 2분 끊기면 만료) */
export const HEARTBEAT_MS = 30_000
/** 채널에서 '나 여기 있어요' 를 알리는 주기 */
export const PING_MS = 5_000
/** 상대 신호가 이만큼 없으면 '상대가 자리를 떠났어요' */
export const AWAY_MS = 15_000
/** 화면에 들고 있는 메시지 수 상한 (메모리만) */
const KEEP = 200
const RETRY = [1000, 2000, 4000, 10000]

export type TableNo = 1 | 2
export interface MentoringSession {
  id: string
  table: TableNo
  role: 'mentor' | 'mentee'
  /** 양육자에게만: 동반자에게 알려 줄 4자리 코드 */
  code?: string
}
export interface ChatMessage {
  from: 'me' | 'them'
  nick: string
  text: string
  at: number
}
export interface MentoringNote {
  lesson: string
  next_meeting: string
  prayer: string
}

interface MentoringState {
  session: MentoringSession | null
  messages: ChatMessage[]
  note: MentoringNote | null
  /** 상대를 한 번 본 뒤 AWAY_MS 동안 신호가 없거나, 상대가 일어났을 때 */
  peerAway: boolean
  /** 패널이 화면에 떠 있는지 (닫아도 테이블에는 계속 앉아 있다) */
  panelOpen: boolean
  open(table: TableNo): Promise<boolean>
  join(code: string): Promise<boolean>
  leave(): void
  send(text: string): void
  saveNote(n: MentoringNote): Promise<void>
  showPanel(): void
  hidePanel(): void
}

const chars = (s: string) => Array.from(s)
const clip = (s: string, n: number) => chars(s).slice(0, n).join('')
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** PostgrestBuilder 는 then 될 때만 요청을 보낸다. 결과는 기다리지 않는다 */
function fire(req: PromiseLike<unknown>): void {
  Promise.resolve(req).then(undefined, () => {})
}

const myId = () => useProfile.getState().profile?.id ?? ''
const myNick = () => useProfile.getState().profile?.nickname ?? ''

/** 받은 메시지를 믿지 않고 정리한다. 버릴 것이면 null */
export function sanitizeMessage(raw: unknown): { nick: string; text: string } | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  if (typeof r.text !== 'string') return null
  const text = clip(r.text.trim(), MSG_MAX)
  if (!text) return null
  const nick = typeof r.nick === 'string' && r.nick.trim() ? clip(r.nick.trim(), NICK_MAX) : '상대'
  return { nick, text }
}

function toNote(row: unknown): MentoringNote | null {
  if (!row || typeof row !== 'object') return null
  const r = row as Record<string, unknown>
  const s = (v: unknown) => (typeof v === 'string' ? v : '')
  return { lesson: s(r.lesson), next_meeting: s(r.next_meeting), prayer: s(r.prayer) }
}

// ---------- 지금 세션의 채널·타이머 (스토어 밖, 직렬화되지 않는다) ----------
interface Live {
  sessionId: string
  channel: ReturnType<typeof supabase.channel> | null
  ready: boolean
  stopped: boolean
  attempt: number
  timers: ReturnType<typeof setInterval>[]
  retry?: ReturnType<typeof setTimeout>
  /** 상대를 마지막으로 본 시각 (null = 아직 못 봄) */
  lastSeen: number | null
  peerId: string | null
}
let live: Live | null = null

function stopLive(sayBye: boolean) {
  const l = live
  live = null
  if (!l) return
  l.stopped = true
  l.timers.forEach(clearInterval)
  clearTimeout(l.retry)
  if (l.channel) {
    if (sayBye && l.ready) void Promise.resolve(l.channel.send({ type: 'broadcast', event: 'bye', payload: {} })).catch(() => {})
    void supabase.removeChannel(l.channel)
  }
  l.channel = null
}

function sit(table: TableNo, seat: 0 | 1) {
  const t = MENTOR_TABLES.find((m) => m.id === table)!
  const at = t.seats[seat]
  // facing 0 = +z → 의자에서 테이블 쪽을 본다
  usePlayer.setState({ pos: [at[0], at[1]], facing: Math.atan2(t.x - at[0], t.z - at[1]) })
  usePlayer.getState().sit()
}

async function loadNote(role: MentoringSession['role'], peer: string) {
  const [mentor, mentee] = role === 'mentor' ? [myId(), peer] : [peer, myId()]
  const sid = live?.sessionId
  try {
    const { data, error } = await supabase
      .from('mentoring_notes')
      .select('*')
      .eq('mentor_id', mentor)
      .eq('mentee_id', mentee)
      .maybeSingle()
    if (error || live?.sessionId !== sid) return
    const note = toNote(data)
    // 이미 화면에서 저장한 노트가 있으면 덮지 않는다
    if (note && !useMentoring.getState().note) useMentoring.setState({ note })
  } catch {
    // 노트를 못 불러와도 대화는 계속한다
  }
}

function startLive(s: MentoringSession) {
  stopLive(false)
  const l: Live = {
    sessionId: s.id, channel: null, ready: false, stopped: false, attempt: 0, timers: [],
    // 동반자는 양육자가 이미 있다고 보고 시작한다 (15초 안에 신호가 없으면 떠난 것)
    lastSeen: s.role === 'mentee' ? Date.now() : null,
    peerId: null,
  }
  live = l

  const seen = (id?: unknown) => {
    l.lastSeen = Date.now()
    if (useMentoring.getState().peerAway) useMentoring.setState({ peerAway: false })
    if (typeof id === 'string' && UUID.test(id) && id !== myId() && id !== l.peerId) {
      l.peerId = id
      void loadNote(s.role, id)
    }
  }

  const connect = () => {
    const ch = supabase.channel(`mentoring:${s.id}`, { config: { private: true, broadcast: { self: false } } })
    l.channel = ch
    ch.on('broadcast', { event: 'msg' }, ({ payload }: { payload: unknown }) => {
      if (l.stopped) return
      const m = sanitizeMessage(payload)
      if (!m) return
      seen()
      useMentoring.setState((st) => ({ messages: [...st.messages, { from: 'them' as const, ...m, at: Date.now() }].slice(-KEEP) }))
    })
    ch.on('broadcast', { event: 'here' }, ({ payload }: { payload: unknown }) => {
      if (l.stopped) return
      seen((payload as { id?: unknown } | null)?.id)
    })
    ch.on('broadcast', { event: 'bye' }, () => {
      if (l.stopped) return
      // 상대가 일어났다: 대화는 사라지고 자리를 비운 것으로 본다
      l.lastSeen = null
      l.peerId = null
      useMentoring.setState({ messages: [], peerAway: true })
    })
    ch.subscribe((status: string) => {
      if (l.stopped || l.channel !== ch) return
      if (status === 'SUBSCRIBED') {
        l.ready = true
        l.attempt = 0
        void Promise.resolve(ch.send({ type: 'broadcast', event: 'here', payload: { id: myId() } })).catch(() => {})
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        l.ready = false
        l.channel = null
        void supabase.removeChannel(ch)
        const delay = RETRY[Math.min(l.attempt, RETRY.length - 1)]
        l.attempt++
        clearTimeout(l.retry)
        l.retry = setTimeout(() => !l.stopped && connect(), delay)
      }
    })
  }
  connect()

  l.timers.push(
    setInterval(() => {
      if (l.ready && l.channel) void Promise.resolve(l.channel.send({ type: 'broadcast', event: 'here', payload: { id: myId() } })).catch(() => {})
    }, PING_MS),
    setInterval(() => {
      const away = l.lastSeen != null && Date.now() - l.lastSeen > AWAY_MS
      if (away && !useMentoring.getState().peerAway) useMentoring.setState({ peerAway: true })
    }, 1000),
  )
  if (s.role === 'mentor') l.timers.push(setInterval(() => fire(supabase.rpc('mentoring_heartbeat')), HEARTBEAT_MS))
}

const EMPTY = { session: null, messages: [], note: null, peerAway: false, panelOpen: false }

/** persist 미들웨어를 쓰지 않는다 — 새로고침하면 대화는 없다 */
export const useMentoring = create<MentoringState>((set, get) => ({
  ...EMPTY,

  async open(table) {
    try {
      const { data, error } = await supabase.rpc('open_mentoring', { p_table: table })
      if (error) throw error
      const row = (Array.isArray(data) ? data[0] : data) as { session_id?: string; code?: string } | undefined
      if (!row?.session_id || !row.code) throw new Error('')
      const session: MentoringSession = { id: row.session_id, table, role: 'mentor', code: row.code }
      if (get().session?.id !== session.id) set({ ...EMPTY })
      sit(table, 0)
      set({ session, panelOpen: true })
      startLive(session)
      return true
    } catch (e) {
      toast(toMessage(e as { message?: string }))
      return false
    }
  },

  async join(code) {
    try {
      const p_code = code.trim()
      const { data, error } = await supabase.rpc('join_mentoring', { p_code })
      if (error) throw error
      const row = (Array.isArray(data) ? data[0] : data) as { session_id?: string; table_no?: number } | undefined
      // 틀린 코드는 예외가 아니라 빈 결과 (서버가 실패 횟수를 남기려고)
      if (!row?.session_id) {
        toast(ERRORS.invalid_code)
        return false
      }
      const table = row.table_no === 2 ? 2 : 1
      stopLive(true)
      set({ ...EMPTY })
      if (usePlayer.getState().room !== 'cafe') usePlayer.getState().changeRoom('cafe')
      sit(table, 1)
      const session: MentoringSession = { id: row.session_id, table, role: 'mentee' }
      set({ session, panelOpen: true })
      startLive(session)
      return true
    } catch (e) {
      toast(toMessage(e as { message?: string }))
      return false
    }
  },

  leave() {
    const had = get().session
    stopLive(true)
    set({ ...EMPTY })
    if (had) fire(supabase.rpc('leave_mentoring'))
  },

  send(text) {
    const t = clip(text.trim(), MSG_MAX)
    const ch = live?.channel
    if (!t || !get().session || !ch) return
    const nick = myNick()
    void Promise.resolve(ch.send({ type: 'broadcast', event: 'msg', payload: { nick, text: t } })).catch(() => {})
    set((st) => ({ messages: [...st.messages, { from: 'me' as const, nick, text: t, at: Date.now() }].slice(-KEEP) }))
  },

  async saveNote(n) {
    const p_lesson = clip(n.lesson, NOTE_MAX)
    const p_next = clip(n.next_meeting, NOTE_MAX)
    const p_prayer = clip(n.prayer, NOTE_MAX)
    try {
      const { data, error } = await supabase.rpc('save_mentoring_note', { p_lesson, p_next, p_prayer })
      if (error) throw error
      set({ note: toNote(data) ?? { lesson: p_lesson, next_meeting: p_next, prayer: p_prayer } })
      toast('노트를 저장했어요')
    } catch (e) {
      toast(toMessage(e as { message?: string }))
    }
  },

  showPanel: () => set({ panelOpen: true }),
  hidePanel: () => set({ panelOpen: false }),
}))

/** 양육자 등록 (1회용 코드). 틀린 코드는 false 로 돌아온다 */
export async function redeemMentorCode(code: string): Promise<boolean> {
  try {
    const p_code = code.trim()
    const { data, error } = await supabase.rpc('redeem_mentor_code', { p_code })
    if (error) throw error
    if (data !== true) {
      toast(ERRORS.invalid_code)
      return false
    }
    useProfile.setState({ isMentor: true })
    toast('양육자로 등록되었어요')
    return true
  } catch (e) {
    toast(toMessage(e as { message?: string }))
    return false
  }
}

// 일어나거나 방을 옮기면 테이블을 떠난다 (대화는 사라진다)
usePlayer.subscribe((s, prev) => {
  if (!useMentoring.getState().session) return
  if (s.room !== prev.room || (prev.pose !== 'stand' && s.pose === 'stand')) useMentoring.getState().leave()
})

// 탭을 닫거나 새로고침할 때도 자리를 비운다 (최선 노력 — 응답은 기다리지 않는다)
if (typeof window !== 'undefined') {
  const bye = () => {
    if (useMentoring.getState().session) fire(supabase.rpc('leave_mentoring'))
  }
  window.addEventListener('pagehide', bye)
  window.addEventListener('beforeunload', bye)
}
