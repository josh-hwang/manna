import { describe, expect, it } from 'vitest'
import { answer, findPlace, routeText } from './deskAnswer'

describe('안내데스크에 묻기 (사용자 요청)', () => {
  it('"사랑홀이 어디에요?" → 1F 사랑홀, 지나가는 곳 순서와 길 안내 버튼', () => {
    const a = answer('사랑홀이 어디에요?', 'foyer')
    expect(a.go?.room).toBe('sanctuary')
    expect(a.text).toContain('1F')
    expect(a.text).toContain('→')
  })

  it('더 긴 이름이 먼저: 사랑홀 로비 · 자판기·커피·밥 같은 말도 알아듣는다', () => {
    expect(findPlace('사랑홀 로비 가려면')?.room).toBe('lobby')
    expect(findPlace('커피 마시고 싶어요')?.room).toBe('cafe')
    expect(findPlace('밥 어디서 먹어요')?.room).toBe('trinity')
    expect(answer('자판기 어디에요?', 'foyer').go).toBeUndefined() // 이 로비 안
  })

  it('길은 실제 문 순서대로 (B1 로비 → … → 사랑홀)', () => {
    const r = routeText('foyer', 'sanctuary')
    expect(r[r.length - 1]).toContain('사랑홀')
  })

  it('모르는 말에는 솔직하게 + 예시', () => {
    expect(answer('오늘 날씨 어때요', 'foyer').go).toBeUndefined()
    expect(answer('안녕하세요').text).toContain('환영')
  })
})
