// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { usePlayer } from '../state/player'
import { useUi } from '../state/ui'
import { Toaster } from '../ui/Toast'
import CoffeeMenu, { useCoffeeMenu } from './CoffeeMenu'

afterEach(cleanup)
beforeEach(() => {
  usePlayer.getState().changeRoom('cafe')
  useCoffeeMenu.setState({ open: false })
  useUi.setState({ modals: 0 })
})

it('닫혀 있으면 아무것도 없다', () => {
  const { container } = render(<CoffeeMenu />)
  expect(container.innerHTML).toBe('')
})

it('메뉴 4개가 DRINKS 순서, 무료 안내', () => {
  useCoffeeMenu.getState().show()
  render(<CoffeeMenu />)
  const names = screen.getAllByRole('button', { name: /아메리카노|라떼|유자차|핫초코/ }).map((b) => b.textContent)
  expect(names.map((n) => n!.replace(/[^가-힣]/g, ''))).toEqual(['아메리카노', '라떼', '유자차', '핫초코'])
  expect(screen.getByText(/달란트는 들지 않아요/)).toBeTruthy()
})

it('라떼를 누르면 컵을 들고, 토스트가 뜨고, 닫힌다 (열린 동안 모달 플래그)', () => {
  useCoffeeMenu.getState().show()
  render(
    <>
      <Toaster />
      <CoffeeMenu />
    </>,
  )
  expect(useUi.getState().modals).toBe(1)
  act(() => {
    fireEvent.click(screen.getByRole('button', { name: /라떼/ }))
  })
  expect(usePlayer.getState().drink).toBe('latte')
  expect(screen.getByRole('status').textContent).toBe('라떼 받았어요 ☕')
  expect(useCoffeeMenu.getState().open).toBe(false)
  expect(useUi.getState().modals).toBe(0)
})

it('다른 방으로 가면 컵이 사라진다', () => {
  usePlayer.getState().setDrink('choco')
  expect(usePlayer.getState().drink).toBe('choco')
  usePlayer.getState().changeRoom('lobby')
  expect(usePlayer.getState().drink).toBeNull()
})

it('Esc로 닫힌다', () => {
  useCoffeeMenu.getState().show()
  render(<CoffeeMenu />)
  act(() => {
    dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }))
  })
  expect(useCoffeeMenu.getState().open).toBe(false)
})
