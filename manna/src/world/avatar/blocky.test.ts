import { expect, it } from 'vitest'
import { FACES, defaultLook } from './blocky'

it('defaultLook is deterministic per user id', () => {
  expect(defaultLook('a')).toEqual(defaultLook('a'))
})

it('defaultLook varies across users and uses known faces', () => {
  const looks = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map(defaultLook)
  expect(new Set(looks.map((l) => JSON.stringify(l))).size).toBeGreaterThan(1)
  for (const l of looks) expect(Object.keys(FACES)).toContain(l.face)
})
