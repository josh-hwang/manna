// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { usePlayer } from '../state/player'
import { useUi } from '../state/ui'
import { heldKeys, useKeyboard, useNear } from './Controls'

function K() {
  useKeyboard()
  return null
}

beforeEach(() => {
  useUi.setState({ modals: 0 })
  usePlayer.setState({ seated: false })
})
afterEach(cleanup)

it('모달이 열려 있으면 게임 키와 상호작용(E)을 무시한다', () => {
  const run = vi.fn()
  render(<K />)
  useNear.setState({ spot: { x: 0, z: 0, label: 's', run } })
  useUi.setState({ modals: 1 })
  fireEvent.keyDown(window, { code: 'KeyE' })
  fireEvent.keyDown(window, { code: 'KeyW' })
  expect(run).not.toHaveBeenCalled()
  expect(heldKeys().size).toBe(0)
  useUi.setState({ modals: 0 })
  fireEvent.keyDown(window, { code: 'KeyE' })
  expect(run).toHaveBeenCalledTimes(1)
})

it('모달이 열리면 누르고 있던 키를 놓은 것으로 친다', () => {
  render(<K />)
  fireEvent.keyDown(window, { code: 'KeyW' })
  expect(heldKeys().size).toBe(1)
  useUi.setState({ modals: 1 })
  expect(heldKeys().size).toBe(0)
})
