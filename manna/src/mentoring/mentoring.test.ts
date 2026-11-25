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
import { AWAY_MS, DISCONNECTED, HEARTBEAT_MS, MSG_MAX, redeemMentorCode, useMentoring } from './mentoring'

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

  it('pings its own presence on the channel (no ids: presence only)', async () => {
    const { ch } = await openAsMentor()
    vi.advanceTimersByTime(5000)
    expect(ch.send).toHaveBeenCalledWith({ type: 'broadcast', event: 'here', payload: {} })
  })

  it('send is refused (false, nothing appended) while the channel is not connected', async () => {
    rpc.mockImplementation((name: string) => (name === 'open_mentoring' ? ok([{ session_id: 's1', code: '4827' }]) : ok(null)))
    await useMentoring.getState().open(1)
    const ch = channels[channels.length - 1]
    expect(useMentoring.getState().connected).toBe(false)
    expect(useMentoring.getState().send('안녕')).toBe(false)
    expect(ch.send).not.toHaveBeenCalled()
    expect(useMentoring.getState().messages).toEqual([])
    ch.statusCb('SUBSCRIBED')
    expect(useMentoring.getState().connected).toBe(true)
    expect(useMentoring.getState().send('안녕')).toBe(true)
    ch.statusCb('CHANNEL_ERROR')
    expect(useMentoring.getState().connected).toBe(false)
  })

  it('chat draft lives in memory and is cleared on leave', async () => {
    await openAsMentor()
    useMentoring.getState().setChatDraft('쓰다 만 말')
    expect(useMentoring.getState().chatDraft).toBe('쓰다 만 말')
    useMentoring.getState().leave()
    expect(useMentoring.getState().chatDraft).toBe('')
  })
})

describe('connection loss', () => {
  const setVisible = () => {
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  }

  it.each(['mentor', 'mentee'] as const)('%s: heartbeat every 30s and when the tab becomes visible', async (role) => {
    if (role === 'mentor') await openAsMentor()
    else await joinAsMentee()
    rpc.mockClear()
    vi.advanceTimersByTime(HEARTBEAT_MS)
    expect(rpc).toHaveBeenCalledWith('mentoring_heartbeat')
    rpc.mockClear()
    setVisible()
    expect(rpc).toHaveBeenCalledWith('mentoring_heartbeat')
    useMentoring.getState().leave()
    rpc.mockClear()
    setVisible()
    expect(rpc).not.toHaveBeenCalledWith('mentoring_heartbeat')
  })

  it.each(['mentor', 'mentee'] as const)('%s: heartbeat false → toast, table closed, standing', async (role) => {
    if (role === 'mentor') await openAsMentor()
    else await joinAsMentee()
    useMentoring.getState().send('안녕')
    rpc.mockImplementation((name: string) => (name === 'mentoring_heartbeat' ? ok(false) : ok(null)))
    vi.advanceTimersByTime(HEARTBEAT_MS)
    await vi.waitFor(() => expect(useMentoring.getState().session).toBeNull())
    expect(toast).toHaveBeenCalledWith(DISCONNECTED)
    expect(DISCONNECTED).toBe('연결이 끊겨 양육 테이블이 닫혔어요')
    expect(useMentoring.getState().messages).toEqual([])
    expect(usePlayer.getState().pose).toBe('stand')
  })

  it('heartbeat true or a network error keeps the table', async () => {
    await openAsMentor()
    rpc.mockImplementation(() => ok(true))
    vi.advanceTimersByTime(HEARTBEAT_MS)
    rpc.mockImplementation(() => Promise.reject(new Error('offline')))
    vi.advanceTimersByTime(HEARTBEAT_MS)
    await Promise.resolve()
    await Promise.resolve()
    expect(useMentoring.getState().session).not.toBeNull()
    expect(toast).not.toHaveBeenCalledWith(DISCONNECTED)
  })

  it.each(['mentor', 'mentee'] as const)('%s: 3 failed subscribes in a row → toast and leave', async (role) => {
    if (role === 'mentor') await openAsMentor()
    else await joinAsMentee()
    rpc.mockClear()
    channels[channels.length - 1].statusCb('CHANNEL_ERROR')
    vi.advanceTimersByTime(10_000)
    channels[channels.length - 1].statusCb('TIMED_OUT')
    vi.advanceTimersByTime(10_000)
    expect(useMentoring.getState().session).not.toBeNull()
    channels[channels.length - 1].statusCb('CHANNEL_ERROR')
    expect(useMentoring.getState().session).toBeNull()
    expect(toast).toHaveBeenCalledWith(DISCONNECTED)
    expect(rpc).toHaveBeenCalledWith('leave_mentoring')
    expect(usePlayer.getState().pose).toBe('stand')
    const n = channels.length
    vi.advanceTimersByTime(60_000)
    expect(channels.length).toBe(n)
  })

  it('a successful subscribe resets the failure count', async () => {
    await openAsMentor()
    for (let i = 0; i < 2; i++) {
      channels[channels.length - 1].statusCb('CHANNEL_ERROR')
      vi.advanceTimersByTime(10_000)
    }
    channels[channels.length - 1].statusCb('SUBSCRIBED')
    for (let i = 0; i < 2; i++) {
      channels[channels.length - 1].statusCb('CHANNEL_ERROR')
      vi.advanceTimersByTime(10_000)
    }
    expect(useMentoring.getState().session).not.toBeNull()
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
  const ROW = { mentor_id: 'me', mentee_id: PEER, lesson: '3과', next_meeting: '수 7시', prayer: '가족' }

  it('saveNote sends only the fields I changed (others null) and broadcasts a content-free note event', async () => {
    const { ch } = await openAsMentor()
    useMentoring.getState().editNote('lesson', '3과')
    rpc.mockImplementation(() => ok(ROW))
    await useMentoring.getState().saveNote()
    expect(rpc).toHaveBeenCalledWith('save_mentoring_note', { p_lesson: '3과', p_next: null, p_prayer: null })
    expect(useMentoring.getState().note).toEqual({ lesson: '3과', next_meeting: '수 7시', prayer: '가족' })
    expect(useMentoring.getState().noteDraft).toEqual({ lesson: '3과', next_meeting: '수 7시', prayer: '가족' })
    expect(useMentoring.getState().noteDirty).toEqual({})
    expect(toast).toHaveBeenCalledWith('노트를 저장했어요')
    expect(ch.send).toHaveBeenCalledWith({ type: 'broadcast', event: 'note', payload: {} })
  })

  it('saveNote error → toMessage (no_session), draft kept', async () => {
    await openAsMentor()
    useMentoring.getState().editNote('prayer', '건강')
    rpc.mockImplementation(() => fail('no_session'))
    await useMentoring.getState().saveNote()
    expect(toast).toHaveBeenCalledWith(ERRORS.no_session)
    expect(useMentoring.getState().noteDraft.prayer).toBe('건강')
    expect(useMentoring.getState().noteDirty).toEqual({ prayer: true })
  })

  it('loads the note with get_mentoring_note (never a client table query)', async () => {
    rpc.mockImplementation((name: string) =>
      name === 'join_mentoring' ? ok([{ session_id: 's1', table_no: 1 }]) : name === 'get_mentoring_note' ? ok(ROW) : ok(null),
    )
    await useMentoring.getState().join('4827')
    expect(rpc).toHaveBeenCalledWith('get_mentoring_note')
    await vi.waitFor(() => expect(useMentoring.getState().note).toEqual({ lesson: '3과', next_meeting: '수 7시', prayer: '가족' }))
    expect(useMentoring.getState().noteDraft.lesson).toBe('3과')
    expect(from).not.toHaveBeenCalled()
  })

  it('an all-null row (no note yet) is treated as no note', async () => {
    rpc.mockImplementation((name: string) =>
      name === 'open_mentoring'
        ? ok([{ session_id: 's1', code: '4827' }])
        : name === 'get_mentoring_note'
          ? ok({ mentor_id: null, mentee_id: null, lesson: null, next_meeting: null, prayer: null })
          : ok(null),
    )
    await useMentoring.getState().open(1)
    await Promise.resolve()
    await Promise.resolve()
    expect(useMentoring.getState().note).toBeNull()
  })

  it('reloads when the other person first appears; the ping id is never used', async () => {
    const { ch } = await openAsMentor()
    rpc.mockClear()
    rpc.mockImplementation((name: string) => (name === 'get_mentoring_note' ? ok(ROW) : ok(null)))
    emit(ch, 'here', { id: 'someone-else-entirely' })
    expect(rpc).toHaveBeenCalledWith('get_mentoring_note')
    expect(rpc.mock.calls.find((c) => c[0] === 'get_mentoring_note')).toEqual(['get_mentoring_note'])
    await vi.waitFor(() => expect(useMentoring.getState().note).not.toBeNull())
    rpc.mockClear()
    emit(ch, 'here', {})
    expect(rpc).not.toHaveBeenCalled()
  })

  it("the other person's note event reloads into fields I haven't edited", async () => {
    const { ch } = await openAsMentor()
    useMentoring.getState().editNote('prayer', '내가 쓰는 중')
    rpc.mockImplementation((name: string) =>
      name === 'get_mentoring_note' ? ok({ ...ROW, lesson: '4과', prayer: '상대가 쓴 것' }) : ok(null),
    )
    emit(ch, 'note', {})
    await vi.waitFor(() => expect(useMentoring.getState().noteDraft.lesson).toBe('4과'))
    expect(useMentoring.getState().noteDraft).toEqual({ lesson: '4과', next_meeting: '수 7시', prayer: '내가 쓰는 중' })
    expect(useMentoring.getState().noteDirty).toEqual({ prayer: true })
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
