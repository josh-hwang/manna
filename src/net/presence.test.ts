import { afterEach, beforeEach, expect, it, vi } from 'vitest'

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
import { interpolate, joinRoom, usePeers, type PeerState } from './presence'

const P = (o: Partial<PeerState> = {}): PeerState => ({
  id: 'a', nickname: 'A', outfitId: 'basic', pos: [0, 0], facing: 0, t: 0, badges: '', seated: false, ...o,
})
const me = () => P({ id: 'me', nickname: 'Me' })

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

it('subscribes to room:{id}, tracks presence, broadcasts move every 200ms', () => {
  const leave = joinRoom('lobby', me)
  const ch = channels[0]
  expect(ch.name).toBe('room:lobby')
  ch.statusCb('SUBSCRIBED')
  expect(ch.track).toHaveBeenCalledWith({ id: 'me', nickname: 'Me', outfitId: 'basic', badges: '' })
  vi.advanceTimersByTime(650)
  expect(ch.send).toHaveBeenCalledTimes(3)
  expect(ch.send.mock.calls[0][0]).toMatchObject({ type: 'broadcast', event: 'move' })
  leave()
  expect(ch.unsubscribe).toHaveBeenCalled()
})

it('move broadcasts add peers but never myself', () => {
  joinRoom('lobby', me)
  const ch = channels[0]
  ch.statusCb('SUBSCRIBED')
  ch.broadcast.move({ payload: P({ id: 'x', pos: [1, 1] }) })
  ch.broadcast.move({ payload: P({ id: 'me' }) })
  expect(Object.keys(usePeers.getState().peers)).toEqual(['x'])
  expect(usePeers.getState().peers.x.t).toBe(100000) // 수신 시각으로 다시 찍힘
})

it('presence leave removes that peer', () => {
  joinRoom('lobby', me)
  const ch = channels[0]
  ch.statusCb('SUBSCRIBED')
  ch.broadcast.move({ payload: P({ id: 'x' }) })
  ch.presence.leave({ key: 'x', leftPresences: [] })
  expect(usePeers.getState().peers.x).toBeUndefined()
})

it('drops peers silent for 15s', () => {
  joinRoom('lobby', me)
  channels[0].statusCb('SUBSCRIBED')
  channels[0].broadcast.move({ payload: P({ id: 'x' }) })
  vi.advanceTimersByTime(16000)
  expect(usePeers.getState().peers.x).toBeUndefined()
})

it.each(['CHANNEL_ERROR', 'CLOSED', 'TIMED_OUT'])('%s clears peers and resubscribes with backoff', (status) => {
  joinRoom('lobby', me)
  channels[0].statusCb('SUBSCRIBED')
  channels[0].broadcast.move({ payload: P({ id: 'x' }) })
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
