import { expect, it } from 'vitest'
import { SEAT_GAP, gatherPeople } from './crowd'
import { PEWS, PEW_ROWS, isReservedPew, zf } from './layout'

it('가운데 앞 2줄(양쪽 가운데 섹션)만 비워 둔다', () => {
  const reserved = PEWS.filter(([x0, , z]) => isReservedPew(x0, z))
  expect(reserved).toHaveLength(4)
  for (const [, , z] of reserved) expect(z).toBeLessThan(PEW_ROWS[2])
})

it('군중 수는 목표 근처이고, 비워 둔 줄에는 아무도 없다', () => {
  for (const target of [150, 250]) {
    const people = gatherPeople(PEWS, zf, isReservedPew, target)
    expect(people.length).toBeGreaterThan(target * 0.85)
    expect(people.length).toBeLessThan(target * 1.15)
    const front = people.filter((p) => p.y === 0 && Math.abs(p.x) < 9 && p.z < PEW_ROWS[2] - 0.4 - 0.01)
    expect(front).toHaveLength(0)
  }
})

it('다닥다닥 붙지 않는다: 같은 줄 옆 사람과 두 자리 이상 띄워 앉는다', () => {
  expect(SEAT_GAP[0]).toBeGreaterThanOrEqual(1.8)
  const people = gatherPeople(PEWS, zf, isReservedPew, 99999).filter((p) => p.outfit !== 'team')
  // 같은 줄 = 같은 높이·같은 z (1층 장의자 줄, 2층 장의자 단, 3층 의자 단)
  const rows = new Map<string, number[]>()
  for (const p of people) {
    const k = `${p.y.toFixed(2)}|${p.z.toFixed(2)}`
    if (!rows.has(k)) rows.set(k, [])
    rows.get(k)!.push(p.x)
  }
  for (const [k, xs] of rows) {
    xs.sort((a, b) => a - b)
    for (let i = 1; i < xs.length; i++) {
      // 같은 장의자 줄의 다른 섹션끼리(통로 건너) 는 넘어간다
      expect(xs[i] - xs[i - 1], `${k} ${xs[i - 1]}→${xs[i]}`).toBeGreaterThan(1.7)
    }
  }
})
