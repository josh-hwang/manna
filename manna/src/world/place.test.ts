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
  it('화평홀·기쁨홀 로비는 B1, 두란노 서점 앞·1F 서점은 1F, 2F 카페는 2F', () => {
    expect(placeLabel('foyer', 'stand')).toEqual({ tag: 'B1', name: '화평홀 · 기쁨홀 로비' })
    expect(placeLabel('plaza', 'stand')).toEqual({ tag: '1F', name: '두란노 서점 앞' })
    expect(placeLabel('duranno', 'stand')).toEqual({ tag: '1F', name: '두란노 서점' })
    expect(placeLabel('duranno2f', 'sit')).toEqual({ tag: '2F', name: '카페 · Coffee & Tea & Bread' })
  })
  it('커피숍 양육/QT', () => {
    expect(placeLabel('cafe', 'sit', { table: 2 })).toEqual({ tag: '양육 중', name: '테이블 2' })
    expect(placeLabel('cafe', 'sit', { qt: true })).toEqual({ tag: 'QT 중', name: '원형커피숍' })
  })
  it('B2 드림홀·식당·비전홀·샤론홀·B2주차장은 B2', () => {
    expect(placeLabel('dream', 'stand')).toEqual({ tag: 'B2', name: '드림홀' })
    expect(placeLabel('b2', 'stand', { area: '식당' })).toEqual({ tag: 'B2', name: '식당' })
    expect(placeLabel('visionA', 'stand')).toEqual({ tag: 'B2', name: '비전홀A' })
    expect(placeLabel('visionB', 'stand')).toEqual({ tag: 'B2', name: '비전홀B' })
    expect(placeLabel('sharon', 'stand')).toEqual({ tag: 'B2', name: '샤론홀' })
    expect(placeLabel('b2parking', 'stand')).toEqual({ tag: 'B2', name: 'B2주차장' })
  })
})
