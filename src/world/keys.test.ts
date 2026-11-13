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
  expect(keyOf('ㅈ')).toBeNull() // e.key 값은 쓰지 않는다
})

it('입력창에서 친 키는 무시한다', () => {
  expect(isTypingTarget({ tagName: 'INPUT' })).toBe(true)
  expect(isTypingTarget({ tagName: 'TEXTAREA' })).toBe(true)
  expect(isTypingTarget({ tagName: 'DIV', isContentEditable: true })).toBe(true)
  expect(isTypingTarget({ tagName: 'BODY' })).toBe(false)
  expect(isTypingTarget(null)).toBe(false)
})
