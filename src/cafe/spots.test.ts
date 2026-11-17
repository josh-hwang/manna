import { afterEach, expect, it, vi } from 'vitest'
import * as Toast from '../ui/Toast'
import { useCoffeeMenu } from './CoffeeMenu'
import { CAFE_SPOTS } from './spots'
import { COUNTER_SPOT, HALL_DOORS } from '../world/rooms/cafe/layout'

afterEach(() => vi.restoreAllMocks())

it('카운터 앞 "커피 받기"는 커피 메뉴를 연다', () => {
  useCoffeeMenu.setState({ open: false })
  const s = CAFE_SPOTS.find((x) => x.label === '커피 받기')!
  expect([s.x, s.z]).toEqual([COUNTER_SPOT.x, COUNTER_SPOT.z])
  s.run()
  expect(useCoffeeMenu.getState().open).toBe(true)
})

it('둘레 문마다 "{name} (준비 중)" → 토스트 "{name}은(는) 준비 중이에요"', () => {
  const spy = vi.spyOn(Toast, 'toast')
  for (const d of HALL_DOORS) {
    const s = CAFE_SPOTS.find((x) => x.label === `${d.name} (준비 중)`)!
    expect([s.x, s.z]).toEqual([d.x, d.z])
    s.run()
    expect(spy).toHaveBeenLastCalledWith(`${d.name}은(는) 준비 중이에요`)
  }
  expect(CAFE_SPOTS).toHaveLength(1 + HALL_DOORS.length)
})
