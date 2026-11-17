// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type Cb = (p: any) => void
interface FakeChannel {
  name: string
  opts: any
  broadcast: Record<string, Cb>
  statusCb: (s: string) => void
  on: ReturnType<typeof vi.fn>
  subscribe: ReturnType<typeof vi.fn>
  send: ReturnType<typeof vi.fn>
  unsubscribe: ReturnType<typeof vi.fn>
}
const channels: FakeChannel[] = []
const insert = vi.fn()
const upsert = vi.fn()

vi.mock('../lib/supabase', () => ({
  supabase: {
    rpc: vi.fn(),
    from: vi.fn(),
    channel: (name: string, opts: any) => {
      const ch: FakeChannel = {
        name, opts, broadcast: {}, statusCb: () => {},
        on: vi.fn(), subscribe: vi.fn(), send: vi.fn(), unsubscribe: vi.fn(),
      }
      ch.on.mockImplementation((_type: string, filter: any, cb: Cb) => {
        ch.broadcast[filter.event] = cb
        return ch
      })
      ch.subscribe.mockImplementation((cb: (s: string) => void) => { ch.statusCb = cb; return ch })
      channels.push(ch)
      return ch
    },
    removeChannel: vi.fn(),
  },
}))
vi.mock('../ui/Toast', () => ({ toast: vi.fn() }))

import { supabase } from '../lib/supabase'
import { usePlayer } from '../state/player'
import { PREVIEW_PROFILE } from '../state/previewData'
import { ERRORS, useProfile } from '../state/profile'
import { toast } from '../ui/Toast'
import { MENTOR_TABLES } from '../world/rooms/cafe/layout'
import { AWAY_MS, HEARTBEAT_MS, MSG_MAX, redeemMentorCode, useMentoring } from './mentoring'

const rpc = vi.mocked(supabase.rpc) as unknown as ReturnType<typeof vi.fn>
const from = vi.mocked(supabase.from) as unknown as ReturnType<typeof vi.fn>
const ok = (data: unknown) => Promise.resolve({ data, error: null })
const fail = (message: string) => Promise.resolve({ data: null, error: { message } })
const PEER = '00000000-0000-4000-8000-000000000002'

/** 채널 이벤트를 상대가 보낸 것처럼 흘려 넣는다 */
const emit = (ch: FakeChannel, event: string, payload: unknown) => ch.broadcast[event]({ payload })

beforeEach(() => {
  vi.useFakeTimers()
  channels.length = 0
  rpc.mockReset()
  from.mockReset()
  insert.mockReset()
  upsert.mockReset()
  vi.mocked(toast).mockReset()
  from.mockImplementation(() => ({
    insert, upsert,
    select: () => ({ eq: () => ({ eq: () => ({ maybeSingle: () => ok(null) }) }) }),
  }))
  rpc.mockImplementation(() => ok(null))
  useProfile.setState({ profile: { ...PREVIEW_PROFILE, id: 'me', nickname: '나' }, isMentor: true })
  usePlayer.setState({ room: 'cafe', pos: [0, 0], pose: 'stand', seated: false, qt: false })
  useMentoring.getState().leave()
  rpc.mockClear()
})
afterEach(() => {
  useMentoring.getState().leave()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

async function openAsMentor() {
  rpc.mockImplementation((name: string) => (name === 'open_mentoring' ? ok([{ session_id: 's1', code: '4827' }]) : ok(null)))
  const r = await useMentoring.getState().open(2)
  const ch = channels[channels.length - 1]
  ch.statusCb('SUBSCRIBED')
  return { r, ch }
}

async function joinAsMentee(code = '4827') {
  rpc.mockImplementation((name: string) => (name === 'join_mentoring' ? ok([{ session_id: 's1', table_no: 1 }]) : ok(null)))
  const r = await useMentoring.getState().join(code)
  const ch = channels[channels.length - 1]
  ch?.statusCb('SUBSCRIBED')
  return { r, ch }
}

describe('open (양육자)', () => {
  it('on success: session role mentor with code, seated at seats[0], private channel', async () => {
    const { r, ch } = await openAsMentor()
    expect(r).toBe(true)
    expect(rpc).toHaveBeenCalledWith('open_mentoring', { p_table: 2 })
    expect(useMentoring.getState().session).toEqual({ id: 's1', table: 2, role: 'mentor', code: '4827' })
    const p = usePlayer.getState()
    expect(p.pos).toEqual(MENTOR_TABLES[1].seats[0])
    expect(p.pose).toBe('sit')
    expect(ch.name).toBe('mentoring:s1')
    expect(ch.opts).toEqual({ config: { private: true, broadcast: { self: false } } })
    expect(useMentoring.getState().panelOpen).toBe(true)
  })

  it('sends mentoring_heartbeat every 30s while open', async () => {
    await openAsMentor()
    rpc.mockClear()
    vi.advanceTimersByTime(HEARTBEAT_MS)
    expect(rpc).toHaveBeenCalledWith('mentoring_heartbeat')
    useMentoring.getState().leave()
    rpc.mockClear()
    vi.advanceTimersByTime(HEARTBEAT_MS * 2)
    expect(rpc).not.toHaveBeenCalledWith('mentoring_heartbeat')
  })

  it('maps raised errors (table_busy) to a toast and stays standing', async () => {
    rpc.mockImplementation(() => fail('table_busy'))
    expect(await useMentoring.getState().open(1)).toBe(false)
    expect(toast).toHaveBeenCalledWith(ERRORS.table_busy)
    expect(useMentoring.getState().session).toBeNull()
    expect(usePlayer.getState().pose).toBe('stand')
  })
})

describe('join (동반자)', () => {
  it('no rows = wrong code → invalid_code toast (코드가 맞지 않아요)', async () => {
    rpc.mockImplementation(() => ok([]))
    expect(await useMentoring.getState().join('1234')).toBe(false)
    expect(rpc).toHaveBeenCalledWith('join_mentoring', { p_code: '1234' })
    expect(toast).toHaveBeenCalledWith('코드가 맞지 않아요')
    expect(useMentoring.getState().session).toBeNull()
  })

  it('too_many_attempts is shown as its own message', async () => {
    rpc.mockImplementation(() => fail('too_many_attempts'))
    await useMentoring.getState().join('1234')
    expect(toast).toHaveBeenCalledWith(ERRORS.too_many_attempts)
  })

  it('moves to the cafe and sits at seats[1] of that table', async () => {
    usePlayer.setState({ room: 'lobby' })
    const { r } = await joinAsMentee()
    expect(r).toBe(true)
    const p = usePlayer.getState()
    expect(p.room).toBe('cafe')
    expect(p.pos).toEqual(MENTOR_TABLES[0].seats[1])
    expect(p.pose).toBe('sit')
    expect(useMentoring.getState().session).toEqual({ id: 's1', table: 1, role: 'mentee' })
  })
})

describe('chat', () => {
  it('send broadcasts {nick,text} and appends to messages', async () => {
    const { ch } = await openAsMentor()
    useMentoring.getState().send('  이번 주 3과 같이 볼까요?  ')
    expect(ch.send).toHaveBeenCalledWith({ type: 'broadcast', event: 'msg', payload: { nick: '나', text: '이번 주 3과 같이 볼까요?' } })
    expect(useMentoring.getState().messages).toMatchObject([{ from: 'me', nick: '나', text: '이번 주 3과 같이 볼까요?' }])
  })

  it('ignores empty text', async () => {
    const { ch } = await openAsMentor()
    useMentoring.getState().send('   ')
    expect(ch.send).not.toHaveBeenCalledWith(expect.objectContaining({ event: 'msg' }))
    expect(useMentoring.getState().messages).toEqual([])
  })

  it('received messages are validated and cut to 500 chars', async () => {
    const { ch } = await openAsMentor()
    emit(ch, 'msg', { nick: '김양육', text: '가'.repeat(MSG_MAX + 1) })
    emit(ch, 'msg', { nick: 3, text: 'x' })
    emit(ch, 'msg', { nick: '빈칸', text: '   ' })
    emit(ch, 'msg', 'garbage')
    const msgs = useMentoring.getState().messages
    expect(msgs).toHaveLength(2)
    expect(msgs[0]).toMatchObject({ from: 'them', nick: '김양육' })
    expect(Array.from(msgs[0].text)).toHaveLength(500)
    expect(msgs[1]).toMatchObject({ from: 'them', text: 'x' })
  })

  it('leave clears messages and calls leave_mentoring', async () => {
    const { ch } = await openAsMentor()
    useMentoring.getState().send('안녕하세요')
    emit(ch, 'msg', { nick: '동반자', text: '네!' })
    rpc.mockClear()
    useMentoring.getState().leave()
    expect(useMentoring.getState().messages).toEqual([])
    expect(useMentoring.getState().session).toBeNull()
    expect(rpc).toHaveBeenCalledWith('leave_mentoring')
    expect(supabase.removeChannel).toHaveBeenCalledWith(ch)
  })

  it('standing up or changing room leaves the table', async () => {
    await openAsMentor()
    usePlayer.getState().stand()
    expect(useMentoring.getState().session).toBeNull()
    expect(rpc).toHaveBeenCalledWith('leave_mentoring')

    await joinAsMentee()
    rpc.mockClear()
    usePlayer.getState().changeRoom('lobby')
    expect(useMentoring.getState().session).toBeNull()
    expect(rpc).toHaveBeenCalledWith('leave_mentoring')
  })

  it("the other person's bye clears the chat", async () => {
    const { ch } = await openAsMentor()
    emit(ch, 'msg', { nick: '동반자', text: '네!' })
    emit(ch, 'bye', {})
    expect(useMentoring.getState().messages).toEqual([])
    expect(useMentoring.getState().peerAway).toBe(true)
  })

  it('shows 상대가 자리를 떠났어요 after 15s without a ping from the other', async () => {
    const { ch } = await openAsMentor()
    // 아직 아무도 안 왔으면 떠났다고 하지 않는다
    vi.advanceTimersByTime(AWAY_MS + 2000)
    expect(useMentoring.getState().peerAway).toBe(false)
    emit(ch, 'here', { id: PEER })
    vi.advanceTimersByTime(AWAY_MS - 1000)
    expect(useMentoring.getState().peerAway).toBe(false)
    vi.advanceTimersByTime(3000)
    expect(useMentoring.getState().peerAway).toBe(true)
    emit(ch, 'here', { id: PEER })
    vi.advanceTimersByTime(1000)
    expect(useMentoring.getState().peerAway).toBe(false)
  })

  it('pings its own presence on the channel', async () => {
    const { ch } = await openAsMentor()
    vi.advanceTimersByTime(5000)
    expect(ch.send).toHaveBeenCalledWith({ type: 'broadcast', event: 'here', payload: { id: 'me' } })
  })
})

describe('chat is never persisted', () => {
  it('send/receive never touches storage, console or DB writes', async () => {
    // Node 의 내장 localStorage 가 jsdom 것을 가릴 수 있어 두 저장소를 감시용 가짜로 바꿔 끼운다
    const fakeStorage = () => {
      const m = new Map<string, string>()
      return {
        get length() { return m.size },
        key: (i: number) => [...m.keys()][i] ?? null,
        getItem: (k: string) => m.get(k) ?? null,
        setItem: vi.fn((k: string, v: string) => void m.set(k, String(v))),
        removeItem: (k: string) => void m.delete(k),
        clear: () => m.clear(),
      }
    }
    const local = fakeStorage()
    const session = fakeStorage()
    vi.stubGlobal('localStorage', local)
    vi.stubGlobal('sessionStorage', session)
    const spies = [
      local.setItem,
      session.setItem,
      ...(typeof Storage !== 'undefined' ? [vi.spyOn(Storage.prototype, 'setItem')] : []),
      vi.spyOn(console, 'log'),
      vi.spyOn(console, 'info'),
      vi.spyOn(console, 'debug'),
      vi.spyOn(console, 'warn'),
      vi.spyOn(console, 'error'),
    ]
    const { ch } = await openAsMentor()
    rpc.mockClear()
    from.mockClear()
    for (let i = 0; i < 5; i++) {
      useMentoring.getState().send(`비밀 이야기 ${i}`)
      emit(ch, 'msg', { nick: '동반자', text: `답장 ${i}` })
    }
    vi.advanceTimersByTime(1000)
    expect(useMentoring.getState().messages).toHaveLength(10)
    for (const s of spies) expect(s).not.toHaveBeenCalled()
    expect(insert).not.toHaveBeenCalled()
    expect(upsert).not.toHaveBeenCalled()
    expect(from).not.toHaveBeenCalled()
    // 대화 중에는 어떤 RPC 도 부르지 않는다 (heartbeat 는 30초 뒤)
    expect(rpc).not.toHaveBeenCalled()
    // 저장된 사본도 없다
    expect(localStorage.length).toBe(0)
    expect(sessionStorage.length).toBe(0)
    vi.unstubAllGlobals()
  })
})

describe('note', () => {
  it("saveNote calls rpc('save_mentoring_note', {p_lesson,p_next,p_prayer})", async () => {
    await openAsMentor()
    rpc.mockImplementation(() => ok({ mentor_id: 'me', mentee_id: PEER, lesson: '3과', next_meeting: '수 7시', prayer: '가족' }))
    await useMentoring.getState().saveNote({ lesson: '3과', next_meeting: '수 7시', prayer: '가족' })
    expect(rpc).toHaveBeenCalledWith('save_mentoring_note', { p_lesson: '3과', p_next: '수 7시', p_prayer: '가족' })
    expect(useMentoring.getState().note).toEqual({ lesson: '3과', next_meeting: '수 7시', prayer: '가족' })
    expect(toast).toHaveBeenCalledWith('노트를 저장했어요')
  })

  it('saveNote error → toMessage (no_session)', async () => {
    await openAsMentor()
    rpc.mockImplementation(() => fail('no_session'))
    await useMentoring.getState().saveNote({ lesson: '', next_meeting: '', prayer: '' })
    expect(toast).toHaveBeenCalledWith(ERRORS.no_session)
  })

  it("loads the pair's note once the other person is known", async () => {
    const eqs: [string, string][] = []
    from.mockImplementation((t: string) => {
      expect(t).toBe('mentoring_notes')
      const q: any = {
        select: () => q,
        eq: (k: string, v: string) => { eqs.push([k, v]); return q },
        maybeSingle: () => ok({ mentor_id: 'me', mentee_id: PEER, lesson: '2과', next_meeting: '', prayer: '건강' }),
      }
      return q
    })
    const { ch } = await openAsMentor()
    emit(ch, 'here', { id: PEER })
    await vi.waitFor(() => expect(useMentoring.getState().note).not.toBeNull())
    expect(eqs).toEqual([['mentor_id', 'me'], ['mentee_id', PEER]])
    expect(useMentoring.getState().note).toEqual({ lesson: '2과', next_meeting: '', prayer: '건강' })
  })
})

describe('redeemMentorCode', () => {
  it('true → isMentor + toast; false → invalid_code', async () => {
    useProfile.setState({ isMentor: false })
    rpc.mockImplementation(() => ok(false))
    expect(await redeemMentorCode(' AB12CD34 ')).toBe(false)
    expect(rpc).toHaveBeenCalledWith('redeem_mentor_code', { p_code: 'AB12CD34' })
    expect(toast).toHaveBeenCalledWith(ERRORS.invalid_code)
    expect(useProfile.getState().isMentor).toBe(false)

    rpc.mockImplementation(() => ok(true))
    expect(await redeemMentorCode('AB12CD34')).toBe(true)
    expect(toast).toHaveBeenCalledWith('양육자로 등록되었어요')
    expect(useProfile.getState().isMentor).toBe(true)
  })

  it('raised error → toMessage', async () => {
    rpc.mockImplementation(() => fail('too_many_attempts'))
    await redeemMentorCode('x')
    expect(toast).toHaveBeenCalledWith(ERRORS.too_many_attempts)
  })
})
