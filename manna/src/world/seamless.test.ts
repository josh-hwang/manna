import { beforeEach, expect, it } from 'vitest'
import { CHURCH, isWalkable } from '../config/church'
import { usePlayer } from '../state/player'
import { doorAt, doorHit } from './movement'
import { SIDE_STAIR } from './rooms/sarang/layout'
import { hallShift, isSeamlessDoor } from './seamless'

beforeEach(() => usePlayer.setState({ room: 'sanctuary', pose: 'stand', seated: false, target: null }))

for (const side of [-1, 1]) {
  it(`흰 계단(${side < 0 ? '왼' : '오른'}쪽)을 오르내리면 걷던 자리·방향 그대로, 높이도 이어진다`, () => {
    for (const [from, to, dir] of [['sanctuary', 'sanctuary2f', 1], ['sanctuary2f', 'sanctuary', -1]] as const) {
      const a = CHURCH.rooms[from], b = CHURCH.rooms[to]
      const x = side * SIDE_STAIR.walkX
      // 문에 처음 닿는 자리까지 걸어간다
      let z = from === 'sanctuary' ? 7.4 : 9.4
      while (!doorHit(a, x, z)) z += dir * 0.1
      const d = doorHit(a, x, z)!
      expect(d.to).toBe(to)
      expect(isSeamlessDoor(from, to, d.pair)).toBe(true)
      usePlayer.setState({ room: from, target: [x, z + dir] })
      usePlayer.getState().walkThrough(to, d.pair, [x, z], 0.3)
      expect(usePlayer.getState()).toMatchObject({ room: to, pos: [x, z], facing: 0.3 })
      expect(isWalkable(b, x, z)).toBe(true)
      expect(b.floorY!(x, z)).toBeCloseTo(a.floorY!(x, z) + hallShift(to))
      // 도착하자마자 되돌아가지 않는다
      expect(doorAt(b, x, z, 1.5)).toBeFalsy()
    }
  })
}

it('계단이 아닌 문(2층 옆문)은 예전처럼 도착 지점으로 옮긴다', () => {
  expect(isSeamlessDoor('sanctuary2f', 'lobby2f', 'sarang-2f-side-s')).toBe(false)
  usePlayer.setState({ room: 'sanctuary2f' })
  usePlayer.getState().walkThrough('lobby2f', 'sarang-2f-side-s', [28, 15], 0)
  expect(usePlayer.getState().room).toBe('lobby2f')
  expect(usePlayer.getState().pos).not.toEqual([28, 15])
})
