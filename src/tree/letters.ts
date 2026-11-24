/**
 * 1F 사랑홀 로비 크리스마스트리 편지: 누구나 편지를 써서 트리에 걸고, 걸린 편지를 모두 읽는다.
 * 서버: tree_letters (읽기 모두) + hang_tree_letter RPC (공백 정리, 1..200자, 하루 5통).
 * 미리보기(Supabase 없음): 이 브라우저에만 남는다 (localStorage, 실패해도 메모리로 동작).
 */
import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import { isPreview } from '../state/previewData'
import { useProfile } from '../state/profile'
import { PALETTE } from '../world/palette'

export const LETTER_MAX = 200
export const DAILY_LETTERS = 5
/** 트리에 걸어 보이는 편지 수 상한 (가장 최근 순) */
export const SHOW_MAX = 120
export const LETTER_COLORS = [PALETTE.letterRed, PALETTE.letterGold, PALETTE.letterGreen, PALETTE.letterBlue, PALETTE.letterWhite] as const

export interface TreeLetter {
  id: number
  nickname: string
  body: string
  color: number
  created_at: string
}

const ERR: Record<string, string> = {
  empty_letter: `편지를 1~${LETTER_MAX}자로 적어 주세요`,
  letter_limit: `편지는 하루 ${DAILY_LETTERS}통까지 걸 수 있어요`,
  bad_color: '봉투 색을 골라 주세요',
  no_nickname: '닉네임을 먼저 정해 주세요',
  not_signed_in: '다시 접속해 주세요',
}
export const letterError = (m?: string) => Object.entries(ERR).find(([k]) => m?.includes(k))?.[1] ?? '잠시 후 다시 시도해 주세요'

/** 코드 포인트 기준 글자 수 (서버 char_length 와 같게) */
export const chars = (s: string) => [...s].length
export const tidy = (s: string) => s.replace(/^\s+|\s+$/g, '')

/** 처음부터 트리에 걸려 있는 편지들 (모두에게 보인다, 실제 편지 뒤에 붙는다) */
export const SAMPLE_LETTERS: TreeLetter[] = (
  [
    ['온누리 청년부', '메리 크리스마스! 올 한 해도 함께해 주셔서 감사해요 🎄', 0],
    ['새가족부', '처음 온 교회인데 따뜻하게 맞아 주셔서 감사했어요. 기쁜 성탄 보내세요!', 1],
    ['찬양팀', '성탄 찬양으로 함께 예배해요. 주님 오심을 기뻐하며 ✨', 2],
    ['주일학교 선생님', '우리 아이들 모두 건강하게 자라길 기도해요. 사랑해요!', 3],
    ['하은 엄마', '아기 예수님처럼 낮은 곳을 섬기는 우리 가정 되게 해 주세요', 4],
    ['권사님', '모두 평안한 성탄 되시고 새해에도 강건하세요. 축복합니다', 1],
    ['카페 봉사팀', '원형커피숍에서 따뜻한 커피 한 잔 하고 가세요 ☕', 0],
    ['민준', '올해 소망: 매일 QT 하기! 같이 해요 🙏', 2],
    ['성가대', '고요한 밤 거룩한 밤, 성탄 예배에서 만나요', 3],
    ['선교부', '먼 곳에서 성탄을 맞는 선교사님들을 위해 함께 기도해 주세요', 4],
    ['서윤', '할머니 빨리 나으시게 기도해 주세요. 메리 크리스마스!', 0],
    ['청년 1부', '내년에도 사랑홀에서 함께 예배해요. 임마누엘 🌟', 1],
    ['장로님', '빛으로 오신 주님의 은혜가 모든 가정에 넘치길 바랍니다', 2],
    ['지호', '친구랑 처음 교회 왔어요! 트리 너무 예뻐요 🎁', 3],
  ] as const
).map(([nickname, body, color], i) => ({ id: -(i + 1), nickname, body, color, created_at: `2026-11-${String(10 + i).padStart(2, '0')}T10:00:00+09:00` }))
const withSamples = (l: TreeLetter[]) => [...l.filter((x) => !SAMPLE_LETTERS.some((s) => s.id === x.id)), ...SAMPLE_LETTERS]

const KEY = 'manna.treeLetters'
const readLocal = (): TreeLetter[] => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}
const writeLocal = (l: TreeLetter[]) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(l.slice(0, SHOW_MAX)))
  } catch {
    /* 저장 못 해도 이번 화면에서는 보인다 */
  }
}
const today = (iso: string) => new Date(iso).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' })

interface LettersState {
  letters: TreeLetter[]
  open: boolean
  busy: boolean
  load(): Promise<void>
  hang(body: string, color: number): Promise<boolean>
  show(): void
  hide(): void
}

export const useTreeLetters = create<LettersState>((set, get) => ({
  letters: [],
  open: false,
  busy: false,
  show: () => {
    set({ open: true })
    void get().load()
  },
  hide: () => set({ open: false }),
  async load() {
    if (isPreview(import.meta.env)) return set({ letters: withSamples(readLocal()) })
    const { data, error } = await supabase
      .from('tree_letters')
      .select('id, nickname, body, color, created_at')
      .order('created_at', { ascending: false })
      .limit(SHOW_MAX)
    set({ letters: withSamples(!error && data ? (data as TreeLetter[]) : []) })
  },
  async hang(body, color) {
    const text = tidy(body)
    if (chars(text) < 1 || chars(text) > LETTER_MAX) throw new Error(ERR.empty_letter)
    set({ busy: true })
    try {
      if (isPreview(import.meta.env)) {
        const mine = get().letters.filter((l) => l.id < -1000 && today(l.created_at) === today(new Date().toISOString()))
        if (mine.length >= DAILY_LETTERS) throw new Error(ERR.letter_limit)
        const letter: TreeLetter = {
          id: -Date.now(),
          nickname: useProfile.getState().profile?.nickname ?? '손님',
          body: text,
          color,
          created_at: new Date().toISOString(),
        }
        const letters = [letter, ...get().letters]
        writeLocal(letters.filter((l) => l.id < -1000))
        set({ letters })
        return true
      }
      const { data, error } = await supabase.rpc('hang_tree_letter', { p_body: text, p_color: color })
      if (error || !data) throw new Error(letterError(error?.message))
      set({ letters: [data as TreeLetter, ...get().letters] })
      return true
    } finally {
      set({ busy: false })
    }
  },
}))
