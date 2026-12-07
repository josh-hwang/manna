import { describe, expect, it } from 'vitest'
import { CHURCH, isWalkable } from '../config/church'
import { FIRST_ROOM, LAST_PLACE_KEY, RESUME_DAYS, parseSaved, pickStart, readStart, savePlace } from './startPlace'

const DAY = 86_400_000
const memory = () => {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m }
}

describe('시작하는 곳', () => {
  it('처음 오면 사랑홀 로비 spawn, 사랑홀 정문 쪽을 본다', () => {
    const s = pickStart(null, 1000)
    expect(FIRST_ROOM).toBe('lobby')
    expect(s).toMatchObject({ room: 'lobby', pos: CHURCH.rooms.lobby.spawn, reason: 'first' })
    expect(s.facing).toBe(CHURCH.rooms.lobby.arriveFacing)
  })

  it('저장해 두면 다음에 그 자리에서 이어서 시작한다', () => {
    const st = memory()
    const cafe = CHURCH.rooms.cafe
    savePlace({ room: 'cafe', pos: cafe.spawn, facing: 1.5 }, st, 10 * DAY)
    const s = readStart(st, 11 * DAY)
    expect(s).toMatchObject({ room: 'cafe', reason: 'resume', facing: 1.5 })
    expect(s.pos[0]).toBeCloseTo(cafe.spawn[0], 1)
  })

  it(`${RESUME_DAYS}일보다 오래 지나면 다시 로비에서`, () => {
    const st = memory()
    savePlace({ room: 'cafe', pos: CHURCH.rooms.cafe.spawn, facing: 0 }, st, 0)
    expect(readStart(st, (RESUME_DAYS + 1) * DAY).reason).toBe('first')
  })

  it('걸을 수 없는 자리(앉아 있던 소파 등)에 저장됐으면 가장 가까운 바닥으로', () => {
    const joy = CHURCH.rooms.joy
    const blocked = joy.obstacles![2]
    const at: [number, number] = [(blocked.x0 + blocked.x1) / 2, (blocked.z0 + blocked.z1) / 2]
    expect(isWalkable(joy, ...at)).toBe(false)
    const s = pickStart({ room: 'joy', pos: at, facing: 0, at: 0 }, DAY)
    expect(s.room).toBe('joy')
    expect(isWalkable(joy, ...s.pos)).toBe(true)
  })

  it('망가진 저장값·없는 방은 무시하고 로비에서', () => {
    expect(parseSaved('not json')).toBeNull()
    expect(parseSaved(JSON.stringify({ room: 'nowhere', pos: [0, 0], facing: 0, at: 0 }))).toBeNull()
    expect(parseSaved(JSON.stringify({ room: 'cafe', pos: ['a', 0], facing: 0, at: 0 }))).toBeNull()
    const st = memory()
    st.setItem(LAST_PLACE_KEY, '{oops')
    expect(readStart(st, 0).room).toBe('lobby')
  })

  it('저장소를 못 쓰는 브라우저에서도 멈추지 않는다', () => {
    const broken = { getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('blocked') } }
    expect(readStart(broken, 0).room).toBe('lobby')
    expect(() => savePlace({ room: 'lobby', pos: [0, 0], facing: 0 }, broken, 0)).not.toThrow()
    expect(readStart(null, 0).room).toBe('lobby')
  })
})
