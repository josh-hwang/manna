import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type Cb = (p: any) => void
interface FakeChannel {
  name: string
  presence: Record<string, Cb>
  broadcast: Record<string, Cb>
  statusCb: (s: string) => void
  on: ReturnType<typeof vi.fn>
  subscribe: ReturnType<typeof vi.fn>
  track: ReturnType<typeof vi.fn>
  send: ReturnType<typeof vi.fn>
  unsubscribe: ReturnType<typeof vi.fn>
}
const channels: FakeChannel[] = []

vi.mock('../lib/supabase', () => ({
  supabase: {
    channel: (name: string) => {
      const ch: FakeChannel = {
        name, presence: {}, broadcast: {}, statusCb: () => {},
        on: vi.fn(), subscribe: vi.fn(), track: vi.fn(), send: vi.fn(), unsubscribe: vi.fn(),
      }
      ch.on.mockImplementation((type: string, filter: any, cb: Cb) => {
        if (type === 'presence') ch.presence[filter.event] = cb
        else ch.broadcast[filter.event] = cb
        return ch
      })
      ch.subscribe.mockImplementation((cb: (s: string) => void) => { ch.statusCb = cb; return ch })
      channels.push(ch)
      return ch
    },
    removeChannel: vi.fn(),
  },
}))

import { supabase } from '../lib/supabase'
import { HEARTBEAT_MS, interpolate, joinRoom, sanitizePeer, usePeers, type PeerState } from './presence'

const P = (o: Partial<PeerState> = {}): PeerState => ({
  id: 'a', nickname: 'A', outfitId: 'basic', pos: [0, 0], facing: 0, t: 0, badges: '', seated: false, pose: 'stand', drink: null, ...o,
})
const me = () => P({ id: 'me', nickname: 'Me' })
/** presence join으로 키를 알린 뒤에만 move가 받아들여진다 */
const join = (ch: FakeChannel, key: string) => ch.presence.join({ key, newPresences: [] })

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(100000); channels.length = 0; usePeers.getState().clear() })
afterEach(() => vi.useRealTimers())

it('interpolate: midpoint and clamped to next', () => {
  const a = P({ pos: [0, 0], t: 1000 }), b = P({ pos: [2, 4], t: 1200 })
  expect(interpolate(a, b, 1100)).toEqual([1, 2])
  expect(interpolate(a, b, 5000)).toEqual([2, 4])
  expect(interpolate(a, b, 0)).toEqual([0, 0])
})

it('remove drops the peer', () => {
  usePeers.getState().upsert(P())
  usePeers.getState().remove('a')
  expect(usePeers.getState().peers.a).toBeUndefined()
})

it('subscribes to room:{id}, tracks presence, broadcasts move every 200ms while moving', () => {
  let x = 0
  const leave = joinRoom('lobby', () => P({ id: 'me', nickname: 'Me', pos: [x, 0] }))
  const ch = channels[0]
  expect(ch.name).toBe('room:lobby')
  ch.statusCb('SUBSCRIBED')
  expect(ch.track).toHaveBeenCalledWith({ id: 'me', nickname: 'Me', outfitId: 'basic', badges: '' })
  for (let i = 0; i < 3; i++) {
    x += 0.3
    vi.advanceTimersByTime(200)
  }
  expect(ch.send).toHaveBeenCalledTimes(3)
  expect(ch.send.mock.calls[0][0]).toMatchObject({ type: 'broadcast', event: 'move' })
  leave()
  expect(ch.unsubscribe).toHaveBeenCalled()
})

describe('idle sending (I1)', () => {
  it('idle for 4s → nothing after the first send', () => {
    joinRoom('lobby', me)
    const ch = channels[0]
    ch.statusCb('SUBSCRIBED')
    vi.advanceTimersByTime(200)
    expect(ch.send).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(4000)
    expect(ch.send).toHaveBeenCalledTimes(1)
  })

  it('idle 5s after the last send → one heartbeat', () => {
    joinRoom('lobby', me)
    const ch = channels[0]
    ch.statusCb('SUBSCRIBED')
    vi.advanceTimersByTime(200)
    expect(ch.send).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(HEARTBEAT_MS - 200)
    expect(ch.send).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(200)
    expect(ch.send).toHaveBeenCalledTimes(2)
    vi.advanceTimersByTime(HEARTBEAT_MS - 200)
    expect(ch.send).toHaveBeenCalledTimes(2)
    expect(HEARTBEAT_MS).toBe(5000)
  })

  it('after a change → a send on the next 200ms tick, never faster', () => {
    let st = P({ id: 'me' })
    joinRoom('lobby', () => st)
    const ch = channels[0]
    ch.statusCb('SUBSCRIBED')
    vi.advanceTimersByTime(1000)
    expect(ch.send).toHaveBeenCalledTimes(1)
    st = { ...st, pos: [1, 0] }
    vi.advanceTimersByTime(199)
    expect(ch.send).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(1)
    expect(ch.send).toHaveBeenCalledTimes(2)
    expect(ch.send.mock.calls[1][0].payload.pos).toEqual([1, 0])
    for (const k of [{ facing: 1 }, { pose: 'sit' as const }, { outfitId: 'white_robe' }, { badges: '👑' }]) {
      st = { ...st, ...k }
      vi.advanceTimersByTime(200)
    }
    expect(ch.send).toHaveBeenCalledTimes(6)
  })

  it('t alone changing does not count as a change', () => {
    joinRoom('lobby', () => P({ id: 'me', t: Date.now() }))
    const ch = channels[0]
    ch.statusCb('SUBSCRIBED')
    vi.advanceTimersByTime(1000)
    expect(ch.send).toHaveBeenCalledTimes(1)
  })

  it('a peer heartbeating every 5s is not ghosted', () => {
    joinRoom('lobby', me)
    const ch = channels[0]
    ch.statusCb('SUBSCRIBED')
    join(ch, 'x')
    for (let i = 0; i < 6; i++) {
      ch.broadcast.move({ payload: P({ id: 'x' }) })
      vi.advanceTimersByTime(HEARTBEAT_MS)
    }
    expect(usePeers.getState().peers.x).toBeDefined()
  })
})

describe('sanitizePeer (I4)', () => {
  const known = new Set(['a'])
  const outfits = ['basic', 'white_robe']
  const raw = (o: Record<string, unknown> = {}) => ({ ...P({ outfitId: 'white_robe' }), ...o })

  it('passes a clean payload and restamps t', () => {
    expect(sanitizePeer(raw({ t: 1 }), known, outfits)).toEqual({ ...P({ outfitId: 'white_robe' }), t: 100000 })
  })
  it('truncates nickname to 12 characters', () => {
    expect(sanitizePeer(raw({ nickname: '가나다라마바사아자차카타파하' }), known, outfits)!.nickname).toBe('가나다라마바사아자차카타')
    expect(sanitizePeer(raw({ nickname: 42 }), known, outfits)!.nickname).toBe('')
  })
  it('keeps 📖 after 👑🙏', () => {
    expect(sanitizePeer(raw({ badges: '📖👑💀🙏' }), known, outfits)!.badges).toBe('👑🙏📖')
    expect(sanitizePeer(raw({ badges: '📖' }), known, outfits)!.badges).toBe('📖')
  })
  it('keeps only 👑 and 🙏 badges', () => {
    expect(sanitizePeer(raw({ badges: '👑<b>x</b>🙏💀' }), known, outfits)!.badges).toBe('👑🙏')
    expect(sanitizePeer(raw({ badges: '🙏🙏🙏👑' }), known, outfits)!.badges).toBe('👑🙏')
    expect(sanitizePeer(raw({ badges: null }), known, outfits)!.badges).toBe('')
  })
  it('unknown outfit → basic', () => {
    expect(sanitizePeer(raw({ outfitId: 'hacker_suit' }), known, outfits)!.outfitId).toBe('basic')
    expect(sanitizePeer(raw({ outfitId: { x: 1 } }), known, outfits)!.outfitId).toBe('basic')
  })
  it('seated is derived from pose (pose !== stand)', () => {
    expect(sanitizePeer(raw({ seated: true }), known, outfits)!.seated).toBe(false)
    expect(sanitizePeer(raw({ pose: 'sit' }), known, outfits)!.seated).toBe(true)
  })
  it.each([
    ['pos NaN', { pos: [NaN, 0] }],
    ['pos Infinity', { pos: [0, Infinity] }],
    ['pos string', { pos: ['1', 0] }],
    ['pos short', { pos: [1] }],
    ['pos missing', { pos: undefined }],
    ['facing NaN', { facing: NaN }],
    ['facing string', { facing: '0' }],
    ['unknown id', { id: 'zzz' }],
    ['id not string', { id: 5 }],
  ])('drops %s', (_, o) => {
    expect(sanitizePeer(raw(o), known, outfits)).toBeNull()
  })
  it('drops non-objects', () => {
    expect(sanitizePeer(null, known, outfits)).toBeNull()
    expect(sanitizePeer('x', known, outfits)).toBeNull()
  })
  it('copies pos (does not keep the sender array)', () => {
    const r = raw({ pos: [1, 2, 3] })
    expect(sanitizePeer(r, known, outfits)!.pos).toEqual([1, 2])
  })
})

it('move from an id that never joined presence is dropped', () => {
  joinRoom('lobby', me)
  const ch = channels[0]
  ch.statusCb('SUBSCRIBED')
  ch.broadcast.move({ payload: P({ id: 'stranger' }) })
  expect(usePeers.getState().peers.stranger).toBeUndefined()
  join(ch, 'stranger')
  ch.broadcast.move({ payload: P({ id: 'stranger' }) })
  expect(usePeers.getState().peers.stranger).toBeDefined()
  ch.presence.leave({ key: 'stranger', leftPresences: [] })
  ch.broadcast.move({ payload: P({ id: 'stranger' }) })
  expect(usePeers.getState().peers.stranger).toBeUndefined()
})

it('move payloads are sanitized on receipt', () => {
  joinRoom('lobby', me)
  const ch = channels[0]
  ch.statusCb('SUBSCRIBED')
  join(ch, 'x')
  ch.broadcast.move({ payload: { ...P({ id: 'x' }), nickname: '1234567890abcdef', badges: '💣👑', outfitId: 'nope' } })
  expect(usePeers.getState().peers.x).toMatchObject({ nickname: '1234567890ab', badges: '👑', outfitId: 'basic' })
  ch.broadcast.move({ payload: { ...P({ id: 'x' }), pos: [NaN, 1] } })
  expect(usePeers.getState().peers.x.pos).toEqual([0, 0])
})

it('move broadcasts add peers but never myself', () => {
  joinRoom('lobby', me)
  const ch = channels[0]
  ch.statusCb('SUBSCRIBED')
  join(ch, 'x')
  join(ch, 'me')
  ch.broadcast.move({ payload: P({ id: 'x', pos: [1, 1] }) })
  ch.broadcast.move({ payload: P({ id: 'me' }) })
  expect(Object.keys(usePeers.getState().peers)).toEqual(['x'])
  expect(usePeers.getState().peers.x.t).toBe(100000) // 수신 시각으로 다시 찍힘
})

it('presence leave removes that peer', () => {
  joinRoom('lobby', me)
  const ch = channels[0]
  ch.statusCb('SUBSCRIBED')
  join(ch, 'x')
  ch.broadcast.move({ payload: P({ id: 'x' }) })
  ch.presence.leave({ key: 'x', leftPresences: [] })
  expect(usePeers.getState().peers.x).toBeUndefined()
})

it('drops peers silent for 15s', () => {
  joinRoom('lobby', me)
  channels[0].statusCb('SUBSCRIBED')
  join(channels[0], 'x')
  channels[0].broadcast.move({ payload: P({ id: 'x' }) })
  vi.advanceTimersByTime(16000)
  expect(usePeers.getState().peers.x).toBeUndefined()
})

it.each(['CHANNEL_ERROR', 'CLOSED', 'TIMED_OUT'])('%s clears peers and resubscribes with backoff', (status) => {
  joinRoom('lobby', me)
  channels[0].statusCb('SUBSCRIBED')
  join(channels[0], 'x')
  channels[0].broadcast.move({ payload: P({ id: 'x' }) })
  expect(usePeers.getState().peers.x).toBeDefined()
  channels[0].statusCb(status)
  expect(usePeers.getState().peers).toEqual({})
  expect(channels).toHaveLength(1)
  vi.advanceTimersByTime(1000)
  expect(channels).toHaveLength(2)
  channels[1].statusCb(status)
  vi.advanceTimersByTime(1999)
  expect(channels).toHaveLength(2)
  vi.advanceTimersByTime(1)
  expect(channels).toHaveLength(3)
})

it('leave stops resubscribing', () => {
  const leave = joinRoom('lobby', me)
  channels[0].statusCb('CLOSED')
  leave()
  vi.advanceTimersByTime(20000)
  expect(channels).toHaveLength(1)
})

it('re-entrant CLOSED from removeChannel causes exactly one reconnect', () => {
  vi.mocked(supabase.removeChannel).mockImplementation(((c: any) => {
    c.statusCb('CLOSED')
  }) as any)
  const leave = joinRoom('lobby', me)
  channels[0].statusCb('CLOSED')
  vi.advanceTimersByTime(1000)
  expect(channels).toHaveLength(2)
  vi.advanceTimersByTime(30000)
  expect(channels).toHaveLength(2)
  leave()
  vi.mocked(supabase.removeChannel).mockReset()
})

it('CLOSED after leave() schedules no resubscribe', () => {
  const leave = joinRoom('lobby', me)
  channels[0].statusCb('SUBSCRIBED')
  leave()
  channels[0].statusCb('CLOSED')
  vi.advanceTimersByTime(20000)
  expect(channels).toHaveLength(1)
})

it('backoff resets to 1s after SUBSCRIBED', () => {
  joinRoom('lobby', me)
  channels[0].statusCb('CLOSED')
  vi.advanceTimersByTime(1000)
  channels[1].statusCb('CLOSED')
  vi.advanceTimersByTime(2000)
  expect(channels).toHaveLength(3)
  channels[2].statusCb('SUBSCRIBED')
  channels[2].statusCb('CLOSED')
  vi.advanceTimersByTime(1000)
  expect(channels).toHaveLength(4)
})

it('backoff caps at 10s', () => {
  joinRoom('lobby', me)
  for (const d of [1000, 2000, 4000, 10000, 10000]) {
    const n = channels.length
    channels[n - 1].statusCb('CLOSED')
    vi.advanceTimersByTime(d - 1)
    expect(channels).toHaveLength(n)
    vi.advanceTimersByTime(1)
    expect(channels).toHaveLength(n + 1)
  }
})

describe('sanitizePeer pose/drink', () => {
  const known = new Set(['a'])
  const raw = (o: object) => ({ id: 'a', pos: [0, 0], facing: 0, ...o })
  it('pose 허용 값 외는 stand', () => {
    expect(sanitizePeer(raw({ pose: 'fly' }), known, ['basic'])!.pose).toBe('stand')
    expect(sanitizePeer(raw({ pose: 'kneel' }), known, ['basic'])!.pose).toBe('kneel')
    expect(sanitizePeer(raw({ pose: 'kneel' }), known, ['basic'])!.seated).toBe(true)
  })
  it('drink 허용 값 외는 null', () => {
    expect(sanitizePeer(raw({ drink: 'beer' }), known, ['basic'])!.drink).toBeNull()
    expect(sanitizePeer(raw({ drink: 'latte' }), known, ['basic'])!.drink).toBe('latte')
  })
})
