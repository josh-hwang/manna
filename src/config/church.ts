import { CAFE_OBSTACLES, cafeFloorY } from '../world/rooms/cafe/layout'
import { LOBBY_OBSTACLES } from '../world/rooms/lobby/layout'
import { SARANG_OBSTACLES } from '../world/rooms/sarang/layout'

export type RoomId = 'lobby' | 'sanctuary' | 'cafe'

/** 중심 x,z / 폭 w / 깊이 d (미터) */
export interface Rect { x: number; z: number; w: number; d: number }

/** 걸을 수 없는 직사각형 (x0<x1, z0<z1, 미터) */
export interface Box { x0: number; x1: number; z0: number; z1: number }

export interface Room {
  id: RoomId
  name: string
  floor: Rect
  /** 'circle'이면 반지름 floor.w/2 */
  shape?: 'rect' | 'circle'
  floorLabel: '1F' | 'B1'
  spawn: [number, number]
  doors: { to: RoomId; at: [number, number] }[]
  /** 다른 방에서 넘어올 때 도착 지점 (없으면 spawn) */
  arrivals?: Partial<Record<RoomId, [number, number]>>
  /** 들어왔을 때(spawn·arrivals) 보는 방향 (y축 라디안, 없으면 π = 북쪽). 3인칭 카메라도 그 등 뒤에서 시작 */
  arriveFacing?: number
  obstacles?: Box[]
  /** 서 있는 곳의 바닥 높이 (없으면 0). 커피숍 가운데 단처럼 한 칸 높은 곳 */
  floorY?: (x: number, z: number) => number
}

export const CHURCH: { name: string; rooms: Record<RoomId, Room> } = {
  name: '양재 온누리교회',
  rooms: {
    lobby: {
      id: 'lobby',
      name: '로비',
      floorLabel: '1F',
      // 1층 로비 (docs/reference/phase2/lobby-layout.html) — 배치는 rooms/lobby/layout.ts
      floor: { x: 0, z: 0, w: 36, d: 28 },
      spawn: [-8, 9], // 회전문 안쪽 (유리벽에서 5m: 3인칭 카메라가 벽 안에서 물러설 자리)
      doors: [
        // 북벽 사랑홀 나무 양문 3개 (어느 문이든 사랑홀 뒤쪽 출입구로)
        { to: 'sanctuary', at: [-10, -13.2] },
        { to: 'sanctuary', at: [0, -13.2] },
        { to: 'sanctuary', at: [10, -13.2] },
        // 동쪽 곡선 계단 → B1 원형커피숍
        { to: 'cafe', at: [15.2, 2] },
      ],
      arrivals: { sanctuary: [0, -10.2], cafe: [12.6, 2] },
      obstacles: LOBBY_OBSTACLES,
    },
    sanctuary: {
      id: 'sanctuary',
      name: '사랑홀',
      floorLabel: '1F',
      floor: { x: 0, z: 9.05, w: 47, d: 44.7 },
      // 앞으로 당겨 둔 자리: 3인칭 카메라(뒤로 5.4m)가 뒤 벽(z 31.6 클램프)에 눌려 아바타 등에 붙지 않게
      spawn: [0, 26],
      doors: [{ to: 'lobby', at: [0, 30.4] }],
      obstacles: SARANG_OBSTACLES, // 강단·계단·기둥·장의자 섹션 (레퍼런스 block())
    },
    cafe: {
      id: 'cafe',
      name: '원형커피숍',
      floorLabel: 'B1',
      floor: { x: 0, z: 0, w: 30, d: 30 },
      shape: 'circle',
      // 계단에서 원 안쪽으로 들어온 둘레 길 (가운데 단 난간 입구 바로 앞, 계단 문에서 2.7m) — 들어오자마자 테이블 가득한 단이 보인다
      spawn: [6.4, -9.3],
      // 원 가장자리(반지름 14) 안쪽에 걸리도록 x를 7.9로 (브리프의 8은 반지름 14.01이라 걷기 불가)
      doors: [{ to: 'lobby', at: [7.9, -11.5] }],
      arrivals: { lobby: [6.4, -9.3] },
      // 계단에서 내려오면 원 가운데(테이블 가득한 단)를 본다
      arriveFacing: Math.atan2(-6.4, 9.3),
      // 둥근 카운터·테이블·둘레 기둥 등 (배치는 rooms/cafe/layout.ts)
      obstacles: CAFE_OBSTACLES,
      floorY: cafeFloorY,
    },
  },
}

const MARGIN = 1
/** 장애물 둘레 여유 (레퍼런스 free()와 같은 0.3m) */
export const CLEARANCE = 0.3

/** 바닥 경계(원형이면 반지름)에서 1m 안쪽이고, 어떤 장애물의 0.3m 여유 안에도 들지 않아야 걸을 수 있다. */
export function isWalkable(room: Room, x: number, z: number): boolean {
  const { floor } = room
  if (room.shape === 'circle') {
    if (Math.hypot(x - floor.x, z - floor.z) > floor.w / 2 - MARGIN) return false
  } else if (
    Math.abs(x - floor.x) > floor.w / 2 - MARGIN ||
    Math.abs(z - floor.z) > floor.d / 2 - MARGIN
  )
    return false
  for (const o of room.obstacles ?? [])
    if (x > o.x0 - CLEARANCE && x < o.x1 + CLEARANCE && z > o.z0 - CLEARANCE && z < o.z1 + CLEARANCE)
      return false
  return true
}
