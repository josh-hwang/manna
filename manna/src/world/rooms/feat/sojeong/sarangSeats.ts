/**
 * 사랑홀 1·2층 어느 장의자·의자에나 앉기 (소정 작업, 사용자 요청 '사랑홀 1,2층 의자 어디에나 앉을 수 있도록').
 * 장의자 줄은 통로에서만 다가갈 수 있으니, 줄마다 통로 쪽 끝에 '여기 앉기' 지점을 둔다.
 * 누르면 그 줄에서 비어 있는(회중·다른 접속자가 없는) 가장 가까운 자리에 앉고, 일어나면 그 통로 끝으로 나온다.
 * 순수 모듈 (three 없음).
 */
import { CHURCH, isWalkable, type RoomId } from '../../../../config/church'
import { SEAT_ROWS } from '../../sarang/balcony'
import { PEWS } from '../../sarang/layout'

export const SEAT_STEP = 0.75
/** 줄 하나: 앉는 자리들 · 통로 끝 서는 곳 */
export interface SeatLine { room: 'sanctuary' | 'sanctuary2f' | 'joy'; seats: [number, number][]; aisles: [number, number][] }

const line = (room: SeatLine['room'], x0: number, x1: number, z: number): SeatLine => {
  const seats: [number, number][] = []
  for (let x = x0 + 0.38; x < x1 - 0.3; x += SEAT_STEP) seats.push([Math.round(x * 100) / 100, z])
  const r = CHURCH.rooms[room]
  const aisles = ([[x0 - 0.7, z], [x1 + 0.7, z]] as [number, number][]).filter((p) => isWalkable(r, ...p))
  return { room, seats, aisles }
}
/** 1층 장의자 (회중처럼 장의자 앞 0.4m) · 2층 장의자·3층 주황 의자 (단 앞선 + 0.5m) */
export const SEAT_LINES: SeatLine[] = [
  ...PEWS.map(([x0, x1, z]) => line('sanctuary', x0, x1, z - 0.4)),
  ...SEAT_ROWS.map((r) => line('sanctuary2f', r.x0, r.x1, r.z + 0.5)),
].filter((l) => l.aisles.length > 0 && l.seats.length > 0)

/** 회중(NPC)이 앉은 자리 — 사랑홀 장면이 만들 때 알려 준다 */
let npcSeats: [number, number][] = []
export const setNpcSeats = (s: [number, number][]) => { npcSeats = s }
const taken = (s: [number, number], others: [number, number][]) => others.some((o) => Math.abs(o[0] - s[0]) < 0.55 && Math.abs(o[1] - s[1]) < 0.35)

/** 그 줄에서 from 에 가장 가까운 빈 자리 (다 찼으면 가장 가까운 자리) */
export function freeSeat(l: SeatLine, from: [number, number], peers: [number, number][] = []): [number, number] {
  const others = [...npcSeats, ...peers]
  const by = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - from[0], a[1] - from[1]) - Math.hypot(b[0] - from[0], b[1] - from[1])
  const free = l.seats.filter((s) => !taken(s, others)).sort(by)
  return free[0] ?? [...l.seats].sort(by)[0]
}

/** 일어날 때 나올 통로 끝 (앉을 때 정한다) */
let standBack: { room: RoomId; at: [number, number] } | null = null
export const setStandBack = (room: RoomId, at: [number, number]) => { standBack = { room, at } }
export function takeStandBack(room: RoomId): [number, number] | null {
  const s = standBack
  standBack = null
  return s && s.room === room ? s.at : null
}
