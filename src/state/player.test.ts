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
  usePlayer.getState().changeRoom('cafe')
  const s = usePlayer.getState()
  expect(s.room).toBe('cafe')
  expect(s.pos).toEqual(CHURCH.rooms.cafe.spawn)
  expect(s.pose).toBe('stand')
  expect(s.target).toBeNull()
  expect(s.seated).toBe(false)
})

it('moveBy slides against the floor edge and updates facing', () => {
  // 로비 서쪽 벽 바로 안쪽 (걷기 경계 x = -17)
  usePlayer.setState({ pos: [-16.9, 0] })
  usePlayer.getState().moveBy(-0.5, 0.5)
  const s = usePlayer.getState()
  expect(s.pos[0]).toBe(-16.9)
  expect(s.pos[1]).toBeCloseTo(0.5)
  expect(s.facing).toBeCloseTo(Math.atan2(-0.5, 0.5))
})

it('sit and stand toggle seated', () => {
  usePlayer.getState().sit()
  expect(usePlayer.getState().seated).toBe(true)
  usePlayer.getState().stand()
  expect(usePlayer.getState().seated).toBe(false)
})

it('changeRoom uses the arrival point for the room we came from', () => {
  usePlayer.getState().changeRoom('sanctuary')
  usePlayer.getState().changeRoom('lobby')
  expect(usePlayer.getState().pos).toEqual(CHURCH.rooms.lobby.arrivals!.sanctuary)
})

it('changeRoom falls back to spawn without an arrival', () => {
  usePlayer.getState().changeRoom('sanctuary')
  expect(usePlayer.getState().pos).toEqual(CHURCH.rooms.sanctuary.spawn)
})

it('kneel sets pose and seated', () => {
  usePlayer.getState().kneel()
  expect(usePlayer.getState().pose).toBe('kneel')
  expect(usePlayer.getState().seated).toBe(true)
  usePlayer.getState().sit()
  expect(usePlayer.getState().pose).toBe('sit')
  usePlayer.getState().stand()
  expect(usePlayer.getState().pose).toBe('stand')
  expect(usePlayer.getState().seated).toBe(false)
})
