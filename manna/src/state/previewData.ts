import { useProfile, type Outfit, type Profile } from './profile'
import { useWardrobe } from './wardrobe'

/** supabase/migrations 시드와 같은 값 (R9: Supabase 없이 미리보기) */
export const PREVIEW_OUTFITS: Outfit[] = [
  { id: 'basic', name: '기본 옷', price: 0, body_color: '#8fa3b8', accent_color: '#5b6f84' },
  { id: 'white_robe', name: '흰 세마포', price: 30, body_color: '#f5f3ee', accent_color: '#c9b98f' },
  { id: 'choir_gown', name: '성가대 가운', price: 80, body_color: '#5a2a6e', accent_color: '#e3c76b' },
  { id: 'shepherd', name: '목자 옷', price: 150, body_color: '#8b6a45', accent_color: '#3f6b3a' },
  { id: 'golden_robe', name: '황금 예복', price: 500, body_color: '#e2b33c', accent_color: '#fff4c2' },
]

export const PREVIEW_PROFILE: Profile = {
  id: 'preview',
  nickname: '손님',
  talents: 0,
  lifetime_talents: 0,
  attendance_count: 0,
  prayer_count: 0,
  qt_count: 0,
  equipped_outfit: 'basic',
}

type Env = { VITE_SUPABASE_URL?: string; [k: string]: unknown }

export function isPreview(env: Env): boolean {
  return !env.VITE_SUPABASE_URL
}

/** 앱 시작: Supabase 설정이 없으면 로컬 손님 프로필, 있으면 익명 로그인 후 프로필 로드 */
export function boot(env: Env = import.meta.env): Promise<void> {
  if (isPreview(env)) {
    useProfile.setState({
      profile: { ...PREVIEW_PROFILE },
      owned: ['basic'],
      outfits: PREVIEW_OUTFITS.map((o) => ({ ...o })),
      isMentor: false,
      previewMode: true,
    })
    useWardrobe.getState().hydrate('preview')
    return Promise.resolve()
  }
  return useProfile.getState().load()
}
