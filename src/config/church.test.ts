import { expect, test } from 'vitest'
import { CHURCH, isWalkable } from './church'

test('spawn은 모든 방에서 걸을 수 있다', () => {
  for (const r of Object.values(CHURCH.rooms)) expect(isWalkable(r, ...r.spawn)).toBe(true)
})
test('바닥 밖은 걸을 수 없다', () => {
  const r = CHURCH.rooms.lobby
  expect(isWalkable(r, r.floor.x + r.floor.w, r.floor.z)).toBe(false)
})
test('문은 서로를 가리킨다', () => {
  for (const r of Object.values(CHURCH.rooms))
    for (const d of r.doors)
      expect(CHURCH.rooms[d.to].doors.some((b) => b.to === r.id)).toBe(true)
})
