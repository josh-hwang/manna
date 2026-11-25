import { create } from 'zustand'
import type { DrinkId } from '../cafe/drinks'
import { CHURCH, isWalkable, type RoomId } from '../config/church'
import { nearestWalkable, pickArrival, slide } from '../world/movement'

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
  /** 원형커피숍 QT 테이블에 앉아 QT 중 (장소 라벨 'QT 중'). 일어나거나 방을 옮기면 false */
  qt: boolean
  setDrink(d: DrinkId | null): void
  setTarget(p: [number, number] | null): void
  moveBy(dx: number, dz: number): void
  /** pair: 밟은 문의 짝 이름 (있으면 건너편 방 landings[pair] 에 도착) */
  changeRoom(to: RoomId, pair?: string): void
  /** qt: QT 테이블에 앉을 때 true */
  sit(opts?: { qt?: boolean }): void
  kneel(): void
  stand(): void
}

/**
 * 내 위치의 "거친" 상태. 매 프레임 위치는 Controls의 ref에서 움직이고,
 * 여기에는 ~10Hz·멈출 때·방 이동 때만 쓴다 (Task 6이 5Hz로 방송).
 */
export const usePlayer = create<PlayerState>((set, get) => ({
  // 앱을 열면 교회 바깥 지상주차장에서 시작해 계단·광장을 지나 사랑홀 로비로 들어간다
  room: 'outside',
  pos: [...CHURCH.rooms.outside.spawn],
  facing: CHURCH.rooms.outside.arriveFacing ?? Math.PI,
  target: null,
  pose: 'stand',
  seated: false,
  drink: null,
  qt: false,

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

  changeRoom(to, pair) {
    const { at, facing } = pickArrival(CHURCH.rooms[to], get().room, pair)
    set({ room: to, pos: at, facing, target: null, pose: 'stand', seated: false, drink: null, qt: false })
  },

  sit(opts) {
    set({ pose: 'sit', seated: true, target: null, qt: !!opts?.qt })
  },

  kneel() {
    set({ pose: 'kneel', seated: true, target: null, qt: false })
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
