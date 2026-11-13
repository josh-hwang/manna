import { SARANG_OBSTACLES } from '../world/rooms/sarang/layout'

export type RoomId = 'lobby' | 'sanctuary' | 'prayer'

/** 중심 x,z / 폭 w / 깊이 d (미터) */
export interface Rect { x: number; z: number; w: number; d: number }

/** 걸을 수 없는 직사각형 (x0<x1, z0<z1, 미터) */
export interface Box { x0: number; x1: number; z0: number; z1: number }

export interface Room {
  id: RoomId
  name: string
  floor: Rect
  spawn: [number, number]
  doors: { to: RoomId; at: [number, number] }[]
  obstacles?: Box[]
}

export const CHURCH: { name: string; rooms: Record<RoomId, Room>; liveVideoId: string | null } = {
  name: '양재 온누리교회',
  liveVideoId: null,
  rooms: {
    lobby: {
      id: 'lobby',
      name: '로비',
      floor: { x: 0, z: 0, w: 12, d: 12 },
      spawn: [0, 3],
      doors: [
        { to: 'sanctuary', at: [0, -5] },
        { to: 'prayer', at: [5, 0] },
      ],
      obstacles: [
        { x0: -4.6, x1: -2.6, z0: -1.2, z1: 0.2 }, // 안내 데스크
        { x0: -5.4, x1: -4.6, z0: -5.4, z1: -4.6 }, // 화분
        { x0: 4.6, x1: 5.4, z0: -5.4, z1: -4.6 }, // 화분
      ],
    },
    sanctuary: {
      id: 'sanctuary',
      name: '사랑홀',
      floor: { x: 0, z: 9.05, w: 47, d: 44.7 },
      // 앞으로 당겨 둔 자리: 3인칭 카메라(뒤로 5.4m)가 뒤 벽(z 31.6 클램프)에 눌려 아바타 등에 붙지 않게
      spawn: [0, 26],
      doors: [{ to: 'lobby', at: [0, 30.4] }],
      obstacles: SARANG_OBSTACLES, // 강단·계단·기둥·장의자 섹션 (레퍼런스 block())
    },
    prayer: {
      id: 'prayer',
      name: '기도실',
      floor: { x: 0, z: 0, w: 8, d: 8 },
      spawn: [0, 0],
      doors: [{ to: 'lobby', at: [-3, 0] }],
      obstacles: [{ x0: -1.4, x1: 1.4, z0: -4, z1: -3.1 }], // 제단
    },
  },
}

const MARGIN = 1
/** 장애물 둘레 여유 (레퍼런스 free()와 같은 0.3m) */
export const CLEARANCE = 0.3

/** 바닥 경계에서 1m 안쪽이고, 어떤 장애물의 0.3m 여유 안에도 들지 않아야 걸을 수 있다. */
export function isWalkable(room: Room, x: number, z: number): boolean {
  const { floor } = room
  if (
    Math.abs(x - floor.x) > floor.w / 2 - MARGIN ||
    Math.abs(z - floor.z) > floor.d / 2 - MARGIN
  )
    return false
  for (const o of room.obstacles ?? [])
    if (x > o.x0 - CLEARANCE && x < o.x1 + CLEARANCE && z > o.z0 - CLEARANCE && z < o.z1 + CLEARANCE)
      return false
  return true
}
