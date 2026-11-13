import { describe, expect, it } from 'vitest'
import { placeLabel } from './place'

describe('placeLabel (왼쪽 위 장소 표시)', () => {
  it('사랑홀에 앉아 있으면 레퍼런스처럼 <b>예배 중</b>사랑홀 회중석', () => {
    expect(placeLabel('sanctuary', true)).toEqual({ tag: '예배 중', name: '사랑홀 회중석' })
  })
  it('사랑홀에 서 있으면 <b>1F</b>사랑홀', () => {
    expect(placeLabel('sanctuary', false)).toEqual({ tag: '1F', name: '사랑홀' })
  })
  it('다른 방은 앉아도 1F + 방 이름', () => {
    expect(placeLabel('lobby', false)).toEqual({ tag: '1F', name: '로비' })
    expect(placeLabel('prayer', true)).toEqual({ tag: '1F', name: '기도실' })
  })
})
