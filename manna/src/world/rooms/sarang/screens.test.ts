import { describe, expect, it } from 'vitest'
import { SCREEN_REDRAW_S, screensToDraw } from './textures'

describe('LED 스크린 다시 그리기', () => {
  const screens = ['s0', 's1', 's2', 's3']
  it('최대 2Hz (0.5초마다)', () => {
    expect(SCREEN_REDRAW_S).toBe(0.5)
  })
  it('예배 영상이 스크린 0을 덮고 있으면 스크린 0은 건너뛴다', () => {
    expect(screensToDraw(screens, true)).toEqual(['s1', 's2', 's3'])
  })
  it('안 덮였으면 전부 그린다', () => {
    expect(screensToDraw(screens, false)).toEqual(screens)
  })
})
