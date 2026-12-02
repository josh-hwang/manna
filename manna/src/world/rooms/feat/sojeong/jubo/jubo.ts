/**
 * 1F 사랑홀 로비 정문 앞 주보 테이블에서 주보 받기 (소정 작업, 사용자 요청 '실제 사랑홀 앞에서 주보도 받을 수 있도록').
 * 받은 주보는 이번 세션 동안 화면 위 [📄 주보] 로 어디서든 다시 펼쳐 본다. 순수 데이터·상태 (three 없음).
 */
import { create } from 'zustand'
import { INFO_TABLES, INFO_TABLE } from '../../../lobby/layout'

/** 주보 받는 자리: 정문 양옆 하얀 주보 테이블 앞(서쪽, 로비 쪽) */
export const JUBO_SPOTS: [number, number][] = INFO_TABLES.map(([x, z]): [number, number] => [x - INFO_TABLE.d / 2 - 1.0, z])
/** 테이블 뒤(사랑홀 쪽)에 서서 주보를 나눠 주는 안내위원 */
export const USHERS: [number, number][] = INFO_TABLES.map(([x, z]): [number, number] => [x + INFO_TABLE.d / 2 + 0.55, z])

/** 이번(다가오는) 주일 날짜 — Asia/Seoul 기준 'YYYY년 M월 D일' */
export function sundayLabel(now = new Date()): string {
  const seoul = new Date(now.getTime() + (now.getTimezoneOffset() + 540) * 60000)
  const d = new Date(seoul)
  d.setDate(seoul.getDate() + ((7 - seoul.getDay()) % 7))
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`
}

interface JuboState {
  has: boolean
  open: boolean
  note: string
  receive(): void
  show(): void
  hide(): void
  setNote(n: string): void
}
export const useJubo = create<JuboState>((set) => ({
  has: false,
  open: false,
  note: '',
  receive: () => set({ has: true, open: true }),
  show: () => set({ open: true }),
  hide: () => set({ open: false }),
  setNote: (note) => set({ note: note.slice(0, 300) }),
}))
