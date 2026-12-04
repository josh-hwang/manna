import { describe, expect, it } from 'vitest'
import { DRIFT_S, expectedTime, needsSeek, resetEpoch, setLive, syncedEmbedUrl } from './screenSync'

describe('사랑홀 모든 스크린 같은 영상 · 소리는 하나 (사용자 요청)', () => {
  it('음소거 화면만 mute, 모두 enablejsapi', () => {
    const base = 'https://www.youtube-nocookie.com/embed/x?playsinline=1&autoplay=1'
    expect(syncedEmbedUrl(base, true)).toContain('mute=1')
    expect(syncedEmbedUrl(base, false)).not.toContain('mute=1')
    for (const m of [true, false]) expect(syncedEmbedUrl(base, m)).toContain('enablejsapi=1')
  })

  it('다시보기: 기준에서 1.5초 넘게 어긋난 음소거 화면만 맞춘다', () => {
    setLive(false)
    resetEpoch(1_000_000)
    const now = 1_000_000 + 60_000
    const exp = expectedTime(now)!
    expect(exp).toBe(60)
    expect(needsSeek({ master: false, born: 0, ct: 60.5, at: now, playing: true }, exp, now)).toBe(false)
    expect(needsSeek({ master: false, born: 0, ct: 60 - DRIFT_S - 1, at: now, playing: true }, exp, now)).toBe(true)
    // 자리 잡은 소리 화면은 기준이라 맞추지 않고, 막 켜진 소리 화면(막 앉음)은 맞춘다
    expect(needsSeek({ master: true, born: 0, ct: 10, at: now, playing: true }, exp, now)).toBe(false)
    expect(needsSeek({ master: true, born: now - 1000, ct: 0, at: now, playing: true }, exp, now)).toBe(true)
  })

  it('라이브는 맞추지 않는다 (모두 실시간 방송을 따라간다)', () => {
    setLive(true)
    expect(expectedTime()).toBeNull()
    setLive(false)
  })
})
