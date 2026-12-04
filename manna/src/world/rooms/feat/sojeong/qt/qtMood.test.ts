import { describe, expect, it } from 'vitest'
import { HWAPYEONG_QT } from './qtGroups'

describe('화평홀 QT 모습이 다 똑같지 않다 (사용자 요청)', () => {
  it('책 읽기 · 이야기하기 · 들어 주기가 섞여 있다', () => {
    const n = (m: string) => HWAPYEONG_QT.filter((s) => s.mood === m).length
    expect(n('talk')).toBeGreaterThan(3)
    expect(n('read')).toBeGreaterThan(5)
    expect(n('listen')).toBeGreaterThan(5)
  })
})
