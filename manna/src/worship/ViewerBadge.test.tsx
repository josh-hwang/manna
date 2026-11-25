// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { usePeers } from '../net/presence'
import { usePlayer } from '../state/player'
import ViewerBadge from './ViewerBadge'
import { INITIAL, useWorship } from './worship'

const peer = (id: string) => ({ id, nickname: id, outfitId: 'basic', pos: [0, 0] as [number, number], facing: 0, t: Date.now(), badges: '', seated: false, pose: 'stand' as const, drink: null })

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})
beforeEach(() => {
  useWorship.setState({ ...INITIAL })
  usePeers.getState().clear()
  usePlayer.setState({ room: 'sanctuary', seated: false })
})

it('본당에서 만나 인원(나 포함)', () => {
  const { container } = render(<ViewerBadge fetcher={vi.fn()} />)
  expect(container.textContent).toBe('만나 1명')
  act(() => usePeers.getState().upsert(peer('a')))
  expect(container.textContent).toBe('만나 2명')
})

it('본당이 아니면 없음', () => {
  usePlayer.setState({ room: 'lobby' })
  const { container } = render(<ViewerBadge fetcher={vi.fn()} />)
  expect(container.innerHTML).toBe('')
})

it('라이브면 유튜브 인원을 30초마다 갱신, 언마운트하면 멈춤', async () => {
  vi.useFakeTimers()
  useWorship.setState({ mode: 'live', videoId: 'LIVEvideo01' })
  const fetcher = vi.fn().mockResolvedValueOnce({ live: true, viewers: 1234 }).mockResolvedValue({ live: true, viewers: 2000 })
  const { container, unmount } = render(<ViewerBadge fetcher={fetcher} />)
  await act(async () => {})
  expect(fetcher).toHaveBeenCalledWith('LIVEvideo01')
  expect(container.textContent).toBe('유튜브 1,234명 · 만나 1명')
  await act(async () => { await vi.advanceTimersByTimeAsync(30_000) })
  expect(fetcher).toHaveBeenCalledTimes(2)
  expect(container.textContent).toBe('유튜브 2,000명 · 만나 1명')
  unmount()
  await vi.advanceTimersByTimeAsync(60_000)
  expect(fetcher).toHaveBeenCalledTimes(2)
})

it('설교 모드면 유튜브를 부르지 않는다', async () => {
  useWorship.setState({ mode: 'sermon', videoId: 'aaaaaaaaaaa' })
  const fetcher = vi.fn()
  const { container } = render(<ViewerBadge fetcher={fetcher} />)
  await act(async () => {})
  expect(fetcher).not.toHaveBeenCalled()
  expect(container.textContent).toBe('만나 1명')
})
