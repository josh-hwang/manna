import { beforeEach, expect, it } from 'vitest'
import { CHURCH } from '../config/church'
import { usePlayer } from './player'

beforeEach(() => usePlayer.getState().changeRoom('lobby'))

it('starts in the lobby at its spawn', () => {
  const s = usePlayer.getState()
  expect(s.room).toBe('lobby')
  expect(s.pos).toEqual(CHURCH.rooms.lobby.spawn)
})

it('changeRoom moves to the target room spawn and clears target/seated', () => {
  usePlayer.getState().setTarget([1, 1])
  usePlayer.getState().sit()
  usePlayer.getState().changeRoom('prayer')
  const s = usePlayer.getState()
  expect(s.room).toBe('prayer')
  expect(s.pos).toEqual(CHURCH.rooms.prayer.spawn)
  expect(s.target).toBeNull()
  expect(s.seated).toBe(false)
})

it('moveBy slides against the floor edge and updates facing', () => {
  usePlayer.setState({ pos: [4.9, 0] })
  usePlayer.getState().moveBy(0.5, 0.5)
  const s = usePlayer.getState()
  expect(s.pos[0]).toBe(4.9)
  expect(s.pos[1]).toBeCloseTo(0.5)
  expect(s.facing).toBeCloseTo(Math.atan2(0.5, 0.5))
})

it('sit and stand toggle seated', () => {
  usePlayer.getState().sit()
  expect(usePlayer.getState().seated).toBe(true)
  usePlayer.getState().stand()
  expect(usePlayer.getState().seated).toBe(false)
})
