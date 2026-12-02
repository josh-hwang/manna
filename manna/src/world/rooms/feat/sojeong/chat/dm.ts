/**
 * 1:1 대화 (소정 작업, 사용자 요청: 사람에게 다가가면 둘이 대화하는 채팅창 + 같이 QT하기).
 * 사람마다 받는 채널 `inbox:<내 id>` 하나를 듣고, 보낼 때는 상대의 받는 채널로 방송한다 (Supabase realtime broadcast).
 * 받은 메시지는 믿지 않고 정리(sanitizeDm)한다. 미리보기(서버 없음)에서는 내 화면에만 쌓인다.
 */
import { create } from 'zustand'
import { supabase } from '../../../../../lib/supabase'

export const DM_MAX = 300
export type DmKind = 'text' | 'qt'
export interface DmMsg { id: string; from: string; nickname: string; kind: DmKind; text: string; t: number; mine: boolean }
export interface DmPartner { id: string; nickname: string }

/** 받은 페이로드 정리 — 버릴 메시지면 null. from 은 문자열, 글은 DM_MAX 자, kind 는 text/qt 만 */
export function sanitizeDm(raw: unknown, myId: string): Omit<DmMsg, 'mine'> | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  if (typeof r.from !== 'string' || !r.from || r.from === myId) return null
  if (r.to !== myId) return null
  if (typeof r.text !== 'string') return null
  const text = Array.from(r.text.trim()).slice(0, DM_MAX).join('')
  if (!text) return null
  const kind: DmKind = r.kind === 'qt' ? 'qt' : 'text'
  const nickname = typeof r.nickname === 'string' ? Array.from(r.nickname).slice(0, 12).join('') : ''
  const id = typeof r.id === 'string' ? r.id.slice(0, 40) : `${r.from}-${Date.now()}`
  return { id, from: r.from, nickname: nickname || '만나 친구', kind, text, t: Date.now() }
}

interface DmState {
  partner: DmPartner | null
  threads: Record<string, DmMsg[]>
  unread: Record<string, number>
  names: Record<string, string>
  open(p: DmPartner): void
  close(): void
  receive(m: Omit<DmMsg, 'mine'>): void
  push(partnerId: string, m: DmMsg): void
}

export const useDm = create<DmState>((set) => ({
  partner: null,
  threads: {},
  unread: {},
  names: {},
  open(p) {
    set((s) => ({ partner: p, unread: { ...s.unread, [p.id]: 0 }, names: { ...s.names, [p.id]: p.nickname } }))
  },
  close() {
    set({ partner: null })
  },
  receive(m) {
    set((s) => {
      const list = s.threads[m.from] ?? []
      if (list.some((x) => x.id === m.id)) return s
      const reading = s.partner?.id === m.from
      return {
        threads: { ...s.threads, [m.from]: [...list, { ...m, mine: false }].slice(-100) },
        unread: reading ? s.unread : { ...s.unread, [m.from]: (s.unread[m.from] ?? 0) + 1 },
        names: { ...s.names, [m.from]: m.nickname },
      }
    })
  },
  push(partnerId, m) {
    set((s) => ({ threads: { ...s.threads, [partnerId]: [...(s.threads[partnerId] ?? []), m].slice(-100) } }))
  },
}))

type Channel = ReturnType<typeof supabase.channel>
const outbox = new Map<string, { ch: Channel; ready: Promise<void> }>()

/** 내 받는 채널 듣기 시작. 반환값 = 그만 듣기 */
export function listenInbox(myId: string, onMessage: (m: Omit<DmMsg, 'mine'>) => void): () => void {
  if (!myId) return () => {}
  const ch = supabase.channel(`inbox:${myId}`)
  ch.on('broadcast', { event: 'dm' }, ({ payload }: { payload: unknown }) => {
    const m = sanitizeDm(payload, myId)
    if (m) onMessage(m)
  })
  ch.subscribe()
  return () => {
    void supabase.removeChannel(ch)
  }
}

function channelTo(id: string) {
  let o = outbox.get(id)
  if (!o) {
    const ch = supabase.channel(`inbox:${id}`)
    const ready = new Promise<void>((res) => ch.subscribe((st: string) => st === 'SUBSCRIBED' && res()))
    o = { ch, ready }
    outbox.set(id, o)
  }
  return o
}

/** 보내기: 내 화면에 먼저 쌓고, 서버가 있으면 상대에게 방송 */
export async function sendDm(me: DmPartner, to: DmPartner, kind: DmKind, text: string, preview: boolean): Promise<void> {
  const body = Array.from(text.trim()).slice(0, DM_MAX).join('')
  if (!body) return
  const id = `${me.id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
  useDm.getState().push(to.id, { id, from: me.id, nickname: me.nickname, kind, text: body, t: Date.now(), mine: true })
  if (preview || !me.id) return
  const o = channelTo(to.id)
  await o.ready
  await o.ch.send({ type: 'broadcast', event: 'dm', payload: { id, from: me.id, to: to.id, nickname: me.nickname, kind, text: body } })
}
