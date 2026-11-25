import { beforeEach, expect, it, vi } from 'vitest'

vi.mock('../lib/supabase', () => ({ supabase: {} }))

import { useProfile } from './profile'
import { boot, isPreview } from './previewData'

beforeEach(() => useProfile.setState({ profile: null, owned: [], outfits: [] }))

it('is preview when VITE_SUPABASE_URL is unset or empty', () => {
  expect(isPreview({})).toBe(true)
  expect(isPreview({ VITE_SUPABASE_URL: '' })).toBe(true)
  expect(isPreview({ VITE_SUPABASE_URL: 'https://x.supabase.co' })).toBe(false)
})

it('boot uses the local guest profile without calling load in preview', async () => {
  const load = vi.fn().mockResolvedValue(undefined)
  useProfile.setState({ load })
  await boot({})
  expect(load).not.toHaveBeenCalled()
  const s = useProfile.getState()
  expect(s.profile).toMatchObject({ id: 'preview', nickname: '손님', equipped_outfit: 'basic' })
  expect(s.outfits.map((o) => o.id)).toEqual(['basic', 'white_robe', 'choir_gown', 'shepherd', 'golden_robe'])
  expect(s.owned).toEqual(['basic'])
})

it('boot calls load when Supabase is configured', async () => {
  const load = vi.fn().mockResolvedValue(undefined)
  useProfile.setState({ load })
  await boot({ VITE_SUPABASE_URL: 'https://x.supabase.co' })
  expect(load).toHaveBeenCalledOnce()
})
