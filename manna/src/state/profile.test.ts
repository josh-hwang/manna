import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../lib/supabase', () => ({
  supabase: {
    rpc: vi.fn(),
    from: vi.fn(),
    auth: { getSession: vi.fn(), signInAnonymously: vi.fn() },
  },
}))

import { supabase } from '../lib/supabase'
import { ERRORS, toMessage, useProfile, validateNickname } from './profile'

const base = {
  id: 'u1', nickname: '만나', talents: 5, lifetime_talents: 5,
  attendance_count: 0, prayer_count: 0, qt_count: 0, equipped_outfit: 'basic',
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
    ['already_claimed', '이미 출석했어요'],
    ['not_owned', '먼저 구매해 주세요'],
    ['not_authenticated', '다시 접속해 주세요'],
    ['unknown_outfit', '없는 의복이에요'],
    ['not_live', '지금은 실시간 예배 시간이 아니에요'],
    ['empty_note', '묵상 한 줄을 적어 주세요'],
    ['already_done', '오늘 QT는 이미 마쳤어요'],
    ['not_mentor', '양육자로 등록된 분만 열 수 있어요'],
    ['already_open', '이미 다른 테이블을 열었어요'],
    ['table_busy', '다른 양육자가 쓰고 있는 테이블이에요'],
    ['invalid_code', '코드가 맞지 않아요'],
    ['too_many_attempts', '잠시 후 다시 시도해 주세요 (10분)'],
    ['own_table', '내가 연 테이블이에요'],
    ['table_full', '이미 다른 분이 앉아 있어요'],
    ['no_session', '양육 중일 때만 저장할 수 있어요'],
    ['weird', '잠시 후 다시 시도해 주세요'],
  ])('maps %s', async (code, msg) => {
    rpc.mockResolvedValue({ data: null, error: { message: code } })
    await expect(useProfile.getState().applyRpc('x')).rejects.toThrow(msg)
  })
})

describe('load', () => {
  const auth = supabase.auth as unknown as {
    getSession: ReturnType<typeof vi.fn>
    signInAnonymously: ReturnType<typeof vi.fn>
  }
  const from = supabase.from as unknown as ReturnType<typeof vi.fn>
  const session = { data: { session: { user: { id: 'u1' } } } }
  const noSession = { data: { session: null } }

  function mockTables(opts: { ownedError?: boolean; mentor?: boolean | 'error' } = {}) {
    from.mockImplementation((t: string) => {
      if (t === 'mentors')
        return {
          select: () => ({
            eq: (_k: string, v: string) => ({
              maybeSingle: async () =>
                opts.mentor === 'error'
                  ? { data: null, error: { message: 'x' } }
                  : { data: opts.mentor ? { user_id: v } : null, error: null },
            }),
          }),
        }
      if (t === 'profiles')
        return { select: () => ({ eq: () => ({ single: async () => ({ data: base, error: null }) }) }) }
      if (t === 'owned_outfits')
        return {
          select: () => ({
            eq: async () =>
              opts.ownedError
                ? { data: null, error: { message: 'x' } }
                : { data: [{ outfit_id: 'basic' }], error: null },
          }),
        }
      return {
        select: () => ({
          order: async () => ({
            data: [{ id: 'basic', name: '기본 옷', price: 0, body_color: '#1', accent_color: '#2' }],
            error: null,
          }),
        }),
      }
    })
  }

  beforeEach(() => {
    auth.getSession.mockReset()
    auth.signInAnonymously.mockReset()
    from.mockReset()
  })

  it('reuses an existing session', async () => {
    auth.getSession.mockResolvedValue(session)
    mockTables()
    await useProfile.getState().load()
    expect(auth.signInAnonymously).not.toHaveBeenCalled()
  })

  it('signs in anonymously without a session', async () => {
    auth.getSession.mockResolvedValueOnce(noSession).mockResolvedValue(session)
    auth.signInAnonymously.mockResolvedValue({ error: null })
    mockTables()
    await useProfile.getState().load()
    expect(auth.signInAnonymously).toHaveBeenCalledTimes(1)
  })

  it('populates profile, owned and outfits', async () => {
    auth.getSession.mockResolvedValue(session)
    mockTables()
    await useProfile.getState().load()
    const s = useProfile.getState()
    expect(s.profile?.id).toBe('u1')
    expect(s.owned).toEqual(['basic'])
    expect(s.outfits).toHaveLength(1)
  })

  it('isMentor from my own mentors row (missing or error → false)', async () => {
    auth.getSession.mockResolvedValue(session)
    mockTables({ mentor: true })
    await useProfile.getState().load()
    expect(useProfile.getState().isMentor).toBe(true)
    mockTables()
    await useProfile.getState().load()
    expect(useProfile.getState().isMentor).toBe(false)
    mockTables({ mentor: 'error' })
    await useProfile.getState().load()
    expect(useProfile.getState().profile?.id).toBe('u1')
    expect(useProfile.getState().isMentor).toBe(false)
  })

  it('dedupes concurrent loads', async () => {
    let signedIn = false
    auth.getSession.mockImplementation(async () => (signedIn ? session : noSession))
    auth.signInAnonymously.mockImplementation(async () => {
      await Promise.resolve()
      signedIn = true
      return { error: null }
    })
    mockTables()
    await Promise.all([useProfile.getState().load(), useProfile.getState().load()])
    expect(auth.signInAnonymously).toHaveBeenCalledTimes(1)
  })

  it('fails when the owned query errors', async () => {
    auth.getSession.mockResolvedValue(session)
    mockTables({ ownedError: true })
    await expect(useProfile.getState().load()).rejects.toThrow('잠시 후 다시 시도해 주세요')
  })
})

describe('setNickname', () => {
  const from = supabase.from as unknown as ReturnType<typeof vi.fn>
  beforeEach(() => {
    from.mockReset()
    useProfile.setState({ profile: { ...base, nickname: null } })
  })

  it('updates only nickname, filtered by id', async () => {
    const eq = vi.fn(() => ({ select: () => ({ single: async () => ({ data: base, error: null }) }) }))
    const update = vi.fn(() => ({ eq }))
    from.mockReturnValue({ update })
    await useProfile.getState().setNickname('만나')
    expect(from).toHaveBeenCalledWith('profiles')
    expect(update).toHaveBeenCalledWith({ nickname: '만나' })
    expect(eq).toHaveBeenCalledWith('id', 'u1')
    expect(useProfile.getState().profile?.nickname).toBe('만나')
  })

  it('rejects invalid nickname without calling update', async () => {
    await expect(useProfile.getState().setNickname('a')).rejects.toThrow(validateNickname('a')!)
    expect(from).not.toHaveBeenCalled()
  })
})

describe('error codes', () => {
  it('no code is a substring of another (first-match mapping stays unambiguous)', () => {
    const codes = Object.keys(ERRORS)
    for (const a of codes) for (const b of codes) if (a !== b) expect(a.includes(b), `${a} ⊃ ${b}`).toBe(false)
  })
  it('toMessage maps a Postgres-style message and falls back', () => {
    expect(toMessage({ message: 'too_many_attempts' })).toBe('잠시 후 다시 시도해 주세요 (10분)')
    expect(toMessage({ message: 'P0001: own_table' })).toBe('내가 연 테이블이에요')
    expect(toMessage(null)).toBe('잠시 후 다시 시도해 주세요')
  })
})
