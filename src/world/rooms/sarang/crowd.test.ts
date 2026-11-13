import { expect, it } from 'vitest'
import { gatherPeople } from './crowd'
import { PEWS, PEW_ROWS, isReservedPew, zf } from './layout'

it('가운데 앞 2줄(양쪽 가운데 섹션)만 비워 둔다', () => {
  const reserved = PEWS.filter(([x0, , z]) => isReservedPew(x0, z))
  expect(reserved).toHaveLength(4)
  for (const [, , z] of reserved) expect(z).toBeLessThan(PEW_ROWS[2])
})

it('군중 수는 목표 근처이고, 비워 둔 줄에는 아무도 없다', () => {
  for (const target of [300, 800]) {
    const people = gatherPeople(PEWS, zf, isReservedPew, target)
    expect(people.length).toBeGreaterThan(target * 0.85)
    expect(people.length).toBeLessThan(target * 1.15)
    const front = people.filter((p) => p.y === 0 && Math.abs(p.x) < 9 && p.z < PEW_ROWS[2] - 0.4 - 0.01)
    expect(front).toHaveLength(0)
  }
})
