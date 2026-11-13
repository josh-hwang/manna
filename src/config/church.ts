export type RoomId = 'lobby' | 'sanctuary' | 'prayer'

/** 중심 x,z / 폭 w / 깊이 d (미터) */
export interface Rect { x: number; z: number; w: number; d: number }

export interface Room {
  id: RoomId
  name: string
  floor: Rect
  spawn: [number, number]
  doors: { to: RoomId; at: [number, number] }[]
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
    },
    sanctuary: {
      id: 'sanctuary',
      name: '본당',
      floor: { x: 0, z: 0, w: 16, d: 24 },
      spawn: [0, 10],
      doors: [{ to: 'lobby', at: [0, 11] }],
    },
    prayer: {
      id: 'prayer',
      name: '기도실',
      floor: { x: 0, z: 0, w: 8, d: 8 },
      spawn: [0, 0],
      doors: [{ to: 'lobby', at: [-3, 0] }],
    },
  },
}

const MARGIN = 1

/** 바닥 경계에서 1m 안쪽만 걸을 수 있다. */
export function isWalkable(room: Room, x: number, z: number): boolean {
  const { floor } = room
  return (
    Math.abs(x - floor.x) <= floor.w / 2 - MARGIN &&
    Math.abs(z - floor.z) <= floor.d / 2 - MARGIN
  )
}
