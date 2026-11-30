// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { anyModalOpen, useUi } from '../state/ui'
import { useModalClose } from './useModalClose'

function M({ onClose, active }: { onClose: () => void; active?: boolean }) {
  useModalClose(onClose, active)
  return null
}

beforeEach(() => useUi.setState({ modals: 0 }))
afterEach(cleanup)

it('열려 있는 동안 modal 플래그가 켜지고 닫히면 꺼진다', () => {
  const { unmount } = render(<M onClose={() => {}} />)
  expect(anyModalOpen()).toBe(true)
  unmount()
  expect(anyModalOpen()).toBe(false)
})

it('두 개가 겹쳐도 마지막이 닫힐 때까지 켜져 있다', () => {
  const a = render(<M onClose={() => {}} />)
  const b = render(<M onClose={() => {}} />)
  expect(useUi.getState().modals).toBe(2)
  a.unmount()
  expect(anyModalOpen()).toBe(true)
  b.unmount()
  expect(anyModalOpen()).toBe(false)
})

it('active=false면 등록하지 않고 Esc도 무시', () => {
  const onClose = vi.fn()
  const { rerender } = render(<M onClose={onClose} active={false} />)
  expect(anyModalOpen()).toBe(false)
  fireEvent.keyDown(window, { code: 'Escape' })
  expect(onClose).not.toHaveBeenCalled()
  rerender(<M onClose={onClose} active />)
  expect(anyModalOpen()).toBe(true)
  fireEvent.keyDown(window, { code: 'Escape' })
  expect(onClose).toHaveBeenCalledTimes(1)
})

it('겹친 모달에서 Esc는 맨 위(마지막에 열린) 모달만 닫는다', () => {
  const bottom = vi.fn()
  const top = vi.fn()
  render(<M onClose={bottom} />)
  const t = render(<M onClose={top} />)
  fireEvent.keyDown(window, { code: 'Escape' })
  expect(top).toHaveBeenCalledTimes(1)
  expect(bottom).not.toHaveBeenCalled()
  t.unmount()
  fireEvent.keyDown(window, { code: 'Escape' })
  expect(bottom).toHaveBeenCalledTimes(1)
  expect(top).toHaveBeenCalledTimes(1)
})

it('Esc는 게임(일어나기) 리스너까지 가지 않는다', () => {
  const game = vi.fn()
  addEventListener('keydown', game)
  render(<M onClose={() => {}} />)
  fireEvent.keyDown(window, { code: 'Escape' })
  expect(game).not.toHaveBeenCalled()
  removeEventListener('keydown', game)
})
