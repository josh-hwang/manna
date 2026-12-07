import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import { sanitizeCustom, type EquippedCustom } from '../world/avatar/wardrobe'
import { useWardrobe } from './wardrobe'

export interface Profile {
  id: string
  nickname: string | null
  talents: number
  lifetime_talents: number
  attendance_count: number
  prayer_count: number
  qt_count: number
  equipped_outfit: string
  avatar_custom?: EquippedCustom
}

export interface Outfit {
  id: string
  name: string
  price: number
  body_color: string
  accent_color: string
}

interface ProfileState {
  profile: Profile | null
  owned: string[]
  outfits: Outfit[]
  /** 양육자(mentors 표에 내 행이 있음). 미리보기는 항상 false */
  isMentor: boolean
  /** Supabase 미연결 미리보기 모드 (로컬 달란트/의상 테스트 허용) */
  previewMode: boolean
  load(): Promise<void>
  setNickname(n: string): Promise<void>
  applyRpc(name: string, args?: object): Promise<Profile>
}

export const ERRORS: Record<string, string> = {
  already_claimed: '이미 출석했어요',
  not_eligible: '아직 10분이 지나지 않았어요',
  daily_limit: '오늘 기도는 3번까지예요',
  insufficient: '달란트가 부족해요',
  already_owned: '이미 가진 의복이에요',
  not_owned: '먼저 구매해 주세요',
  not_authenticated: '다시 접속해 주세요',
  unknown_outfit: '없는 의복이에요',
  not_live: '지금은 실시간 예배 시간이 아니에요',
  empty_note: '묵상 한 줄을 적어 주세요',
  already_done: '오늘 QT는 이미 마쳤어요',
  not_mentor: '양육자로 등록된 분만 열 수 있어요',
  already_open: '이미 다른 테이블을 열었어요',
  table_busy: '다른 양육자가 쓰고 있는 테이블이에요',
  // 서버는 틀린 코드를 예외가 아니라 결과로 알린다(실패 기록이 롤백되지 않게):
  // redeem_mentor_code → false, join_mentoring → 빈 결과. 그때 이 문구를 쓴다.
  invalid_code: '코드가 맞지 않아요',
  too_many_attempts: '잠시 후 다시 시도해 주세요 (10분)',
  own_table: '내가 연 테이블이에요',
  table_full: '이미 다른 분이 앉아 있어요',
  no_session: '양육 중일 때만 저장할 수 있어요',
}
const FALLBACK = '잠시 후 다시 시도해 주세요'

/** 서버 오류 코드 → 한국어 문구 (프로필을 돌려주지 않는 RPC에서도 쓴다) */
export function toMessage(err: { message?: string } | null | undefined): string {
  const text = err?.message ?? ''
  for (const code of Object.keys(ERRORS)) {
    if (text.includes(code)) return ERRORS[code]
  }
  return FALLBACK
}

export function validateNickname(n: string): string | null {
  const t = n.trim()
  if (t.length < 2) return '닉네임은 2자 이상이어야 해요'
  if (t.length > 12) return '닉네임은 12자 이하여야 해요'
  return null
}

let inflight: Promise<void> | null = null

async function doLoad(): Promise<void> {
  let { data: sessionData } = await supabase.auth.getSession()
  if (!sessionData.session) {
    const { error } = await supabase.auth.signInAnonymously()
    if (error) throw new Error(FALLBACK)
    sessionData = (await supabase.auth.getSession()).data
  }
  const uid = sessionData.session?.user.id
  if (!uid) throw new Error(FALLBACK)

  const [p, o, c, m] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', uid).single(),
    supabase.from('owned_outfits').select('outfit_id').eq('user_id', uid),
    supabase.from('outfits').select('*').order('price'),
    // RLS: 본인 행만 보인다. 실패해도 앱은 뜨고 양육자 기능만 숨는다
    supabase.from('mentors').select('user_id').eq('user_id', uid).maybeSingle(),
  ])
  if (p.error || !p.data || o.error || c.error) throw new Error(FALLBACK)
  const loadedProfile = p.data as Profile
  useProfile.setState({
    profile: loadedProfile,
    owned: (o.data ?? []).map((r: { outfit_id: string }) => r.outfit_id),
    outfits: (c.data ?? []) as Outfit[],
    isMentor: !m.error && !!m.data,
    previewMode: false,
  })
  useWardrobe.getState().hydrate(loadedProfile.id)
  const dbCustom = sanitizeCustom(loadedProfile.avatar_custom)
  if (dbCustom) useWardrobe.setState({ equipped: dbCustom })
}

export const useProfile = create<ProfileState>((set, get) => ({
  profile: null,
  owned: [],
  outfits: [],
  isMentor: false,
  previewMode: false,

  load() {
    if (!inflight) {
      inflight = doLoad().finally(() => {
        inflight = null
      })
    }
    return inflight
  },

  async setNickname(n) {
    const msg = validateNickname(n)
    if (msg) throw new Error(msg)
    const id = get().profile?.id
    if (!id) throw new Error(ERRORS.not_authenticated)
    const { data, error } = await supabase
      .from('profiles')
      .update({ nickname: n.trim() })
      .eq('id', id)
      .select()
      .single()
    if (error || !data) throw new Error(FALLBACK)
    set({ profile: data as Profile })
  },

  async applyRpc(name, args) {
    if (get().previewMode && (name === 'buy_outfit' || name === 'equip_outfit')) {
      const id = (args as { p_outfit_id?: string } | undefined)?.p_outfit_id
      const profile = get().profile
      const outfit = get().outfits.find((o) => o.id === id)
      if (!profile || !id || !outfit) throw new Error(ERRORS.unknown_outfit)
      const owned = get().owned
      if (name === 'buy_outfit') {
        if (owned.includes(id)) throw new Error(ERRORS.already_owned)
        if (profile.talents < outfit.price) throw new Error(ERRORS.insufficient)
        const nextProfile = { ...profile, talents: profile.talents - outfit.price, equipped_outfit: id }
        set({ profile: nextProfile, owned: [...owned, id] })
        return nextProfile
      }
      if (outfit.price > 0 && !owned.includes(id)) throw new Error(ERRORS.not_owned)
      const nextProfile = { ...profile, equipped_outfit: id }
      set({ profile: nextProfile })
      return nextProfile
    }
    const { data, error } = await supabase.rpc(name, args)
    if (error || !data) throw new Error(toMessage(error))
    const profile = data as Profile
    const patch: Partial<ProfileState> = { profile }
    if (name === 'buy_outfit') {
      const id = (args as { p_outfit_id?: string } | undefined)?.p_outfit_id
      const owned = get().owned
      if (id && !owned.includes(id)) patch.owned = [...owned, id]
    }
    set(patch)
    return profile
  },
}))
