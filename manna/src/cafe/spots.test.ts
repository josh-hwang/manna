import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { usePeers } from '../net/presence'
import { usePlayer } from '../state/player'
import { placeLabel } from '../world/place'
import * as Toast from '../ui/Toast'
import { useCoffeeMenu } from './CoffeeMenu'
import { CAFE_SPOTS, freeSeatFor } from './spots'
import { CAFE_TABLES, COUNTER_SPOT, HALL_DOORS, OPEN_HALL_DOORS } from '../world/rooms/cafe/layout'

afterEach(() => vi.restoreAllMocks())

it('카운터 앞 "커피 받기"는 커피 메뉴를 연다', () => {
  useCoffeeMenu.setState({ open: false })
  const s = CAFE_SPOTS.find((x) => x.label === '커피 받기')!
  expect([s.x, s.z]).toEqual([COUNTER_SPOT.x, COUNTER_SPOT.z])
  s.run()
  expect(useCoffeeMenu.getState().open).toBe(true)
})

it('둘레 문마다(열린 지상주차장 문 빼고) "{name} (준비 중)" → 토스트 "{name}은(는) 준비 중이에요"', () => {
  const spy = vi.spyOn(Toast, 'toast')
  const closed = HALL_DOORS.filter((d) => !OPEN_HALL_DOORS.includes(d.name))
  expect(OPEN_HALL_DOORS).toEqual(['지상주차장'])
  expect(CAFE_SPOTS.some((x) => x.label.startsWith('지상주차장'))).toBe(false)
  for (const d of closed) {
    const s = CAFE_SPOTS.find((x) => x.label === `${d.name} (준비 중)`)!
    expect([s.x, s.z]).toEqual([d.x, d.z])
    s.run()
    expect(spy).toHaveBeenLastCalledWith(`${d.name}은(는) 준비 중이에요`)
  }
  expect(CAFE_SPOTS).toHaveLength(1 + closed.length + CAFE_TABLES.length)
})

describe('일반 테이블 "자리에 앉기"', () => {
  beforeEach(() => {
    usePlayer.getState().changeRoom('cafe')
    usePeers.setState({ peers: {} })
  })
  const sitSpots = () => CAFE_SPOTS.filter((s) => s.label === '자리에 앉기')

  it('일반 테이블마다 하나 (테이블 가운데)', () => {
    expect(sitSpots()).toHaveLength(CAFE_TABLES.length)
    CAFE_TABLES.forEach((t, i) => expect(sitSpots()[i]).toMatchObject({ x: t.x, z: t.z }))
  })

  it('가까운 빈 의자에 앉아 테이블을 보고, QT 모드는 아니다 (장소 표시는 기본)', () => {
    const t = CAFE_TABLES[0]
    const target = t.seats[t.seats.length - 1]
    usePlayer.setState({ pos: [t.x + (target[0] - t.x) * 2, t.z + (target[1] - t.z) * 2] })
    sitSpots()[0].run()
    const s = usePlayer.getState()
    expect(s.pos).toEqual(target)
    expect(s.pose).toBe('sit')
    expect(s.seated).toBe(true)
    expect(s.qt).toBe(false)
    expect(s.facing).toBeCloseTo(Math.atan2(t.x - target[0], t.z - target[1]))
    expect(placeLabel('cafe', s.pose, { qt: s.qt })).toEqual({ tag: 'B1', name: '원형커피숍' })
  })

  it('다른 사람이 앉은 의자는 피하고, 모두 차면 가까운 의자', () => {
    const t = CAFE_TABLES[0]
    const target = t.seats[0]
    const from: [number, number] = [t.x + (target[0] - t.x) * 2, t.z + (target[1] - t.z) * 2]
    usePeers.setState({ peers: { x: { id: 'x', pos: [target[0], target[1]], pose: 'sit' } as never } })
    expect(freeSeatFor(t.seats, [target], from)).not.toEqual(target)
    usePlayer.setState({ pos: from })
    sitSpots()[0].run()
    expect(usePlayer.getState().pos).not.toEqual(target)
    expect(freeSeatFor(t.seats, t.seats, from)).toEqual(target)
  })
})
