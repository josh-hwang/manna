// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'
import SermonPicker from './SermonPicker'
import { INITIAL, useWorship } from './worship'

afterEach(cleanup)
beforeEach(() => useWorship.setState({ ...INITIAL }))

const SERMONS = [
  { id: 1, title: '첫 설교', preacher: '김목사', youtube_id: 'aaaaaaaaaaa', preached_on: '2026-10-01' },
  { id: 2, title: '둘째 설교', preacher: '이목사', youtube_id: 'bbbbbbbbbbb', preached_on: '2026-11-08' },
]

it('닫혀 있으면 아무것도 없음', () => {
  const { container } = render(<SermonPicker />)
  expect(container.innerHTML).toBe('')
})

it('최신순 목록(제목·설교자·날짜), 누르면 pick', () => {
  useWorship.getState().setData(null, SERMONS)
  useWorship.getState().openPicker()
  const { container } = render(<SermonPicker />)
  const items = Array.from(container.querySelectorAll('.sermon')).map((e) => e.textContent)
  expect(items[0]).toContain('둘째 설교')
  expect(items[0]).toContain('이목사')
  expect(items[0]).toContain('2026.11.08')
  expect(items[1]).toContain('첫 설교')
  expect(screen.queryByText(/지금 실시간 예배/)).toBeNull()
  fireEvent.click(screen.getByText('첫 설교'))
  expect(useWorship.getState()).toMatchObject({ videoId: 'aaaaaaaaaaa', mode: 'sermon', pickerOpen: false })
})

it('유튜브처럼 영상마다 썸네일, 지금 보는 영상에는 "지금 보는 중"', () => {
  useWorship.getState().setData(null, SERMONS)
  useWorship.getState().pick('2')
  useWorship.getState().openPicker()
  const { container } = render(<SermonPicker />)
  const imgs = Array.from(container.querySelectorAll('.sermon .thumb img')).map((i) => i.getAttribute('src'))
  expect(imgs).toEqual(['https://i.ytimg.com/vi/bbbbbbbbbbb/mqdefault.jpg', 'https://i.ytimg.com/vi/aaaaaaaaaaa/mqdefault.jpg'])
  const items = container.querySelectorAll('.sermon')
  expect(items[0].querySelector('.badge.playing')).not.toBeNull()
  expect(items[1].querySelector('.badge.playing')).toBeNull()
})

it('실시간 예배가 있으면 맨 위에 🔴 지금 실시간 예배', () => {
  useWorship.getState().setData(
    { video_id: 'LIVEvideo01', title: '주일 예배', starts_at: '', ends_at: '' },
    SERMONS,
  )
  useWorship.getState().pick('1')
  useWorship.getState().openPicker()
  const { container } = render(<SermonPicker />)
  const first = container.querySelector('.sermon')!
  expect(first.textContent).toContain('🔴 지금 실시간 예배')
  fireEvent.click(first)
  expect(useWorship.getState()).toMatchObject({ mode: 'live', videoId: 'LIVEvideo01' })
})

it('언마운트(본당을 떠남)하면 닫힌다', () => {
  useWorship.getState().openPicker()
  const { unmount } = render(<SermonPicker />)
  unmount()
  expect(useWorship.getState().pickerOpen).toBe(false)
})
