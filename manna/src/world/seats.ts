/**
 * 사람마다 정해진 자리. id 해시로 고르므로 같은 사람은 언제나 같은 자리,
 * 서로 다른 사람은 보통 다른 자리 → 앉거나 무릎 꿇은 사람이 한 점에 겹치지 않는다.
 * 내 앉기·무릎 꿇기도 이 자리를 쓰고, 다른 사람은 방송된 pos(= 그 사람 자리)에 그린다.
 * three 없이 테스트하는 순수 모듈.
 */
import { PEWS, isReservedPew } from './rooms/sarang/layout'

/** 사랑홀 자리 간격 (레퍼런스 군중 0.62~0.85m 간격의 가운데) */
export const SEAT_SPACING = 0.75

/** 비워 둔 가운데 앞 장의자 2줄 × 2섹션. 레퍼런스 군중처럼 장의자 앞 0.4m에 선다 */
export const SANCTUARY_SEATS: [number, number][] = PEWS.filter(([x0, , z]) => isReservedPew(x0, z)).flatMap(
  ([x0, x1, z]) => {
    const out: [number, number][] = []
    for (let x = x0 + 0.38; x < x1 - 0.3; x += SEAT_SPACING) out.push([Math.round(x * 100) / 100, z - 0.4])
    return out
  },
)
/** 사랑홀 강단 계단 앞 기도 자리 6개 (pulpit z<-1.5, 장의자 z>=2.2 사이) */
export const PRAYER_SEATS: [number, number][] = [-5, -3, -1, 1, 3, 5].map((x) => [x, 1.0])

/** FNV-1a 32비트 */
export function hashId(id: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

export function seatFor(_room: 'sanctuary', id: string): [number, number] {
  const [x, z] = SANCTUARY_SEATS[hashId(id) % SANCTUARY_SEATS.length]
  return [x, z]
}

/** 비어 있는 기도 자리 중 from에서 가장 가까운 곳. 다 찼으면 id 해시 자리 */
export function prayerSeatFor(id: string, occupied: [number, number][], from: [number, number]): [number, number] {
  let best: [number, number] | null = null
  let bd = Infinity
  for (const s of PRAYER_SEATS) {
    if (occupied.some((o) => Math.hypot(o[0] - s[0], o[1] - s[1]) < 0.5)) continue
    const d = Math.hypot(s[0] - from[0], s[1] - from[1])
    if (d < bd) { bd = d; best = s }
  }
  const [x, z] = best ?? PRAYER_SEATS[hashId(id) % PRAYER_SEATS.length]
  return [x, z]
}
