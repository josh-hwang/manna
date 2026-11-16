import { describe, expect, it } from 'vitest'
import { placeLabel } from './place'

describe('placeLabel (왼쪽 위 장소 표시)', () => {
  it('사랑홀에 앉아 있으면 <b>예배 중</b>사랑홀 회중석', () => {
    expect(placeLabel('sanctuary', 'sit')).toEqual({ tag: '예배 중', name: '사랑홀 회중석' })
  })
  it('사랑홀에 서 있으면 <b>1F</b>사랑홀', () => {
    expect(placeLabel('sanctuary', 'stand')).toEqual({ tag: '1F', name: '사랑홀' })
  })
  it('강단 앞에서 무릎 꿇으면 기도 중', () => {
    expect(placeLabel('sanctuary', 'kneel')).toEqual({ tag: '기도 중', name: '사랑홀 강단 앞' })
  })
  it('로비는 1F, 커피숍은 B1', () => {
    expect(placeLabel('lobby', 'stand')).toEqual({ tag: '1F', name: '로비' })
    expect(placeLabel('cafe', 'stand')).toEqual({ tag: 'B1', name: '원형커피숍' })
  })
  it('커피숍 양육/QT', () => {
    expect(placeLabel('cafe', 'sit', { table: 2 })).toEqual({ tag: '양육 중', name: '테이블 2' })
    expect(placeLabel('cafe', 'sit', { qt: true })).toEqual({ tag: 'QT 중', name: '원형커피숍' })
  })
})
