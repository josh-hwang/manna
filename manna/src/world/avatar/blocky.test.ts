import { expect, it } from 'vitest'
import { FACES, defaultLook, emoteArms } from './blocky'

it('defaultLook is deterministic per user id', () => {
  expect(defaultLook('a')).toEqual(defaultLook('a'))
})

it('defaultLook varies across users and uses known faces', () => {
  const looks = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map(defaultLook)
  expect(new Set(looks.map((l) => JSON.stringify(l))).size).toBeGreaterThan(1)
  for (const l of looks) expect(Object.keys(FACES)).toContain(l.face)
})

it('아바타 모션 4종(아멘·기도·찬양·샬롬)은 팔 회전 각도를 계산한다', () => {
  for (const e of ['amen', 'pray', 'praise', 'shalom'] as const) {
    const [ax, az] = emoteArms(e, 1, 0.4)
    expect(Number.isFinite(ax)).toBe(true)
    expect(Number.isFinite(az)).toBe(true)
    expect(ax).toBeLessThan(0) // 오른팔은 앞으로/위로 든다
  }
  // 샬롬은 오른팔을 들고 왼팔은 내린다
  expect(emoteArms('shalom', 1, 0)[0]).toBeLessThan(-2)
  expect(emoteArms('shalom', -1, 0)[0]).toBeGreaterThan(-0.5)
})
