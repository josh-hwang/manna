import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { sanitizePeer } from '../net/presence'
import { SAY_GAP, SAY_MAX, SAY_MS, nearest, sanitizeSay, useSpeech } from './speech'

beforeEach(() => {
  vi.useFakeTimers()
  useSpeech.setState({ mine: null, npc: {}, sentAt: -Infinity })
})
afterEach(() => { vi.useRealTimers() })

it('말하면 풍선이 떴다가 사라지고, 새 말은 앞 말의 타이머에 지워지지 않는다', () => {
  expect(useSpeech.getState().say('  안녕하세요 ')).toBe(true)
  expect(useSpeech.getState().mine?.text).toBe('안녕하세요')
  vi.advanceTimersByTime(SAY_MS - 1000)
  useSpeech.getState().say('또 왔어요')
  vi.advanceTimersByTime(1500)
  expect(useSpeech.getState().mine?.text).toBe('또 왔어요')
  vi.advanceTimersByTime(SAY_MS)
  expect(useSpeech.getState().mine).toBeNull()
})

it('빈 글과 연타는 보내지 않는다', () => {
  expect(useSpeech.getState().say('   ')).toBe(false)
  expect(useSpeech.getState().say('a')).toBe(true)
  expect(useSpeech.getState().say('b')).toBe(false)
  vi.advanceTimersByTime(SAY_GAP)
  expect(useSpeech.getState().say('b')).toBe(true)
})

it('받은 말은 정리한다: 길이 · 제어문자 · 모양', () => {
  expect(sanitizeSay({ id: 'x', text: '가'.repeat(500) })!.text).toHaveLength(SAY_MAX)
  expect(sanitizeSay({ id: 'x', text: 'a‮\nb' })!.text).toBe('a b')
  for (const bad of [null, 'a', {}, { id: 1, text: 'a' }, { id: 'x', text: ' ' }]) expect(sanitizeSay(bad)).toBeNull()
})

it('presence 로 온 사람의 말이 붙고, 이상한 말은 버려도 사람은 남는다', () => {
  const base = { id: 'p', nickname: '영희', pos: [0, 0], facing: 0 }
  const ids = new Set(['p'])
  expect(sanitizePeer({ ...base, say: { id: '1', text: '샬롬' } }, ids, [])!.say).toEqual({ id: '1', text: '샬롬' })
  const p = sanitizePeer({ ...base, say: 5 }, ids, [])!
  expect(p.id).toBe('p')
  expect(p.say).toBeUndefined()
})

it('가까운 사람만 답한다', () => {
  expect(nearest([{ x: 9, z: 0 }, { x: 2, z: 0 }], [0, 0])).toEqual({ x: 2, z: 0 })
  expect(nearest([{ x: 9, z: 0 }], [0, 0])).toBeUndefined()
})
