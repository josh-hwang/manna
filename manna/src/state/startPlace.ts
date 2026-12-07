/**
 * 앱을 열었을 때 시작하는 곳.
 * - 처음 오면: 사랑홀 로비 (사랑홀·2층·B1 커피숍으로 다 이어지는 가운데)
 * - 다시 오면: 지난번에 있던 곳 (RESUME_DAYS 일 안에 다녀갔을 때)
 * - 실시간 예배 중이면: 사랑홀 안 (useStartPlace 가 예배 정보를 받으면 옮긴다)
 * 지난 위치는 이 브라우저에만 남긴다 (localStorage, 못 쓰면 그냥 로비에서 시작).
 */
import { CHURCH, isWalkable, type RoomId } from '../config/church'
import { nearestWalkable } from '../world/movement'

export const LAST_PLACE_KEY = 'manna_last_place'
/** 이보다 오래 지나서 오면 처음처럼 로비에서 */
export const RESUME_DAYS = 14
export const FIRST_ROOM: RoomId = 'lobby'
/** 실시간 예배 중이면 여기서 시작 */
export const WORSHIP_ROOM: RoomId = 'sanctuary'

export interface SavedPlace { room: RoomId; pos: [number, number]; facing: number; at: number }
export interface StartPlace { room: RoomId; pos: [number, number]; facing: number; reason: 'first' | 'resume' }

type Store = Pick<Storage, 'getItem' | 'setItem'>

/** localStorage 가 없거나(사생활 보호 모드·테스트) 막혀 있으면 null */
export function safeStorage(): Store | null {
  try {
    const s = globalThis.localStorage
    return s && typeof s.getItem === 'function' ? s : null
  } catch {
    return null
  }
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

/** 저장된 글을 읽는다. 모양이 틀리거나 없는 방이면 null */
export function parseSaved(raw: string | null): SavedPlace | null {
  if (!raw) return null
  try {
    const v = JSON.parse(raw) as Partial<SavedPlace>
    if (typeof v.room !== 'string' || !(v.room in CHURCH.rooms)) return null
    if (!Array.isArray(v.pos) || !isNum(v.pos[0]) || !isNum(v.pos[1]) || !isNum(v.facing) || !isNum(v.at)) return null
    return { room: v.room, pos: [v.pos[0], v.pos[1]], facing: v.facing, at: v.at }
  } catch {
    return null
  }
}

/** 그 방에 처음 들어올 때 서는 곳·보는 방향 */
export function spawnOf(room: RoomId): Omit<StartPlace, 'reason'> {
  const r = CHURCH.rooms[room]
  return { room, pos: [r.spawn[0], r.spawn[1]], facing: r.arriveFacing ?? Math.PI }
}

/** 저장된 곳이 RESUME_DAYS 안이면 거기서 (걸을 수 없는 자리면 가장 가까운 바닥), 아니면 로비 */
export function pickStart(saved: SavedPlace | null, now: number): StartPlace {
  if (saved && now - saved.at >= 0 && now - saved.at < RESUME_DAYS * 86_400_000) {
    const r = CHURCH.rooms[saved.room]
    const pos = isWalkable(r, ...saved.pos) ? saved.pos : nearestWalkable(r, ...saved.pos)
    return { room: saved.room, pos, facing: saved.facing, reason: 'resume' }
  }
  return { ...spawnOf(FIRST_ROOM), reason: 'first' }
}

export function readStart(store: Store | null = safeStorage(), now = Date.now()): StartPlace {
  let raw: string | null = null
  try { raw = store?.getItem(LAST_PLACE_KEY) ?? null } catch { /* 못 읽으면 처음처럼 */ }
  return pickStart(parseSaved(raw), now)
}

export function savePlace(p: { room: RoomId; pos: [number, number]; facing: number }, store: Store | null = safeStorage(), now = Date.now()): void {
  const v: SavedPlace = { room: p.room, pos: [Math.round(p.pos[0] * 100) / 100, Math.round(p.pos[1] * 100) / 100], facing: Math.round(p.facing * 1000) / 1000, at: now }
  try { store?.setItem(LAST_PLACE_KEY, JSON.stringify(v)) } catch { /* 저장 못 해도 동작에는 지장 없다 */ }
}
