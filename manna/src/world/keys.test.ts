import { expect, it } from 'vitest'
import { isTypingTarget, keyOf } from './keys'

it('e.code로 매핑해서 한글 IME에서도 움직인다', () => {
  expect(keyOf('KeyW')).toBe('up')
  expect(keyOf('ArrowUp')).toBe('up')
  expect(keyOf('KeyS')).toBe('down')
  expect(keyOf('ArrowDown')).toBe('down')
  expect(keyOf('KeyA')).toBe('left')
  expect(keyOf('ArrowLeft')).toBe('left')
  expect(keyOf('KeyD')).toBe('right')
  expect(keyOf('ArrowRight')).toBe('right')
  expect(keyOf('KeyE')).toBe('act')
  expect(keyOf('Escape')).toBe('escape')
  expect(keyOf('KeyQ')).toBeNull()
  expect(keyOf('ㅈ')).toBeNull() // code 칸에 key 값이 들어와도 code 로는 모른다
})

it('e.code 가 비어 오는 브라우저(웹뷰)에서는 e.key 로: 방향키·wasd·한글 자판', () => {
  expect(keyOf('', 'ArrowUp')).toBe('up')
  expect(keyOf('', 'Up')).toBe('up')
  expect(keyOf('', 'ArrowLeft')).toBe('left')
  expect(keyOf('', 'ㅈ')).toBe('up')
  expect(keyOf('', 'ㅁ')).toBe('left')
  expect(keyOf('', 'ㄴ')).toBe('down')
  expect(keyOf('', 'ㅇ')).toBe('right')
  expect(keyOf('', 'e')).toBe('act')
  expect(keyOf('Unidentified', 'ArrowDown')).toBe('down')
  expect(keyOf('KeyQ', 'q')).toBeNull()
  // code 가 맞으면 code 를 쓴다
  expect(keyOf('KeyW', 'ㅈ')).toBe('up')
})

it('입력창에서 친 키는 무시한다', () => {
  expect(isTypingTarget({ tagName: 'INPUT' })).toBe(true)
})

it('스페이스바는 점프 (e.code 가 비어도 e.key 로)', () => {
  expect(keyOf('Space')).toBe('jump')
  expect(keyOf('', ' ')).toBe('jump')
})

it('입력창에서 친 키는 무시한다 (textarea·contentEditable 포함)', () => {
  expect(isTypingTarget({ tagName: 'TEXTAREA' })).toBe(true)
  expect(isTypingTarget({ tagName: 'DIV', isContentEditable: true })).toBe(true)
  expect(isTypingTarget({ tagName: 'BODY' })).toBe(false)
  expect(isTypingTarget(null)).toBe(false)
})
