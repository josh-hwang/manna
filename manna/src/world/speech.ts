/**
 * 머리 위 말풍선: 같은 방 사람 모두에게 보이는 짧은 말. 방 채널(net/presence)의 내 상태에 얹어 보낸다.
 * 받은 말은 믿지 않고 정리한다(sanitizeSay). 서버에 저장하지 않고 SAY_MS 뒤 사라진다.
 */
import { create } from 'zustand'

export const SAY_MAX = 60
export const SAY_MS = 7000
/** 연달아 보내기 막기 */
export const SAY_GAP = 800
export interface Say { id: string; text: string }

/** 줄바꿈·제어문자와 글 방향을 뒤집는 문자 (이모지 결합 문자 ZWJ 는 남긴다) */
const CONTROL = /[\p{Cc}‪-‮⁦-⁩]+/gu
export const cleanSay = (s: string) => Array.from(s.replace(CONTROL, ' ').trim()).slice(0, SAY_MAX).join('')

export function sanitizeSay(raw: unknown): Say | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  if (typeof r.id !== 'string' || !r.id || typeof r.text !== 'string') return null
  const text = cleanSay(r.text)
  return text ? { id: r.id.slice(0, 40), text } : null
}

interface SpeechState {
  /** 내 말 (없으면 null) */
  mine: Say | null
  /** 서 있는 사람(npc)의 말 */
  npc: Record<string, Say>
  sentAt: number
  /** 보냈으면 true (빈 글 · 너무 빠르면 false) */
  say(text: string): boolean
  npcSay(id: string, text: string): void
  clear(): void
}
let seq = 0
export const useSpeech = create<SpeechState>((set, get) => ({
  mine: null,
  npc: {},
  sentAt: -Infinity,
  say(raw) {
    const text = cleanSay(raw), now = Date.now()
    if (!text || now - get().sentAt < SAY_GAP) return false
    const mine = { id: `${now}-${++seq}`, text }
    set({ mine, sentAt: now })
    setTimeout(() => { if (get().mine?.id === mine.id) set({ mine: null }) }, SAY_MS)
    return true
  },
  npcSay(id, text) {
    const s = { id: `${Date.now()}-${++seq}`, text }
    set((st) => ({ npc: { ...st.npc, [id]: s } }))
    setTimeout(() => {
      if (get().npc[id]?.id !== s.id) return
      const npc = { ...get().npc }
      delete npc[id]
      set({ npc })
    }, SAY_MS)
  },
  clear() {
    set({ mine: null, npc: {} })
  },
}))

/** 말을 들을 만큼 가까운(r m) 사람 가운데 가장 가까운 한 명 */
export function nearest<T extends { x: number; z: number }>(list: T[], [x, z]: [number, number], r = 5): T | undefined {
  const d = (n: T) => Math.hypot(n.x - x, n.z - z)
  return list.filter((n) => d(n) <= r).sort((a, b) => d(a) - d(b))[0]
}
