import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, test } from 'vitest'
import { PALETTE } from './palette'

test('index.css 의 UI 색 변수는 PALETTE 와 같은 값이다', () => {
  const css = readFileSync(resolve(__dirname, '../index.css'), 'utf8')
  const v = (name: string) => css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`))?.[1]?.toLowerCase()
  expect(v('cream')).toBe(PALETTE.cream)
  expect(v('stone')).toBe(PALETTE.stone)
  expect(v('wood-light')).toBe(PALETTE.woodLight)
  expect(v('wood')).toBe(PALETTE.wood)
  expect(v('brown')).toBe(PALETTE.dark)
})

test('토스트는 모달 가림막(z-index 10) 위에 뜬다', () => {
  const css = readFileSync(resolve(__dirname, '../index.css'), 'utf8')
  const z = (sel: string) => Number(css.match(new RegExp(`\\.world ${sel} \\{[^}]*z-index:\\s*(\\d+)`))?.[1])
  expect(z('\\.toast')).toBeGreaterThan(z('\\.modal'))
})
