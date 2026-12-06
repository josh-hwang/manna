// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { usePlayer } from '../state/player'
import { ScreenView, WorshipPanel, embedUrl } from './WorshipScreen'
import { INITIAL, useWorship } from './worship'

afterEach(cleanup)
beforeEach(() => {
  useWorship.setState({ ...INITIAL })
  usePlayer.setState({ room: 'sanctuary', seated: false, pose: 'stand' })
})

describe('ScreenView', () => {
  it('started=false면 iframe 없이 참여 오버레이만', () => {
    const { container } = render(<ScreenView videoId="dQw4w9WgXcQ" started={false} onStart={() => {}} />)
    expect(container.querySelector('iframe')).toBeNull()
    expect(screen.getByText('▶ 눌러서 예배 참여')).toBeTruthy()
  })

  it('started=true면 youtube-nocookie iframe', () => {
    const { container } = render(<ScreenView videoId="dQw4w9WgXcQ" started onStart={() => {}} />)
    const f = container.querySelector('iframe')!
    // 다른 스크린과 시간을 맞추려고 enablejsapi 를 붙인다 (소리 나는 화면이라 mute 는 없다)
    expect(f.getAttribute('src')).toMatch(/^https:\/\/www\.youtube-nocookie\.com\/embed\/dQw4w9WgXcQ\?playsinline=1&autoplay=1&enablejsapi=1/)
    expect(f.getAttribute('src')).not.toContain('mute=1')
    expect(screen.queryByText('▶ 눌러서 예배 참여')).toBeNull()
  })

  it('음소거 화면(다른 스크린)은 mute · 참여 버튼 없음', () => {
    const { container } = render(<ScreenView videoId="dQw4w9WgXcQ" started onStart={() => {}} master={false} joinable={false} syncId="screen-1" />)
    expect(container.querySelector('iframe')!.getAttribute('src')).toContain('mute=1')
    render(<ScreenView videoId="dQw4w9WgXcQ" started={false} onStart={() => {}} master={false} joinable={false} />)
    expect(screen.queryAllByText('▶ 눌러서 예배 참여')).toHaveLength(0)
  })

  it('오버레이를 누르면 onStart', () => {
    let n = 0
    render(<ScreenView videoId={null} started={false} onStart={() => n++} />)
    fireEvent.click(screen.getByText('▶ 눌러서 예배 참여'))
    expect(n).toBe(1)
  })
})

describe('WorshipPanel (앉았을 때 2D 화면)', () => {
  it('서 있으면 iframe 없이 전체화면 버튼만', () => {
    useWorship.setState({ videoId: 'dQw4w9WgXcQ', started: true })
    const { container } = render(<WorshipPanel />)
    expect(container.querySelector('iframe')).toBeNull()
    expect(container.textContent).toContain('크게 보기')
  })

  it('강단 앞에서 무릎 꿇으면 iframe 없이 전체화면 버튼만', () => {
    useWorship.setState({ videoId: 'dQw4w9WgXcQ', started: true })
    usePlayer.setState({ seated: true, pose: 'kneel' })
    const { container } = render(<WorshipPanel />)
    expect(container.querySelector('iframe')).toBeNull()
    expect(container.textContent).toContain('크게 보기')
  })

  it('앉으면 상단 패널에 iframe', () => {
    useWorship.setState({ videoId: 'dQw4w9WgXcQ', started: true })
    usePlayer.setState({ seated: true, pose: 'sit' })
    const { container } = render(<WorshipPanel />)
    expect(container.querySelectorAll('iframe')).toHaveLength(1)
  })

  it('앉았지만 시작 전이면 오버레이, 누르면 시작', () => {
    useWorship.setState({ videoId: 'dQw4w9WgXcQ', started: false })
    usePlayer.setState({ seated: true, pose: 'sit' })
    const { container } = render(<WorshipPanel />)
    expect(container.querySelector('iframe')).toBeNull()
    fireEvent.click(screen.getByText('▶ 눌러서 예배 참여'))
    expect(useWorship.getState().started).toBe(true)
  })

  it('본당이 아니면 없음', () => {
    useWorship.setState({ videoId: 'dQw4w9WgXcQ', started: true })
    usePlayer.setState({ seated: true, pose: 'sit', room: 'cafe' })
    const { container } = render(<WorshipPanel />)
    expect(container.innerHTML).toBe('')
  })
})

describe('embedUrl 검증', () => {
  it('잘못된 id는 null', () => {
    expect(embedUrl('dQw4w9WgXcQ')).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?playsinline=1&autoplay=1')
    expect(embedUrl('"><script>x')).toBeNull()
    expect(embedUrl('../../x?y=')).toBeNull()
  })

  it('적대적인 id면 started=true여도 iframe 없음', () => {
    const { container } = render(<ScreenView videoId={'abc"onload="x'} started onStart={() => {}} />)
    expect(container.querySelector('iframe')).toBeNull()
  })

  it('앉은 패널도 적대적인 id면 iframe 없음', () => {
    useWorship.setState({ videoId: '../../x?y=', started: true })
    usePlayer.setState({ seated: true, pose: 'sit' })
    const { container } = render(<WorshipPanel />)
    expect(container.querySelector('iframe')).toBeNull()
  })
})
