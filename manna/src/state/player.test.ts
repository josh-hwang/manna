import { beforeEach, expect, it } from 'vitest'
import { CHURCH } from '../config/church'
import { usePlayer } from './player'

it('처음 앱을 열면 사랑홀 로비 spawn 에서 시작한다 (지난 위치가 없을 때)', () => {
  const s = usePlayer.getInitialState()
  expect(s.room).toBe('lobby')
  expect(s.pos).toEqual(CHURCH.rooms.lobby.spawn)
})

it('startAt 은 문을 거치지 않고 그 방 spawn 으로 (바깥부터 둘러보기)', () => {
  usePlayer.getState().sit()
  usePlayer.getState().startAt('outside')
  const s = usePlayer.getState()
  expect(s.room).toBe('outside')
  expect(s.pos).toEqual(CHURCH.rooms.outside.spawn)
  expect(s.seated).toBe(false)
})

beforeEach(() => usePlayer.getState().changeRoom('lobby'))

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
  // 로비 사랑홀 쪽(동) 벽 바로 안쪽 (걷기 경계 x = 7)
  usePlayer.setState({ pos: [6.95, 1.2] })
  usePlayer.getState().moveBy(0.5, 0.5)
  const s = usePlayer.getState()
  expect(s.pos[0]).toBe(6.95)
  expect(s.pos[1]).toBeCloseTo(1.7)
  expect(s.facing).toBeCloseTo(Math.atan2(0.5, 0.5))
})

it('앉거나 무릎 꿇으면 하던 몸짓(아멘 등)은 멈춘다 — 앉았는데 서 있는 것처럼 보이지 않게', () => {
  usePlayer.getState().stand()
  usePlayer.getState().triggerEmote('amen')
  usePlayer.getState().sit()
  expect(usePlayer.getState().emote).toBeNull()
  usePlayer.getState().stand()
  usePlayer.getState().triggerEmote('praise')
  usePlayer.getState().kneel()
  expect(usePlayer.getState().emote).toBeNull()
  usePlayer.getState().stand()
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

it('커피숍에 들어오면 원 가운데를 보고, 음료는 방을 옮기면 사라진다', () => {
  usePlayer.getState().changeRoom('cafe')
  const s = usePlayer.getState()
  expect(s.facing).toBeCloseTo(CHURCH.rooms.cafe.arriveFacing!)
  // spawn에서 바라보는 방향으로 가면 원 중심에 가까워진다
  const [x, z] = s.pos
  expect(Math.hypot(x + Math.sin(s.facing), z + Math.cos(s.facing))).toBeLessThan(Math.hypot(x, z) - 0.9)
  usePlayer.getState().setDrink('latte')
  usePlayer.getState().changeRoom('lobby')
  expect(usePlayer.getState().drink).toBeNull()
  // pair 없이 커피숍에서 올라오면 로비 arrivals.cafe 자리에서 홀 가운데를 본다
  expect(usePlayer.getState().facing).toBeCloseTo(CHURCH.rooms.lobby.arriveFacings!.cafe!)
})

it('QT 모드: sit({qt:true})만 qt=true, 일어나기·무릎·방 이동·보통 앉기는 qt=false', () => {
  const p = () => usePlayer.getState()
  p().changeRoom('cafe')
  p().sit({ qt: true })
  expect([p().pose, p().qt]).toEqual(['sit', true])
  p().stand()
  expect(p().qt).toBe(false)
  p().sit({ qt: true })
  p().sit()
  expect(p().qt).toBe(false)
  p().sit({ qt: true })
  p().kneel()
  expect(p().qt).toBe(false)
  p().sit({ qt: true })
  p().changeRoom('lobby')
  expect(p().qt).toBe(false)
})

it('changeRoom: arriveFacings 에 온 방이 있으면 그 방향을 본다 (없으면 arriveFacing)', () => {
  usePlayer.setState({ room: 'foyer' })
  usePlayer.getState().changeRoom('cafe')
  expect(usePlayer.getState().facing).toBeCloseTo(CHURCH.rooms.cafe.arriveFacings!.foyer!)
  usePlayer.getState().changeRoom('lobby')
  usePlayer.getState().changeRoom('cafe')
  expect(usePlayer.getState().facing).toBeCloseTo(CHURCH.rooms.cafe.arriveFacing!)
})

it('changeRoom(to, pair): 건너편 방 landings[pair] 위치·방향, 없는 pair 면 지금처럼 arrivals → spawn', () => {
  const lobby = CHURCH.rooms.lobby
  const saved = lobby.landings
  lobby.landings = { 'test-pair': { at: [1, 2], facing: 0.7 } }
  try {
    usePlayer.getState().changeRoom('sanctuary')
    usePlayer.getState().changeRoom('lobby', 'test-pair')
    expect(usePlayer.getState().pos).toEqual([1, 2])
    expect(usePlayer.getState().facing).toBe(0.7)
    usePlayer.getState().changeRoom('sanctuary')
    usePlayer.getState().changeRoom('lobby', 'nope')
    expect(usePlayer.getState().pos).toEqual(lobby.arrivals!.sanctuary)
  } finally {
    lobby.landings = saved
  }
})
