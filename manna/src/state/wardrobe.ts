import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import { isPreview } from './previewData'
import { useProfile } from './profile'
import {
  BAG_ITEMS, EXTRA_OUTFITS, HAIR_COLORS, HAIR_STYLES, HAND_ITEMS, HEAD_ITEMS,
  sanitizeCustom, type EquippedCustom,
} from '../world/avatar/wardrobe'

/** 모든 무료(price === 0) 커스텀 아이템 ID 목록 */
export const FREE_WARDROBE_IDS: string[] = [
  ...EXTRA_OUTFITS,
  ...HAIR_STYLES,
  ...HAIR_COLORS.map((c) => ({ id: `haircol:${c.id}`, price: c.price })),
  ...HAND_ITEMS.map((i) => ({ id: `hand:${i.id}`, price: i.price })),
  ...BAG_ITEMS.map((i) => ({ id: `bag:${i.id}`, price: i.price })),
  ...HEAD_ITEMS.map((i) => ({ id: `head:${i.id}`, price: i.price })),
]
  .filter((x) => x.price === 0)
  .map((x) => x.id)

const STORAGE_KEY = (uid: string) => `manna:wardrobe:${uid}`

interface StoredWardrobe {
  owned: string[]
  equipped: EquippedCustom
}

function readLocal(uid: string): StoredWardrobe | null {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY(uid))
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<StoredWardrobe>
    return {
      owned: Array.isArray(parsed.owned) ? parsed.owned.filter((x): x is string => typeof x === 'string') : [],
      equipped: sanitizeCustom(parsed.equipped) ?? {},
    }
  } catch {
    return null
  }
}

function writeLocal(uid: string, data: StoredWardrobe): void {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY(uid), JSON.stringify(data))
  } catch {
    // private browsing / jsdom noop
  }
}

interface WardrobeState {
  owned: string[]
  equipped: EquippedCustom
  hydratedFor: string | null
  hydrate(uid: string): void
  isOwned(key: string, price: number): boolean
  equipSlot(patch: Partial<EquippedCustom>): void
  buyCustomItem(key: string, price: number, equipPatch: Partial<EquippedCustom>): Promise<void>
  clearClothesOverride(): void
  reset(): void
}

export const useWardrobe = create<WardrobeState>((set, get) => ({
  owned: [...FREE_WARDROBE_IDS],
  equipped: {},
  hydratedFor: null,

  hydrate(uid) {
    if (get().hydratedFor === uid) return
    const saved = readLocal(uid)
    const owned = Array.from(new Set([...FREE_WARDROBE_IDS, ...(saved?.owned ?? [])]))
    set({ owned, equipped: saved?.equipped ?? {}, hydratedFor: uid })
  },

  isOwned(key, price) {
    return price === 0 || get().owned.includes(key)
  },

  equipSlot(patch) {
    const uid = useProfile.getState().profile?.id ?? 'preview'
    const merged: EquippedCustom = { ...get().equipped, ...patch }
    // 'none' 선택 시 슬롯 키 정리
    if (patch.hand === 'none') delete merged.hand
    if (patch.bag === 'none') delete merged.bag
    if (patch.head === 'none') delete merged.head
    if (patch.mood === 'none') delete merged.mood
    const next = sanitizeCustom(merged) ?? {}
    set({ equipped: next })
    writeLocal(uid, { owned: get().owned, equipped: next })
    // Supabase 연결 상태라면 avatar_custom 컬럼 저장 시도(미적용 DB에서도 조용히 무시)
    if (!useProfile.getState().previewMode && !isPreview(import.meta.env) && uid !== 'preview') {
      try {
        void Promise.resolve(supabase.rpc('save_wardrobe_custom', { p_custom: next })).catch(() => {})
      } catch {
        // ignore unconfigured/offline supabase
      }
    }
  },

  async buyCustomItem(key, price, equipPatch) {
    const pState = useProfile.getState()
    const profile = pState.profile
    if (!profile) throw new Error('다시 접속해 주세요')
    if (get().isOwned(key, price)) {
      get().equipSlot(equipPatch)
      return
    }
    if (profile.talents < price) throw new Error('달란트가 부족해요')

    const nextOwned = [...get().owned, key]
    const merged: EquippedCustom = { ...get().equipped, ...equipPatch }
    if (merged.hand === 'none') delete merged.hand
    if (merged.bag === 'none') delete merged.bag
    if (merged.head === 'none') delete merged.head
    const nextEquipped = sanitizeCustom(merged) ?? {}

    if (!pState.previewMode && !isPreview(import.meta.env) && profile.id !== 'preview') {
      try {
        const { data, error } = await supabase.rpc('buy_wardrobe_item', {
          p_item_id: key,
          p_price: price,
          p_custom: nextEquipped,
        })
        if (!error && data) {
          useProfile.setState({ profile: data })
          set({ owned: nextOwned, equipped: nextEquipped })
          writeLocal(profile.id, { owned: nextOwned, equipped: nextEquipped })
          return
        }
        if (error && error.message?.includes('insufficient')) throw new Error('달란트가 부족해요')
      } catch (e) {
        if (e instanceof Error && e.message === '달란트가 부족해요') throw e
      }
    }

    useProfile.setState({
      profile: { ...profile, talents: Math.max(0, profile.talents - price) },
    })
    set({ owned: nextOwned, equipped: nextEquipped })
    writeLocal(profile.id, { owned: nextOwned, equipped: nextEquipped })
  },

  clearClothesOverride() {
    if (!get().equipped.clothes) return
    const next = { ...get().equipped }
    delete next.clothes
    const clean = sanitizeCustom(next) ?? {}
    const uid = useProfile.getState().profile?.id ?? 'preview'
    set({ equipped: clean })
    writeLocal(uid, { owned: get().owned, equipped: clean })
  },

  reset() {
    set({ owned: [...FREE_WARDROBE_IDS], equipped: {}, hydratedFor: null })
  },
}))
