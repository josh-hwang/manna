import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { CHURCH, isWalkable } from '../config/church'
import { PEWS, SEATED_CAMERA, SEAT_POS, isReservedPew, seatedCameraAt } from './rooms/sarang/layout'
import { PRAYER_SEATS, SANCTUARY_SEATS, SEAT_SPACING, hashId, prayerSeatFor, seatFor } from './seats'

const ids = Array.from({ length: 300 }, () => randomUUID())

describe('seatFor: 사람마다 정해진 자리', () => {
  it('같은 id는 언제나 같은 자리 (결정적)', () => {
    for (const id of ids.slice(0, 20)) {
      expect(seatFor('sanctuary', id)).toEqual(seatFor('sanctuary', id))
    }
    expect(hashId('abc')).toBe(hashId('abc'))
    expect(hashId('abc')).not.toBe(hashId('abd'))
  })

  it('사랑홀 자리는 비워 둔 가운데 앞 장의자 줄 안 (장의자 앞 0.4m)', () => {
    const reserved = PEWS.filter(([x0, , z]) => isReservedPew(x0, z))
    expect(reserved).toHaveLength(4)
    for (const id of ids) {
      const [x, z] = seatFor('sanctuary', id)
      const pew = reserved.find(([x0, x1, pz]) => x > x0 && x < x1 && Math.abs(z - (pz - 0.4)) < 1e-9)
      expect(pew, `${x},${z}`).toBeDefined()
    }
  })

  it('사랑홀 자리 간격은 레퍼런스 군중과 같은 ~0.75m', () => {
    expect(SEAT_SPACING).toBe(0.75)
    expect(SANCTUARY_SEATS.length).toBeGreaterThanOrEqual(30)
    const row = SANCTUARY_SEATS.filter(([x, z]) => z === SANCTUARY_SEATS[0][1] && x < 0).map(([x]) => x)
    for (let i = 1; i < row.length; i++) expect(row[i] - row[i - 1]).toBeCloseTo(0.75)
  })

  it('기도 자리 6개는 사랑홀 강단 앞이고 걸을 수 있는 곳', () => {
    expect(PRAYER_SEATS).toEqual([-5, -3, -1, 1, 3, 5].map((x) => [x, 1.0]))
    for (const [x, z] of PRAYER_SEATS) expect(isWalkable(CHURCH.rooms.sanctuary, x, z)).toBe(true)
  })

  it('prayerSeatFor: 비어 있는 가장 가까운 자리, 다 차면 6자리 중 하나', () => {
    const [x] = prayerSeatFor('a', [], [0, 5])
    expect([-1, 1]).toContain(x)
    expect(prayerSeatFor('a', [[-1, 1.0], [1, 1.0]], [0, 5])[0]).toSatisfy((v: number) => [-3, 3].includes(v))
    const full = prayerSeatFor('a', PRAYER_SEATS, [0, 5])
    expect(PRAYER_SEATS.some(([px, pz]) => px === full[0] && pz === full[1])).toBe(true)
  })

  it('서로 다른 두 사람은 보통 다른 자리', () => {
    let same = 0, n = 0
    for (let i = 0; i + 1 < ids.length; i += 2, n++) {
      const a = seatFor('sanctuary', ids[i]), b = seatFor('sanctuary', ids[i + 1])
      if (a[0] === b[0] && a[1] === b[1]) same++
    }
    expect(same / n).toBeLessThan(0.1)
    expect(new Set(ids.map((id) => seatFor('sanctuary', id).join())).size).toBeGreaterThan(SANCTUARY_SEATS.length * 0.8)
  })

  it('앉은 시점은 자리 기준 (레퍼런스 seat 카메라와 같은 오프셋)', () => {
    expect(seatedCameraAt(SEAT_POS[0], SEAT_POS[1])).toEqual(SEATED_CAMERA)
    expect(seatedCameraAt(2, 3)).toEqual({ position: [2, 1.75, 3.1], lookAt: [2, 8.75, -16.9] })
  })
})
