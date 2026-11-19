import { CAFE_OBSTACLES, FOYER_ARRIVAL, PASSAGES, cafeFloorY } from '../world/rooms/cafe/layout'
import {
  CAFE_ARRIVAL as FOYER_CAFE_ARRIVAL, CAFE_STAIRS, FOYER_OBSTACLES, FLOOR as FOYER_FLOOR, GLASS_DOOR, PLAZA_ARRIVAL as FOYER_PLAZA_ARRIVAL,
} from '../world/rooms/foyer/layout'
import { LOBBY_OBSTACLES } from '../world/rooms/lobby/layout'
import {
  BOOK_ARRIVAL, BOOK_DOOR, FOYER_ARRIVAL as PLAZA_FOYER_ARRIVAL, FOYER_DOOR as PLAZA_FOYER_DOOR, PLAZA_FLOOR, PLAZA_OBSTACLES,
} from '../world/rooms/plaza/layout'
import { SARANG_OBSTACLES } from '../world/rooms/sarang/layout'
import {
  DURANNO_1F_OBSTACLES, DURANNO_2F_OBSTACLES, ENTRY_ARRIVAL, ENTRY_DOOR, FLOOR_1F, FLOOR_2F, STAIR_DOWN_DOOR, STAIR_FOOT, STAIR_HEAD,
  STAIR_UP_DOOR, duranno1FFloorY,
} from '../world/rooms/duranno/layout'

export type RoomId = 'lobby' | 'sanctuary' | 'cafe' | 'foyer' | 'plaza' | 'duranno' | 'duranno2f'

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
  floorLabel: '1F' | 'B1' | '2F'
  spawn: [number, number]
  /** pair: 서로 이어진 두 문이 같은 이름을 쓴다 → 건너편 방의 landings[pair] 에 도착 */
  doors: { to: RoomId; at: [number, number]; pair?: string }[]
  /** 이 방에 있는 pair 문의 이 방 쪽 도착 지점·방향 */
  landings?: Record<string, { at: [number, number]; facing: number }>
  /** 다른 방에서 넘어올 때 도착 지점 (없으면 spawn) */
  arrivals?: Partial<Record<RoomId, [number, number]>>
  /** 들어왔을 때(spawn·arrivals) 보는 방향 (y축 라디안, 없으면 π = 북쪽). 3인칭 카메라도 그 등 뒤에서 시작 */
  arriveFacing?: number
  /** 특정 방에서 넘어왔을 때만 다르게 보는 방향 (없으면 arriveFacing) */
  arriveFacings?: Partial<Record<RoomId, number>>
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
      doors: [
        { to: 'lobby', at: [7.9, -11.5] },
        // 커피 카운터 양옆 통로 2개 → B1 화평홀·기쁨홀 로비 (오른편 = 남쪽 계단, 왼편 = 북쪽 계단)
        ...PASSAGES.map((p) => ({ to: 'foyer' as const, at: p.door, pair: p.pair })),
      ],
      arrivals: { lobby: [6.4, -9.3], foyer: FOYER_ARRIVAL },
      // 로비에서 어느 계단으로 올라왔는지에 따라 그 통로 앞 (원 가운데를 본다)
      landings: Object.fromEntries(PASSAGES.map((p) => [p.pair, { at: p.arrival, facing: Math.atan2(-p.arrival[0], -p.arrival[1]) }])),
      // 계단에서 내려오면 원 가운데(테이블 가득한 단)를 본다
      arriveFacing: Math.atan2(-6.4, 9.3),
      // 화평홀·기쁨홀 통로(카운터 오른편)로 돌아오면 원 가운데를 본다
      arriveFacings: { foyer: Math.atan2(-FOYER_ARRIVAL[0], -FOYER_ARRIVAL[1]) },
      // 둥근 카운터·테이블·둘레 기둥 등 (배치는 rooms/cafe/layout.ts)
      obstacles: CAFE_OBSTACLES,
      floorY: cafeFloorY,
    },
    foyer: {
      id: 'foyer',
      name: '화평홀 · 기쁨홀 로비',
      floorLabel: 'B1',
      // 커피숍에서 계단을 내려와 화평홀·기쁨홀 앞을 지나 바깥 유리 양문까지 (배치는 rooms/foyer/layout.ts)
      floor: FOYER_FLOOR,
      spawn: FOYER_CAFE_ARRIVAL,
      doors: [
        // 서쪽 벽 계단 2개 위 → 원형커피숍 카운터 양옆 통로 (남쪽 계단 = 카운터 오른편, 북쪽 계단 = 왼편)
        ...CAFE_STAIRS.map((c) => ({ to: 'cafe' as const, at: c.door, pair: c.pair })),
        { to: 'plaza', at: GLASS_DOOR }, // 남동 로비 유리 양문 → 지상주차장 · 두란노 서점 앞 지붕길 (약도)
      ],
      arrivals: { cafe: FOYER_CAFE_ARRIVAL, plaza: FOYER_PLAZA_ARRIVAL },
      // 커피숍 어느 통로로 내려왔는지에 따라 그 계단 발치 (복도 동쪽을 본다)
      landings: Object.fromEntries(CAFE_STAIRS.map((c) => [c.pair, { at: c.arrival, facing: Math.PI / 2 }])),
      // 계단을 막 내려오면 복도 동쪽(화평홀·기쁨홀·유리 양문 쪽)을 본다 — 약도 노란 길
      arriveFacing: Math.PI / 2,
      // 바깥에서 남동 유리 양문으로 들어오면 홀(북쪽)을 본다
      arriveFacings: { plaza: Math.PI },
      obstacles: FOYER_OBSTACLES,
    },
    plaza: {
      id: 'plaza',
      name: '두란노 서점 앞',
      floorLabel: '1F',
      // 바깥 지붕길 + 광장 가장자리 띠만 걷는다 (광장·주택가는 보이기만) — 배치는 rooms/plaza/layout.ts
      floor: PLAZA_FLOOR,
      spawn: PLAZA_FOYER_ARRIVAL,
      doors: [
        { to: 'foyer', at: PLAZA_FOYER_DOOR }, // 서쪽 건물 벽 유리 양문 (서점 바로 옆) → B1 로비
        { to: 'duranno', at: BOOK_DOOR }, // 북쪽 세로 나무 띠 외벽의 서점 입구
      ],
      arrivals: { foyer: PLAZA_FOYER_ARRIVAL, duranno: BOOK_ARRIVAL },
      // 로비에서 나오면 바로 옆 서점 입구(북쪽)를 본다
      arriveFacing: Math.PI,
      // 서점에서 나오면 로비 쪽(남쪽)을 본다
      arriveFacings: { duranno: 0 },
      obstacles: PLAZA_OBSTACLES,
    },
    duranno: {
      id: 'duranno',
      name: '두란노 서점',
      floorLabel: '1F',
      // 사용자 시안 docs/reference/duranno.html 1F 그대로 (배치는 rooms/duranno/layout.ts)
      floor: FLOOR_1F,
      spawn: ENTRY_ARRIVAL,
      doors: [
        { to: 'plaza', at: ENTRY_DOOR }, // 앞벽 유리문 → 두란노 서점 앞
        { to: 'duranno2f', at: STAIR_UP_DOOR }, // WHY JESUS 계단참에서 직선 계단 첫 단 → 2F
      ],
      arrivals: { plaza: ENTRY_ARRIVAL, duranno2f: STAIR_FOOT },
      // 입구에서 매장 안쪽(북쪽)을 본다
      arriveFacing: Math.PI,
      // 계단을 내려오면 매장(입구 쪽)을 본다
      arriveFacings: { duranno2f: 0 },
      obstacles: DURANNO_1F_OBSTACLES,
      floorY: duranno1FFloorY,
    },
    duranno2f: {
      id: 'duranno2f',
      name: '카페 · Coffee & Tea & Bread',
      floorLabel: '2F',
      // 시안 2F (y 만 4.5 내림) — 카페 + 계단 도착 로비 + 41 세미나실
      floor: FLOOR_2F,
      spawn: STAIR_HEAD,
      doors: [{ to: 'duranno', at: STAIR_DOWN_DOOR }], // 계단 꼭대기 → 1F
      arrivals: { duranno: STAIR_HEAD },
      // 계단을 올라와 카페(입구 쪽 +z)를 본다
      arriveFacing: 0,
      obstacles: DURANNO_2F_OBSTACLES,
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
