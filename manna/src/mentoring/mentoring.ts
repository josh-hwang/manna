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
import { startMentoringVoice, stopMentoringVoice } from './voiceCall'
import { NICK_MAX } from '../net/presence'
import { usePlayer } from '../state/player'
import { ERRORS, toMessage, useProfile } from '../state/profile'
import { toast } from '../ui/Toast'
import { MENTOR_TABLES } from '../world/rooms/cafe/layout'

/** 메시지 한 개 최대 글자 수 (받은 쪽도 자른다) */
export const MSG_MAX = 500
/** 노트 칸마다 최대 글자 수 (서버 char_length 와 같게 코드 포인트로) */
export const NOTE_MAX = 500
/** heartbeat 주기 (서버는 2분 끊기면 만료). 양육자·동반자 모두 부른다 */
export const HEARTBEAT_MS = 30_000
/** 채널에서 '나 여기 있어요' 를 알리는 주기 */
export const PING_MS = 5_000
/** 상대 신호가 이만큼 없으면 '상대가 자리를 떠났어요' */
export const AWAY_MS = 15_000
/** 채널 연결이 연달아 이만큼 실패하면 테이블을 떠난다 */
export const MAX_FAILS = 3
/** 서버에서 테이블이 사라졌거나 채널이 계속 안 붙을 때 */
export const DISCONNECTED = '연결이 끊겨 양육 테이블이 닫혔어요'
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
export type NoteKey = keyof MentoringNote
const NOTE_KEYS: NoteKey[] = ['lesson', 'next_meeting', 'prayer']
const BLANK_NOTE: MentoringNote = { lesson: '', next_meeting: '', prayer: '' }

interface MentoringState {
  session: MentoringSession | null
  messages: ChatMessage[]
  /** 서버에 마지막으로 저장된(또는 불러온) 노트 */
  note: MentoringNote | null
  /** 노트 칸에 보이는 값 (메모리만) */
  noteDraft: MentoringNote
  /** 내가 고쳤지만 아직 저장하지 않은 칸 — 저장할 때 이 칸만 보내고, 상대 저장이 이 칸은 덮지 않는다 */
  noteDirty: Partial<Record<NoteKey, true>>
  /** 쓰다 만 메시지 (메모리만 — 탭을 바꾸거나 패널을 닫아도 남고, 일어나면 사라진다) */
  chatDraft: string
  /** 채널이 붙어 있어 메시지를 보낼 수 있는지 */
  connected: boolean
  /** 상대를 한 번 본 뒤 AWAY_MS 동안 신호가 없거나, 상대가 일어났을 때 */
  peerAway: boolean
  /** 패널이 화면에 떠 있는지 (닫아도 테이블에는 계속 앉아 있다) */
  panelOpen: boolean
  open(table: TableNo): Promise<boolean>
  join(code: string): Promise<boolean>
  leave(): void
  /** 보냈으면 true. 채널이 안 붙어 있으면 false (입력은 그대로 둔다) */
  send(text: string): boolean
  setChatDraft(text: string): void
  editNote(key: NoteKey, value: string): void
  saveNote(): Promise<void>
  showPanel(): void
  hidePanel(): void
}

const chars = (s: string) => Array.from(s)
const clip = (s: string, n: number) => chars(s).slice(0, n).join('')

/** PostgrestBuilder 는 then 될 때만 요청을 보낸다. 결과는 기다리지 않는다 */
function fire(req: PromiseLike<unknown>): void {
  Promise.resolve(req).then(undefined, () => {})
}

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

/** 서버 행 → 노트. 노트가 아직 없으면 서버는 null 또는 모든 칸이 null 인 행을 준다 → null */
function toNote(row: unknown): MentoringNote | null {
  if (!row || typeof row !== 'object') return null
  const r = row as Record<string, unknown>
  if (NOTE_KEYS.every((k) => r[k] == null)) return null
  const s = (v: unknown) => (typeof v === 'string' ? v : '')
  return { lesson: s(r.lesson), next_meeting: s(r.next_meeting), prayer: s(r.prayer) }
}

/** 서버 노트를 받아 내가 고치지 않은 칸에만 채운다 */
function applyServerNote(note: MentoringNote | null) {
  if (!note) return
  useMentoring.setState((st) => {
    const draft = { ...st.noteDraft }
    for (const k of NOTE_KEYS) if (!st.noteDirty[k]) draft[k] = note[k]
    return { note, noteDraft: draft }
  })
}

// ---------- 지금 세션의 채널·타이머 (스토어 밖, 직렬화되지 않는다) ----------
interface Live {
  sessionId: string
  channel: ReturnType<typeof supabase.channel> | null
  ready: boolean
  stopped: boolean
  /** 연달아 실패한 채널 연결 수 (붙으면 0) */
  attempt: number
  timers: ReturnType<typeof setInterval>[]
  retry?: ReturnType<typeof setTimeout>
  /** 상대를 마지막으로 본 시각 (null = 아직 못 봄) */
  lastSeen: number | null
  /** 이번에 상대가 와 있는 것을 봤는지 (처음 보면 노트를 다시 불러온다) */
  peerKnown: boolean
  onVisible: () => void
}
let live: Live | null = null

function stopLive(sayBye: boolean) {
  stopMentoringVoice()
  const l = live
  live = null
  if (!l) return
  l.stopped = true
  l.timers.forEach(clearInterval)
  clearTimeout(l.retry)
  if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', l.onVisible)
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

/** 연결이 끊긴 것으로 보고 테이블을 닫는다 (안내 + 일어나기) */
function lost(l: Live) {
  if (live !== l || l.stopped) return
  toast(DISCONNECTED)
  useMentoring.getState().leave()
  if (usePlayer.getState().pose !== 'stand') usePlayer.getState().stand()
}

/** 짝은 서버가 내 세션으로 정한다 (클라이언트가 id 를 고르지 않는다) */
async function loadNote(l: Live) {
  try {
    const { data, error } = await supabase.rpc('get_mentoring_note')
    if (error || live !== l || l.stopped) return
    applyServerNote(toNote(data))
  } catch {
    // 노트를 못 불러와도 대화는 계속한다
  }
}

async function heartbeat(l: Live) {
  try {
    const { data, error } = await supabase.rpc('mentoring_heartbeat')
    // 네트워크 오류는 다음 번에 다시 본다. 서버가 '세션 없음' 이라고 답했을 때만 닫는다
    if (!error && data === false) lost(l)
  } catch {
    // 다음 heartbeat 에 다시
  }
}

function startLive(s: MentoringSession) {
  stopLive(false)
  // 양육 세션 보이스 통화 자동 연결
  void startMentoringVoice(s.id, s.role === 'mentor')
  const l: Live = {
    sessionId: s.id, channel: null, ready: false, stopped: false, attempt: 0, timers: [],
    // 동반자는 양육자가 이미 있다고 보고 시작한다 (15초 안에 신호가 없으면 떠난 것)
    lastSeen: s.role === 'mentee' ? Date.now() : null,
    peerKnown: false,
    onVisible: () => {
      if (document.visibilityState === 'visible' && !l.stopped) void heartbeat(l)
    },
  }
  live = l
  useMentoring.setState({ connected: false })

  const seen = () => {
    l.lastSeen = Date.now()
    if (useMentoring.getState().peerAway) useMentoring.setState({ peerAway: false })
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
    // 'here' 는 상대가 살아 있다는 신호일 뿐이다 (내용은 보지 않는다)
    ch.on('broadcast', { event: 'here' }, () => {
      if (l.stopped) return
      seen()
      if (!l.peerKnown) {
        l.peerKnown = true
        void loadNote(l)
      }
    })
    // 상대가 노트를 저장했다 (내용 없음) → 서버에서 다시 읽는다
    ch.on('broadcast', { event: 'note' }, () => {
      if (l.stopped) return
      void loadNote(l)
    })
    ch.on('broadcast', { event: 'bye' }, () => {
      if (l.stopped) return
      // 상대가 일어났다: 대화는 사라지고 자리를 비운 것으로 본다
      l.lastSeen = null
      l.peerKnown = false
      useMentoring.setState({ messages: [], peerAway: true })
    })
    ch.subscribe((status: string) => {
      if (l.stopped || l.channel !== ch) return
      if (status === 'SUBSCRIBED') {
        l.ready = true
        l.attempt = 0
        useMentoring.setState({ connected: true })
        void Promise.resolve(ch.send({ type: 'broadcast', event: 'here', payload: {} })).catch(() => {})
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        l.ready = false
        l.channel = null
        useMentoring.setState({ connected: false })
        void supabase.removeChannel(ch)
        l.attempt++
        clearTimeout(l.retry)
        if (l.attempt >= MAX_FAILS) {
          lost(l)
          return
        }
        const delay = RETRY[Math.min(l.attempt - 1, RETRY.length - 1)]
        l.retry = setTimeout(() => !l.stopped && connect(), delay)
      }
    })
  }
  connect()

  l.timers.push(
    setInterval(() => {
      if (l.ready && l.channel) void Promise.resolve(l.channel.send({ type: 'broadcast', event: 'here', payload: {} })).catch(() => {})
    }, PING_MS),
    setInterval(() => {
      const away = l.lastSeen != null && Date.now() - l.lastSeen > AWAY_MS
      if (away && !useMentoring.getState().peerAway) useMentoring.setState({ peerAway: true })
    }, 1000),
    setInterval(() => void heartbeat(l), HEARTBEAT_MS),
  )
  // 탭이 잠들었다 돌아오면 바로 확인한다 (그동안 테이블이 닫혔을 수 있다)
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', l.onVisible)
  void loadNote(l)
}

const EMPTY = {
  session: null, messages: [], note: null, noteDraft: BLANK_NOTE, noteDirty: {}, chatDraft: '',
  connected: false, peerAway: false, panelOpen: false,
}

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
    if (!t || !get().session || !ch || !live?.ready) return false
    const nick = myNick()
    void Promise.resolve(ch.send({ type: 'broadcast', event: 'msg', payload: { nick, text: t } })).catch(() => {})
    set((st) => ({ messages: [...st.messages, { from: 'me' as const, nick, text: t, at: Date.now() }].slice(-KEEP) }))
    return true
  },

  setChatDraft: (text) => set({ chatDraft: clip(text, MSG_MAX) }),

  editNote: (key, value) =>
    set((st) => ({ noteDraft: { ...st.noteDraft, [key]: clip(value, NOTE_MAX) }, noteDirty: { ...st.noteDirty, [key]: true } })),

  async saveNote() {
    const { noteDraft, noteDirty } = get()
    // 내가 고친 칸만 보낸다. null = 그대로 두기 (상대가 고친 칸을 덮지 않는다)
    const sent: Partial<MentoringNote> = {}
    for (const k of NOTE_KEYS) if (noteDirty[k]) sent[k] = clip(noteDraft[k], NOTE_MAX)
    const l = live
    try {
      const { data, error } = await supabase.rpc('save_mentoring_note', {
        p_lesson: sent.lesson ?? null,
        p_next: sent.next_meeting ?? null,
        p_prayer: sent.prayer ?? null,
      })
      if (error) throw error
      // 저장하는 동안 또 고친 칸은 계속 '고친 칸' 으로 둔다
      set((st) => {
        const dirty = { ...st.noteDirty }
        for (const k of NOTE_KEYS) if (k in sent && st.noteDraft[k] === sent[k]) delete dirty[k]
        return { noteDirty: dirty }
      })
      applyServerNote(toNote(data) ?? { ...BLANK_NOTE, ...get().note, ...sent })
      toast('노트를 저장했어요')
      // 상대에게 '노트가 바뀌었어요' 만 알린다 (내용은 보내지 않는다 — 상대가 서버에서 다시 읽는다)
      if (l && live === l && l.ready && l.channel) {
        void Promise.resolve(l.channel.send({ type: 'broadcast', event: 'note', payload: {} })).catch(() => {})
      }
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
