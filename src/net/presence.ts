import { create } from 'zustand'
import type { RoomId } from '../config/church'
import { supabase } from '../lib/supabase'

export interface PeerState {
  id: string
  nickname: string
  outfitId: string
  pos: [number, number]
  facing: number
  /** 받은 쪽 시계로 다시 찍는다 (보낸 쪽 시계 오차 무시) */
  t: number
  /** Task 9: 👑/🙏 */
  badges: string
  seated: boolean
}

export const BROADCAST_MS = 200
export const GHOST_MS = 15000
const BACKOFF = [1000, 2000, 4000, 10000]

/** prev → next 를 now 시점에서 선형 보간. now가 next.t 이후면 next 좌표로 고정 */
export function interpolate(prev: PeerState, next: PeerState, now: number): [number, number] {
  const span = next.t - prev.t
  if (span <= 0) return [next.pos[0], next.pos[1]]
  const a = Math.min(1, Math.max(0, (now - prev.t) / span))
  return [prev.pos[0] + (next.pos[0] - prev.pos[0]) * a, prev.pos[1] + (next.pos[1] - prev.pos[1]) * a]
}

interface PeersState {
  peers: Record<string, PeerState>
  /** 보간용 직전 상태 */
  prevs: Record<string, PeerState>
  /** 마지막으로 위치가 바뀐 시각 (walking 판정) */
  movedAt: Record<string, number>
  upsert(p: PeerState): void
  remove(id: string): void
  clear(): void
}

export const usePeers = create<PeersState>((set) => ({
  peers: {},
  prevs: {},
  movedAt: {},
  upsert(p) {
    set((s) => {
      const old = s.peers[p.id]
      const moved = !old || old.pos[0] !== p.pos[0] || old.pos[1] !== p.pos[1]
      return {
        peers: { ...s.peers, [p.id]: p },
        prevs: { ...s.prevs, [p.id]: old ?? p },
        movedAt: moved && old ? { ...s.movedAt, [p.id]: p.t } : s.movedAt,
      }
    })
  },
  remove(id) {
    set((s) => {
      const { [id]: _a, ...peers } = s.peers
      const { [id]: _b, ...prevs } = s.prevs
      const { [id]: _c, ...movedAt } = s.movedAt
      return { peers, prevs, movedAt }
    })
  },
  clear() {
    set({ peers: {}, prevs: {}, movedAt: {} })
  },
}))

/** 방 채널 입장. 반환값 = leave. */
export function joinRoom(roomId: RoomId, me: () => PeerState): () => void {
  let stopped = false
  let channel: ReturnType<typeof supabase.channel> | null = null
  let ready = false
  let attempt = 0
  let retryTimer: ReturnType<typeof setTimeout> | undefined

  const myId = () => me().id

  function connect() {
    const ch = supabase.channel(`room:${roomId}`, { config: { presence: { key: myId() } } })
    channel = ch
    ch.on('presence', { event: 'leave' }, ({ key }: { key: string }) => {
      if (key && key !== myId()) usePeers.getState().remove(key)
    })
    ch.on('presence', { event: 'join' }, ({ newPresences }: { newPresences?: any[] }) => {
      // 위치는 move 방송으로만 알 수 있다 — 이미 보이는 사람의 겉모습만 갱신
      for (const p of newPresences ?? []) {
        const cur = usePeers.getState().peers[p.id]
        if (cur && p.id !== myId()) usePeers.getState().upsert({ ...cur, nickname: p.nickname, outfitId: p.outfitId, badges: p.badges ?? '' })
      }
    })
    ch.on('broadcast', { event: 'move' }, ({ payload }: { payload: PeerState }) => {
      if (!payload || payload.id === myId()) return
      usePeers.getState().upsert({ ...payload, t: Date.now() })
    })
    ch.subscribe((status: string) => {
      if (stopped || channel !== ch) return
      if (status === 'SUBSCRIBED') {
        ready = true
        attempt = 0
        const m = me()
        void ch.track({ id: m.id, nickname: m.nickname, outfitId: m.outfitId, badges: m.badges })
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        ready = false
        usePeers.getState().clear()
        // removeChannel이 CLOSED 콜백을 동기로 다시 부를 수 있으니 먼저 분리한다
        channel = null
        void supabase.removeChannel(ch)
        const delay = BACKOFF[Math.min(attempt, BACKOFF.length - 1)]
        attempt++
        clearTimeout(retryTimer)
        retryTimer = setTimeout(() => !stopped && connect(), delay)
      }
    })
  }

  connect()

  const sender = setInterval(() => {
    if (!ready || !channel) return
    void channel.send({ type: 'broadcast', event: 'move', payload: me() })
  }, BROADCAST_MS)

  const ghost = setInterval(() => {
    const now = Date.now()
    const { peers, remove } = usePeers.getState()
    for (const p of Object.values(peers)) if (now - p.t > GHOST_MS) remove(p.id)
  }, 1000)

  return () => {
    stopped = true
    clearInterval(sender)
    clearInterval(ghost)
    clearTimeout(retryTimer)
    if (channel) {
      void channel.unsubscribe()
      void supabase.removeChannel(channel)
    }
    channel = null
    usePeers.getState().clear()
  }
}
