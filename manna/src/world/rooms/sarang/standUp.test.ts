import { afterEach, beforeEach, expect, it } from 'vitest'
import { usePlayer } from '../../../state/player'
import { SEAT_SPOT } from './layout'
import { watchStandUp } from './standUp'

let off: () => void
beforeEach(() => {
  usePlayer.getState().changeRoom('sanctuary')
  off = watchStandUp()
})
afterEach(() => off())

it('회중석(sit)에서 일어나면 통로 지점으로 옮긴다', () => {
  usePlayer.setState({ pos: [3, 14] })
  usePlayer.getState().sit()
  usePlayer.getState().stand()
  expect(usePlayer.getState().pos).toEqual([SEAT_SPOT.x, SEAT_SPOT.z])
})

it('강단 앞 기도(kneel)에서 일어나면 제자리', () => {
  usePlayer.setState({ pos: [1, 1] })
  usePlayer.getState().kneel()
  usePlayer.getState().stand()
  expect(usePlayer.getState().pos).toEqual([1, 1])
})
