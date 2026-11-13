import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../lib/supabase', () => ({
  supabase: { rpc: vi.fn(), from: vi.fn(), auth: {} },
}))

import { supabase } from '../lib/supabase'
import { useProfile, validateNickname } from './profile'

const base = {
  id: 'u1', nickname: '만나', talents: 5, lifetime_talents: 5,
  attendance_count: 0, prayer_count: 0, equipped_outfit: 'basic',
}
const rpc = supabase.rpc as unknown as ReturnType<typeof vi.fn>

beforeEach(() => {
  rpc.mockReset()
  useProfile.setState({ profile: null, owned: [], outfits: [] })
})

describe('validateNickname', () => {
  it('rejects too short', () => expect(validateNickname('a')).toBeTruthy())
  it('accepts valid', () => expect(validateNickname('만나')).toBeNull())
  it('rejects 13 chars', () => expect(validateNickname('가'.repeat(13))).toBeTruthy())
  it('accepts 12 chars', () => expect(validateNickname('가'.repeat(12))).toBeNull())
  it('rejects whitespace only', () => expect(validateNickname('   ')).toBeTruthy())
})

describe('applyRpc', () => {
  it('replaces profile on success', async () => {
    rpc.mockResolvedValue({ data: { ...base, talents: 9 }, error: null })
    const p = await useProfile.getState().applyRpc('complete_prayer')
    expect(p.talents).toBe(9)
    expect(useProfile.getState().profile?.talents).toBe(9)
  })
  it('appends outfit after buy_outfit', async () => {
    rpc.mockResolvedValue({ data: base, error: null })
    await useProfile.getState().applyRpc('buy_outfit', { p_outfit_id: 'white_robe' })
    expect(useProfile.getState().owned).toContain('white_robe')
  })
  it.each([
    ['insufficient', '달란트가 부족해요'],
    ['not_eligible', '아직 10분이 지나지 않았어요'],
    ['daily_limit', '오늘 기도는 3번까지예요'],
    ['already_owned', '이미 가진 의복이에요'],
    ['not_owned', '먼저 구매해 주세요'],
    ['not_authenticated', '다시 접속해 주세요'],
    ['unknown_outfit', '없는 의복이에요'],
    ['not_live', '지금은 실시간 예배 시간이 아니에요'],
    ['weird', '잠시 후 다시 시도해 주세요'],
  ])('maps %s', async (code, msg) => {
    rpc.mockResolvedValue({ data: null, error: { message: code } })
    await expect(useProfile.getState().applyRpc('x')).rejects.toThrow(msg)
  })
})
