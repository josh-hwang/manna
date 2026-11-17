// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../lib/supabase', () => ({
  supabase: { rpc: vi.fn(), from: vi.fn(), channel: vi.fn(), removeChannel: vi.fn() },
}))
vi.mock('../ui/Toast', () => ({ toast: vi.fn(), Toaster: () => null }))
vi.mock('../worship/ViewerBadge', () => ({ default: () => null }))

import { supabase } from '../lib/supabase'
import { usePlayer } from '../state/player'
import { PREVIEW_PROFILE } from '../state/previewData'
import { ERRORS, useProfile } from '../state/profile'
import { toast } from '../ui/Toast'
import HUD from '../ui/HUD'
import JoinCode from './JoinCode'
import MentorRegister from './MentorRegister'
import { useMentoring } from './mentoring'
import { LOGIN_FIRST, NOT_MENTOR_HINT, mentorSpots } from './spots'

const rpc = supabase.rpc as unknown as ReturnType<typeof vi.fn>

afterEach(cleanup)
beforeEach(() => {
  rpc.mockReset()
  vi.mocked(toast).mockReset()
  useProfile.setState({ profile: { ...PREVIEW_PROFILE, id: 'me' }, isMentor: false })
  usePlayer.setState({ room: 'cafe', pose: 'stand', seated: false })
})

describe('JoinCode', () => {
  it('only digits, 4 of them, then joins and closes', async () => {
    const join = vi.fn(async () => true)
    useMentoring.setState({ join })
    const onClose = vi.fn()
    render(<JoinCode onClose={onClose} />)
    const input = screen.getByLabelText('양육 코드 4자리') as HTMLInputElement
    const go = screen.getByRole('button', { name: '입장하기' }) as HTMLButtonElement
    fireEvent.change(input, { target: { value: '4a8' } })
    expect(input.value).toBe('48')
    expect(go.disabled).toBe(true)
    fireEvent.change(input, { target: { value: '482799' } })
    expect(input.value).toBe('4827')
    await act(async () => fireEvent.click(go))
    expect(join).toHaveBeenCalledWith('4827')
    expect(onClose).toHaveBeenCalled()
  })

  it('stays open on a wrong code', async () => {
    useMentoring.setState({ join: vi.fn(async () => false) })
    const onClose = vi.fn()
    render(<JoinCode onClose={onClose} />)
    fireEvent.change(screen.getByLabelText('양육 코드 4자리'), { target: { value: '1111' } })
    await act(async () => fireEvent.click(screen.getByRole('button', { name: '입장하기' })))
    expect(onClose).not.toHaveBeenCalled()
  })
})

describe('MentorRegister', () => {
  it('redeems; true → toast + isMentor + close', async () => {
    rpc.mockResolvedValue({ data: true, error: null })
    const onClose = vi.fn()
    render(<MentorRegister onClose={onClose} />)
    fireEvent.change(screen.getByLabelText('양육자 등록 코드'), { target: { value: 'AB12CD34' } })
    await act(async () => fireEvent.click(screen.getByRole('button', { name: '등록하기' })))
    expect(rpc).toHaveBeenCalledWith('redeem_mentor_code', { p_code: 'AB12CD34' })
    expect(toast).toHaveBeenCalledWith('양육자로 등록되었어요')
    expect(useProfile.getState().isMentor).toBe(true)
    expect(onClose).toHaveBeenCalled()
  })

  it('false → 코드가 맞지 않아요, stays open', async () => {
    rpc.mockResolvedValue({ data: false, error: null })
    const onClose = vi.fn()
    render(<MentorRegister onClose={onClose} />)
    fireEvent.change(screen.getByLabelText('양육자 등록 코드'), { target: { value: 'nope' } })
    await act(async () => fireEvent.click(screen.getByRole('button', { name: '등록하기' })))
    expect(toast).toHaveBeenCalledWith(ERRORS.invalid_code)
    expect(onClose).not.toHaveBeenCalled()
  })
})

describe('mentor table spots', () => {
  it('mentor: 양육 테이블 열기 → open(table id)', () => {
    const open = vi.fn(async () => true)
    useMentoring.setState({ open })
    const spots = mentorSpots(true, false)
    expect(spots.map((s) => s.label)).toEqual(['양육 테이블 열기', '양육 테이블 열기'])
    spots[1].run()
    expect(open).toHaveBeenCalledWith(2)
  })

  it('not a mentor: 양육자 전용 + hint toast', () => {
    const open = vi.fn()
    useMentoring.setState({ open })
    const [s] = mentorSpots(false, false)
    expect(s.label).toBe('양육 테이블 (양육자 전용)')
    s.run()
    expect(toast).toHaveBeenCalledWith(NOT_MENTOR_HINT)
    expect(NOT_MENTOR_HINT).toBe('양육 코드를 받으셨다면 메뉴의 "양육 코드 입력"을 눌러 주세요')
    expect(open).not.toHaveBeenCalled()
  })

  it('preview: 로그인 후 사용할 수 있어요', () => {
    mentorSpots(false, true)[0].run()
    expect(toast).toHaveBeenCalledWith('로그인 후 사용할 수 있어요')
  })
})

describe('HUD 양육 menu', () => {
  it('opens 양육 코드 입력 / 양육자 등록 sheets', () => {
    render(<HUD preview={false} />)
    fireEvent.click(screen.getByRole('button', { name: '양육' }))
    fireEvent.click(screen.getByRole('menuitem', { name: /양육 코드 입력/ }))
    expect(screen.getByLabelText('양육 코드 4자리')).toBeTruthy()
    expect(screen.queryByRole('menu')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '닫기' }))
    fireEvent.click(screen.getByRole('button', { name: '양육' }))
    fireEvent.click(screen.getByRole('menuitem', { name: /양육자 등록/ }))
    expect(screen.getByLabelText('양육자 등록 코드')).toBeTruthy()
  })

  it('preview: menu items only toast', () => {
    render(<HUD preview />)
    fireEvent.click(screen.getByRole('button', { name: '양육' }))
    fireEvent.click(screen.getByRole('menuitem', { name: /양육 코드 입력/ }))
    expect(toast).toHaveBeenCalledWith(LOGIN_FIRST)
    expect(screen.queryByLabelText('양육 코드 4자리')).toBeNull()
  })
})
