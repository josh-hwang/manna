import { create } from 'zustand'
import type { DrinkId } from '../cafe/drinks'
import { CHURCH, type RoomId } from '../config/church'
import { slide } from '../world/movement'

export type Pose = 'stand' | 'sit' | 'kneel'

interface PlayerState {
  room: RoomId
  pos: [number, number]
  /** y축 회전(라디안). 0 = +z를 봄, π = -z(앞쪽 문/제단)를 봄 */
  facing: number
  /** 탭으로 찍은 목적지. 조이스틱/키 입력이 들어오면 null */
  target: [number, number] | null
  pose: Pose
  /** pose !== 'stand' (기존 호출부 호환용으로 함께 저장) */
  seated: boolean
  /** 원형커피숍에서 받은 음료 (손에 든 컵). 다른 방으로 가면 null, 서버에 저장하지 않는다 */
  drink: DrinkId | null
  setDrink(d: DrinkId | null): void
  setTarget(p: [number, number] | null): void
  moveBy(dx: number, dz: number): void
  changeRoom(to: RoomId): void
  sit(): void
  kneel(): void
  stand(): void
}

/**
 * 내 위치의 "거친" 상태. 매 프레임 위치는 Controls의 ref에서 움직이고,
 * 여기에는 ~10Hz·멈출 때·방 이동 때만 쓴다 (Task 6이 5Hz로 방송).
 */
export const usePlayer = create<PlayerState>((set, get) => ({
  room: 'lobby',
  pos: [...CHURCH.rooms.lobby.spawn],
  facing: Math.PI,
  target: null,
  pose: 'stand',
  seated: false,
  drink: null,

  setDrink(d) {
    set({ drink: d })
  },

  setTarget(p) {
    set({ target: p })
  },

  moveBy(dx, dz) {
    const { room, pos, facing } = get()
    const next = slide(CHURCH.rooms[room], pos, dx, dz)
    const moved = next[0] !== pos[0] || next[1] !== pos[1]
    set({ pos: next, facing: moved ? Math.atan2(dx, dz) : facing })
  },

  changeRoom(to) {
    const from = get().room
    const dest = CHURCH.rooms[to]
    const at = dest.arrivals?.[from] ?? dest.spawn
    set({ room: to, pos: [at[0], at[1]], facing: dest.arriveFacing ?? Math.PI, target: null, pose: 'stand', seated: false, drink: null })
  },

  sit() {
    set({ pose: 'sit', seated: true, target: null })
  },

  kneel() {
    set({ pose: 'kneel', seated: true, target: null })
  },

  stand() {
    set({ pose: 'stand', seated: false })
  },
}))
