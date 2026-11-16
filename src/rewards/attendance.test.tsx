// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { usePlayer } from '../state/player'
import { useProfile } from '../state/profile'
import { Toaster } from '../ui/Toast'
import { INITIAL, useWorship } from '../worship/worship'
import AttendanceButton, { minutesUntilEligible, resetAttendance } from './AttendanceButton'
import PrayerTimer from './PrayerTimer'

const live = { video_id: 'dQw4w9WgXcQ', title: 't', starts_at: '', ends_at: '' }
let rpc: ReturnType<typeof vi.fn>
const flush = () => act(async () => { await Promise.resolve() })

beforeEach(() => {
  vi.useFakeTimers()
  resetAttendance()
  const m = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  })
  rpc = vi.fn().mockResolvedValue({})
  useProfile.setState({ applyRpc: rpc as never })
  useWorship.setState({ ...INITIAL, live })
  usePlayer.setState({ room: 'sanctuary', seated: false, pose: 'stand' })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('minutesUntilEligible', () => {
  it('남은 분', () => {
    const t = 1_000_000
    expect(minutesUntilEligible(t, t + 3 * 60e3)).toBe(7)
    expect(minutesUntilEligible(t, t + 11 * 60e3)).toBe(0)
  })
})

describe('AttendanceButton', () => {
  it('입장 시 enter_service는 영상당 한 번, 카운트다운 표시', async () => {
    const { rerender } = render(<AttendanceButton preview={false} />)
    await flush()
    expect(rpc).toHaveBeenCalledWith('enter_service', { p_video_id: live.video_id })
    act(() => { usePlayer.setState({ room: 'lobby' }) })
    act(() => { usePlayer.setState({ room: 'sanctuary' }) })
    rerender(<AttendanceButton preview={false} />)
    expect(rpc).toHaveBeenCalledTimes(1)
    expect(screen.getByText('출석까지 10분')).toBeTruthy()
    act(() => { vi.advanceTimersByTime(3 * 60e3) })
    expect(screen.getByText('출석까지 7분')).toBeTruthy()
  })

  it('미리보기에서는 숨김', async () => {
    const { container } = render(<AttendanceButton preview />)
    await flush()
    expect(container.innerHTML).toBe('')
    expect(rpc).not.toHaveBeenCalled()
  })

  it('연타해도 claim_attendance 한 번, 성공하면 완료 표시', async () => {
    render(<><AttendanceButton preview={false} /><Toaster /></>)
    await flush()
    act(() => { vi.advanceTimersByTime(10 * 60e3) })
    const b = screen.getByText('출석 체크 +10') as HTMLButtonElement
    fireEvent.click(b)
    fireEvent.click(b)
    expect(b.disabled).toBe(true)
    await flush()
    expect(rpc.mock.calls.filter((c) => c[0] === 'claim_attendance')).toHaveLength(1)
    expect(rpc).toHaveBeenCalledWith('claim_attendance', { p_video_id: live.video_id })
    expect(screen.getByText('예배 출석! 하늘에 달란트 10이 쌓였어요')).toBeTruthy()
    expect(screen.getByText('✓ 출석 완료')).toBeTruthy()
  })

  it('not_eligible이면 토스트 + 버튼 유지(재시도)', async () => {
    render(<><AttendanceButton preview={false} /><Toaster /></>)
    await flush()
    act(() => { vi.advanceTimersByTime(10 * 60e3) })
    rpc.mockRejectedValueOnce(new Error('아직 10분이 지나지 않았어요'))
    fireEvent.click(screen.getByText('출석 체크 +10'))
    await flush()
    expect(screen.getByText('아직 10분이 지나지 않았어요')).toBeTruthy()
    const b = screen.getByText('출석 체크 +10') as HTMLButtonElement
    expect(b.disabled).toBe(false)
  })
})

describe('AttendanceButton 이미 출석', () => {
  it('already_claimed면 출석 완료로 바꾸고 이미 출석했어요 토스트', async () => {
    render(<><AttendanceButton preview={false} /><Toaster /></>)
    await flush()
    act(() => { vi.advanceTimersByTime(10 * 60e3) })
    rpc.mockRejectedValueOnce(new Error('이미 출석했어요'))
    fireEvent.click(screen.getByText('출석 체크 +10'))
    await flush()
    expect(screen.getByText('이미 출석했어요')).toBeTruthy()
    expect(screen.getByText('✓ 출석 완료')).toBeTruthy()
    expect(screen.queryByText('출석 체크 +10')).toBeNull()
    expect(JSON.parse(localStorage.getItem(`manna_attend_${live.video_id}`)!).claimed).toBe(true)
  })
})

describe('AttendanceButton 위치·복원·재시도', () => {
  it('앉아 있으면 below-panel', async () => {
    usePlayer.setState({ seated: true, pose: 'sit' })
    const { container } = render(<AttendanceButton preview={false} />)
    await flush()
    expect(container.querySelector('.attend.below-panel')).toBeTruthy()
  })

  it('강단 앞에서 무릎 꿇으면 below-panel 아님', async () => {
    usePlayer.setState({ seated: true, pose: 'kneel' })
    const { container } = render(<AttendanceButton preview={false} />)
    await flush()
    expect(container.querySelector('.attend')).toBeTruthy()
    expect(container.querySelector('.below-panel')).toBeNull()
  })

  it('서 있으면 below-panel 아님', async () => {
    const { container } = render(<AttendanceButton preview={false} />)
    await flush()
    expect(container.querySelector('.attend')).toBeTruthy()
    expect(container.querySelector('.below-panel')).toBeNull()
  })

  it('복원된 claimed는 바로 출석 완료, 버튼 없음', async () => {
    localStorage.setItem(`manna_attend_${live.video_id}`, JSON.stringify({ enteredAt: Date.now() - 60e3, claimed: true }))
    render(<AttendanceButton preview={false} />)
    await flush()
    expect(screen.getByText('✓ 출석 완료')).toBeTruthy()
    expect(screen.queryByText('출석 체크 +10')).toBeNull()
  })

  it('복원된 enteredAt 7분 전이면 출석까지 3분', async () => {
    localStorage.setItem(`manna_attend_${live.video_id}`, JSON.stringify({ enteredAt: Date.now() - 7 * 60e3, claimed: false }))
    render(<AttendanceButton preview={false} />)
    await flush()
    expect(screen.getByText('출석까지 3분')).toBeTruthy()
  })

  it('localStorage가 던져도 메모리로 동작', async () => {
    const boom = () => { throw new Error('x') }
    vi.stubGlobal('localStorage', { getItem: boom, setItem: boom, removeItem: boom })
    render(<AttendanceButton preview={false} />)
    await flush()
    expect(screen.getByText('출석까지 10분')).toBeTruthy()
  })

  it('enter_service 실패 시 토스트 후 다음 틱 재시도, 최대 3번', async () => {
    rpc.mockRejectedValue(new Error('잠시 후 다시 시도해 주세요'))
    render(<><AttendanceButton preview={false} /><Toaster /></>)
    await flush()
    expect(screen.getByText('잠시 후 다시 시도해 주세요')).toBeTruthy()
    for (let i = 0; i < 6; i++) {
      act(() => { vi.advanceTimersByTime(1000) })
      await flush()
    }
    expect(rpc).toHaveBeenCalledTimes(3)
  })
})

describe('PrayerTimer', () => {
  beforeEach(() => usePlayer.setState({ room: 'sanctuary', seated: true, pose: 'kneel' }))

  it('60초 후 complete_prayer와 토스트', async () => {
    render(<><PrayerTimer preview={false} /><Toaster /></>)
    fireEvent.click(screen.getByText('기도하기'))
    act(() => { vi.advanceTimersByTime(59_000) })
    expect(rpc).not.toHaveBeenCalled()
    act(() => { vi.advanceTimersByTime(1000) })
    await flush()
    expect(rpc).toHaveBeenCalledWith('complete_prayer')
    expect(screen.getByText('기도가 하늘에 닿았어요 +2')).toBeTruthy()
  })

  it('중간에 방을 바꾸면 취소, RPC 없음', async () => {
    render(<PrayerTimer preview={false} />)
    fireEvent.click(screen.getByText('기도하기'))
    act(() => { vi.advanceTimersByTime(30_000) })
    act(() => { usePlayer.getState().changeRoom('lobby') })
    act(() => { vi.advanceTimersByTime(120_000) })
    await flush()
    expect(rpc).not.toHaveBeenCalled()
  })

  it('일어나면 취소', async () => {
    render(<PrayerTimer preview={false} />)
    fireEvent.click(screen.getByText('기도하기'))
    act(() => { usePlayer.getState().stand() })
    act(() => { vi.advanceTimersByTime(120_000) })
    expect(rpc).not.toHaveBeenCalled()
  })

  it('daily_limit 메시지 토스트', async () => {
    rpc.mockRejectedValueOnce(new Error('오늘 기도는 3번까지예요'))
    render(<><PrayerTimer preview={false} /><Toaster /></>)
    fireEvent.click(screen.getByText('기도하기'))
    act(() => { vi.advanceTimersByTime(60_000) })
    await flush()
    expect(screen.getByText('오늘 기도는 3번까지예요')).toBeTruthy()
  })

  it('미리보기: RPC 없이 안내 토스트', async () => {
    render(<><PrayerTimer preview /><Toaster /></>)
    fireEvent.click(screen.getByText('기도하기'))
    act(() => { vi.advanceTimersByTime(60_000) })
    await flush()
    expect(rpc).not.toHaveBeenCalled()
    expect(screen.getByText('미리보기에서는 달란트가 저장되지 않아요')).toBeTruthy()
  })
})
