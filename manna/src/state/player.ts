import { create } from 'zustand'
import type { DrinkId } from '../cafe/drinks'
import { CHURCH, isWalkable, type RoomId } from '../config/church'
import { nearestWalkable, pickArrival, slide } from '../world/movement'
import { isSeamlessDoor } from '../world/seamless'
import { readStart, spawnOf } from './startPlace'

export type Pose = 'stand' | 'sit' | 'kneel'
export type ViewMode = 'first' | 'third'
export type Emote = 'amen' | 'pray' | 'praise' | 'shalom'

export const EMOTES: { id: Emote; label: string; emoji: string }[] = [
  { id: 'amen', label: '아멘', emoji: '🙏' },
  { id: 'pray', label: '기도', emoji: '🤲' },
  { id: 'praise', label: '찬양', emoji: '🙌' },
  { id: 'shalom', label: '샬롬', emoji: '👋' },
]

interface PlayerState {
  room: RoomId
  pos: [number, number]
  /** y축 회전(라디안). 0 = +z를 봄, π = -z(앞쪽 문/제단)를 봄 */
  facing: number
  /** 카메라 시선 yaw(라디안). 0 = 북(-z), -π/2 = 동(+x). 약도 방향 연동용 */
  gazeYaw: number
  viewMode: ViewMode
  /** 탭으로 찍은 목적지. 조이스틱/키 입력이 들어오면 null */
  target: [number, number] | null
  pose: Pose
  /** 아바타 표현 모션 (걸으면 해제) */
  emote: Emote | null
  /** pose !== 'stand' (기존 호출부 호환용으로 함께 저장) */
  seated: boolean
  /** 원형커피숍에서 받은 음료 (손에 든 컵). 다른 방으로 가면 null, 서버에 저장하지 않는다 */
  drink: DrinkId | null
  /** 원형커피숍 QT 테이블에 앉아 QT 중 (장소 라벨 'QT 중'). 일어나거나 방을 옮기면 false */
  qt: boolean
  /** 층이 겹친 계단실에 들어올 때 도착한 층 바닥 높이 (landing.y, 없으면 null) */
  arrivalY: number | null
  /** 현재 서 있는 층 높이 (Controls 에서 갱신, 길잡이 화살표·층간 탐색용) */
  posY: number
  setDrink(d: DrinkId | null): void
  setTarget(p: [number, number] | null): void
  setViewMode(m: ViewMode): void
  toggleView(): void
  setGazeYaw(yaw: number): void
  setEmote(e: Emote | null): void
  triggerEmote(e: Emote): void
  moveBy(dx: number, dz: number): void
  /** pair: 밟은 문의 짝 이름 (있으면 건너편 방 landings[pair] 에 도착) */
  changeRoom(to: RoomId, pair?: string): void
  /** 문을 걸어서 지남. at·facing = 지금 자리 (사랑홀 흰 계단은 그대로 이어 걷는다) */
  walkThrough(to: RoomId, pair: string | undefined, at: [number, number], facing: number): void
  /** 문을 거치지 않고 그 방의 처음 서는 곳(spawn)으로 (메뉴 '바깥부터 둘러보기', 예배 중 사랑홀에서 시작) */
  startAt(room: RoomId): void
  /** qt: QT 테이블에 앉을 때 true */
  sit(opts?: { qt?: boolean }): void
  kneel(): void
  stand(): void
}

/** 시작하는 곳: 처음이면 사랑홀 로비, 다시 오면 지난번 자리 (state/startPlace.ts). 바깥은 메뉴 '바깥부터 둘러보기' */
const START = readStart()

/** 처음 시점: 휴대폰·태블릿(손가락 터치 화면)은 3인칭, 컴퓨터는 1인칭 (사용자 요청) */
function initialViewMode(): ViewMode {
  try {
    return typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches ? 'third' : 'first'
  } catch {
    return 'first'
  }
}

/** 방을 옮길 때 풀리는 것들 */
const ROOM_RESET = { target: null, pose: 'stand', emote: null, seated: false, drink: null, qt: false } as const

/**
 * 내 위치의 "거친" 상태. 매 프레임 위치는 Controls의 ref에서 움직이고,
 * 여기에는 ~10Hz·멈출 때·방 이동 때만 쓴다 (Task 6이 5Hz로 방송).
 */
export const usePlayer = create<PlayerState>((set, get) => ({
  room: START.room,
  pos: START.pos,
  arrivalY: null,
  posY: 0,
  facing: START.facing,
  gazeYaw: START.facing - Math.PI,
  viewMode: initialViewMode(),
  target: null,
  pose: 'stand',
  emote: null,
  seated: false,
  drink: null,
  qt: false,

  setDrink(d) {
    set({ drink: d })
  },

  setTarget(p) {
    set({ target: p })
  },

  setViewMode(m) {
    set({ viewMode: m })
  },

  toggleView() {
    set((s) => ({ viewMode: s.viewMode === 'first' ? 'third' : 'first' }))
  },

  setGazeYaw(yaw) {
    set({ gazeYaw: yaw })
  },

  setEmote(e) {
    set({ emote: e })
  },

  triggerEmote(e) {
    set((s) => ({ emote: s.emote === e ? null : e, target: null }))
  },

  moveBy(dx, dz) {
    const { room, pos, facing, emote } = get()
    const next = slide(CHURCH.rooms[room], pos, dx, dz)
    const moved = next[0] !== pos[0] || next[1] !== pos[1]
    set({ pos: next, facing: moved ? Math.atan2(dx, dz) : facing, emote: moved ? null : emote })
  },

  walkThrough(to, pair, at, facing) {
    const { room: from, target } = get()
    get().changeRoom(to, pair)
    // 사랑홀 흰 계단: 도착 지점으로 옮기지 않고 걷던 자리·방향·목적지 그대로
    if (!isSeamlessDoor(from, to, pair) || !isWalkable(CHURCH.rooms[to], ...at)) return
    set({ pos: at, facing, gazeYaw: facing - Math.PI, target, arrivalY: null, posY: CHURCH.rooms[to].floorY?.(...at) ?? 0 })
  },

  changeRoom(to, pair) {
    const { at, facing, y } = pickArrival(CHURCH.rooms[to], get().room, pair)
    if (y !== undefined) CHURCH.rooms[to].onArrive?.(y)
    const startY = y ?? CHURCH.rooms[to].floorY?.(at[0], at[1]) ?? 0
    set({ room: to, pos: at, arrivalY: y ?? null, posY: startY, facing, gazeYaw: facing - Math.PI, ...ROOM_RESET })
  },

  startAt(room) {
    const { pos, facing } = spawnOf(room)
    const startY = CHURCH.rooms[room].floorY?.(pos[0], pos[1]) ?? 0
    set({ room, pos, arrivalY: null, posY: startY, facing, gazeYaw: facing - Math.PI, ...ROOM_RESET })
  },

  // 앉거나 무릎 꿇으면 하던 몸짓(아멘·찬양 등)은 멈춘다 — 몸짓이 남아 있으면 다리를 펴서 서 있는 것처럼 보였다
  sit(opts) {
    set({ pose: 'sit', seated: true, target: null, qt: !!opts?.qt, emote: null })
  },

  kneel() {
    set({ pose: 'kneel', seated: true, target: null, qt: false, emote: null })
  },

  stand() {
    // 소파처럼 앉는 자리가 걸을 수 없는 곳이면, 보는 쪽(앞) 바닥으로 한 걸음 나와 선다 — 안 그러면 갇혀서 못 움직인다
    const { room, pos, facing } = get()
    const r = CHURCH.rooms[room]
    let next = pos
    if (!isWalkable(r, ...pos)) {
      next = nearestWalkable(r, ...pos)
      for (let d = 0.5; d <= 2.5; d += 0.1) {
        const p: [number, number] = [pos[0] + Math.sin(facing) * d, pos[1] + Math.cos(facing) * d]
        if (isWalkable(r, ...p)) {
          next = p
          break
        }
      }
    }
    set({ pose: 'stand', seated: false, qt: false, pos: next })
  },
}))
