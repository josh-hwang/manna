import { create } from 'zustand'
import type { RoomId } from '../config/church'
import { supabase } from '../lib/supabase'
import { DRINKS, type DrinkId } from '../cafe/drinks'
import type { Emote } from '../state/player'
import { sanitizeSay, type Say } from '../world/speech'
import { useProfile } from '../state/profile'
import { sanitizeCustom, type EquippedCustom } from '../world/avatar/wardrobe'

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
  /** pose !== 'stand' */
  seated: boolean
  pose: 'stand' | 'sit' | 'kneel'
  drink: DrinkId | null
  emote?: Emote | null
  /** 머리 위 말풍선 */
  say?: Say | null
  /** 추가 커스터마이징 (헤어·손 소품·가방·머리 장식·추가 의복) */
  custom?: EquippedCustom
}

/** 최대 전송 주기 (5Hz). 바뀐 게 있을 때만 이 틱에 보낸다 */
export const BROADCAST_MS = 200
/** 가만히 있을 때도 이만큼마다 한 번 보내 유령 판정(GHOST_MS)을 피한다 */
export const HEARTBEAT_MS = 5000
export const GHOST_MS = 15000
export const NICK_MAX = 12
const POSES = ['stand', 'sit', 'kneel'] as const
const EMOTES = ['amen', 'pray', 'praise', 'shalom'] as const
const BADGES = ['👑', '🙏', '📖']

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

/**
 * 받은 presence/move 페이로드를 믿지 않고 정리한다. 버릴 메시지면 null.
 * - id: 이미 presence로 본 키만 / pos·facing: 유한한 숫자만
 * - nickname 12자 자르기 / badges 👑·🙏·📖만 / outfitId 카탈로그에 없으면 basic
 */
export function sanitizePeer(raw: unknown, knownIds: ReadonlySet<string>, outfitIds: readonly string[]): PeerState | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  if (typeof r.id !== 'string' || !knownIds.has(r.id)) return null
  const pos = r.pos
  if (!Array.isArray(pos) || pos.length < 2 || !finite(pos[0]) || !finite(pos[1])) return null
  if (!finite(r.facing)) return null
  const nickname = typeof r.nickname === 'string' ? Array.from(r.nickname).slice(0, NICK_MAX).join('') : ''
  const b = typeof r.badges === 'string' ? r.badges : ''
  const badges = BADGES.filter((x) => b.includes(x)).join('')
  const outfitId = typeof r.outfitId === 'string' && outfitIds.includes(r.outfitId) ? r.outfitId : 'basic'
  const pose = POSES.find((x) => x === r.pose) ?? 'stand'
  const drink = DRINKS.find((d) => d.id === r.drink)?.id ?? null
  const emote = EMOTES.find((x) => x === r.emote) ?? null
  const say = sanitizeSay(r.say)
  const custom = sanitizeCustom(r.custom)
  return {
    id: r.id, nickname, outfitId, pos: [pos[0], pos[1]], facing: r.facing, t: Date.now(), badges,
    seated: pose !== 'stand', pose, drink, ...(emote ? { emote } : {}), ...(say ? { say } : {}), ...(custom ? { custom } : {}),
  }
}

/** 전송 여부 판단용: 시각(t)을 뺀 내 상태 */
const sendKey = (m: PeerState) => JSON.stringify([m.pos[0], m.pos[1], m.facing, m.pose, m.drink, m.emote ?? null, m.say?.id ?? null, m.outfitId, m.badges, m.nickname, m.custom ?? null])
const outfitIds = () => useProfile.getState().outfits.map((o) => o.id)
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
  /** 이 채널에서 presence로 본 키들. 여기 없는 id의 move는 버린다 */
  const known = new Set<string>()
  let lastKey = ''
  let lastSent = -Infinity

  const myId = () => me().id

  function connect() {
    const ch = supabase.channel(`room:${roomId}`, { config: { presence: { key: myId() } } })
    channel = ch
    ch.on('presence', { event: 'leave' }, ({ key }: { key: string }) => {
      if (!key) return
      known.delete(key)
      if (key !== myId()) usePeers.getState().remove(key)
    })
    ch.on('presence', { event: 'join' }, ({ key, newPresences }: { key?: string; newPresences?: any[] }) => {
      if (key) known.add(key)
      // 위치는 move 방송으로만 알 수 있다 — 이미 보이는 사람의 겉모습만 갱신
      for (const p of newPresences ?? []) {
        const cur = p && usePeers.getState().peers[p.id]
        if (!cur || p.id !== key || p.id === myId()) continue
        const next = sanitizePeer({ ...cur, nickname: p.nickname, outfitId: p.outfitId, badges: p.badges, custom: p.custom }, known, outfitIds())
        if (next) usePeers.getState().upsert({ ...next, t: cur.t })
      }
    })
    ch.on('broadcast', { event: 'move' }, ({ payload }: { payload: unknown }) => {
      const p = sanitizePeer(payload, known, outfitIds())
      if (!p || p.id === myId()) return
      usePeers.getState().upsert(p)
    })
    ch.subscribe((status: string) => {
      if (stopped || channel !== ch) return
      if (status === 'SUBSCRIBED') {
        ready = true
        attempt = 0
        lastKey = '' // 새 채널: 다음 틱에 바로 보낸다
        const m = me()
        void ch.track({ id: m.id, nickname: m.nickname, outfitId: m.outfitId, badges: m.badges, ...(m.custom ? { custom: m.custom } : {}) })
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        ready = false
        known.clear()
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

  // 최대 5Hz: 바뀐 게 있으면 다음 틱에, 없으면 HEARTBEAT_MS마다 한 번
  const sender = setInterval(() => {
    if (!ready || !channel) return
    const m = me()
    const k = sendKey(m)
    const now = Date.now()
    if (k === lastKey && now - lastSent < HEARTBEAT_MS) return
    lastKey = k
    lastSent = now
    void channel.send({ type: 'broadcast', event: 'move', payload: m })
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
