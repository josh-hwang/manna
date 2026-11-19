import { CAFE_OBSTACLES, FOYER_ARRIVAL, FOYER_DOOR, cafeFloorY } from '../world/rooms/cafe/layout'
import { FOYER_OBSTACLES, FLOOR as FOYER_FLOOR, GLASS_DOOR, STAIR_DOOR as FOYER_STAIR_DOOR } from '../world/rooms/foyer/layout'
import {
  B1_N, B1_S, DOWN_N as LOBBY_DOWN_N, DOWN_S as LOBBY_DOWN_S, FLOOR as LOBBY_FLOOR, FOOT_N, FOOT_S, HALL_DOORS, LOBBY_OBSTACLES,
  SANCTUARY_ARRIVAL, SE_DOOR, SE_LANDING, SPAWN as LOBBY_SPAWN, UP_N, UP_S, faceCenter, lobbyWalkable,
} from '../world/rooms/lobby/layout'
import {
  DOWN_N as UPPER_DOWN_N, DOWN_S as UPPER_DOWN_S, HEAD_FACE_N, HEAD_FACE_S, HEAD_N, HEAD_S, SARANG_DOORS_2F,
  SPAWN as LOBBY2F_SPAWN, on2F,
} from '../world/rooms/lobby2f/layout'
import {
  BOOK_ARRIVAL, BOOK_DOOR, FOYER_ARRIVAL as PLAZA_FOYER_ARRIVAL, FOYER_DOOR as PLAZA_FOYER_DOOR, PLAZA_FLOOR, PLAZA_OBSTACLES,
} from '../world/rooms/plaza/layout'
import { SARANG_OBSTACLES } from '../world/rooms/sarang/layout'
import {
  DURANNO_1F_OBSTACLES, DURANNO_2F_OBSTACLES, ENTRY_ARRIVAL, ENTRY_DOOR, FLOOR_1F, FLOOR_2F, STAIR_DOWN_DOOR, STAIR_FOOT, STAIR_HEAD,
  STAIR_UP_DOOR, duranno1FFloorY,
} from '../world/rooms/duranno/layout'

export type RoomId = 'lobby' | 'lobby2f' | 'sanctuary' | 'cafe' | 'foyer' | 'plaza' | 'duranno' | 'duranno2f'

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
  /** 바닥 모양 안에서 더 좁게 걸을 수 있는 곳 (곡선 계단·계단실·2F 링처럼 상자로 못 나타내는 곳) */
  walkable?: (x: number, z: number) => boolean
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
      // 교회 약도 1층의 둥근 홀 (docs/reference/phase2/floor-1f.jpg) — 배치는 rooms/lobby/layout.ts
      floor: LOBBY_FLOOR,
      shape: 'circle',
      walkable: lobbyWalkable,
      spawn: LOBBY_SPAWN, // 남쪽 회전문 안쪽
      doors: [
        // 동쪽 호 사랑홀 나무 양문 6개 (어느 문이든 사랑홀 뒤쪽 출입구로)
        ...HALL_DOORS.map((at) => ({ to: 'sanctuary' as const, at })),
        // 서쪽 북서·남서 대칭 곡선 계단: 위로 2F, 계단 밑 계단실로 B1 원형커피숍
        { to: 'lobby2f', at: UP_N, pair: 'lobby-up-n' },
        { to: 'lobby2f', at: UP_S, pair: 'lobby-up-s' },
        { to: 'cafe', at: LOBBY_DOWN_N, pair: 'b1-stair-n' },
        { to: 'cafe', at: LOBBY_DOWN_S, pair: 'b1-stair-s' },
        // 남동 계단 → B1 화평홀·기쁨홀 로비
        { to: 'foyer', at: SE_DOOR, pair: 'foyer-1f' },
      ],
      landings: {
        'lobby-up-n': { at: FOOT_N, facing: faceCenter(FOOT_N) },
        'lobby-up-s': { at: FOOT_S, facing: faceCenter(FOOT_S) },
        'b1-stair-n': { at: B1_N, facing: faceCenter(B1_N) },
        'b1-stair-s': { at: B1_S, facing: faceCenter(B1_S) },
        'foyer-1f': { at: SE_LANDING, facing: faceCenter(SE_LANDING) },
      },
      // pair 없이 들어올 때 (사랑홀 문, 아직 pair 없는 커피숍·foyer 문, HUD 🚪)
      arrivals: { sanctuary: SANCTUARY_ARRIVAL, cafe: B1_N, foyer: SE_LANDING, lobby2f: FOOT_N },
      arriveFacings: { sanctuary: -Math.PI / 2, cafe: faceCenter(B1_N), foyer: faceCenter(SE_LANDING), lobby2f: faceCenter(FOOT_N) },
      obstacles: LOBBY_OBSTACLES,
    },
    lobby2f: {
      id: 'lobby2f',
      name: '로비',
      floorLabel: '2F',
      // 1F 둥근 홀 위 발코니 링 (같은 x·z, 이 방 바닥 = 1F 링 윗면) — rooms/lobby2f/layout.ts
      floor: LOBBY_FLOOR,
      shape: 'circle',
      walkable: on2F,
      spawn: LOBBY2F_SPAWN,
      doors: [
        // 동쪽 양 끝 사랑홀 입구 → (1F) 사랑홀
        ...SARANG_DOORS_2F.map((at) => ({ to: 'sanctuary' as const, at })),
        // 곡선 계단 꼭대기 → 1F 로비 계단 발치
        { to: 'lobby', at: UPPER_DOWN_N, pair: 'lobby-up-n' },
        { to: 'lobby', at: UPPER_DOWN_S, pair: 'lobby-up-s' },
      ],
      landings: {
        'lobby-up-n': { at: HEAD_N, facing: HEAD_FACE_N },
        'lobby-up-s': { at: HEAD_S, facing: HEAD_FACE_S },
      },
      arriveFacing: -Math.PI / 2,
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
        // 동쪽 통로 (예전 화평홀 자리) → B1 화평홀·기쁨홀 로비
        { to: 'foyer', at: FOYER_DOOR },
      ],
      arrivals: { lobby: [6.4, -9.3], foyer: FOYER_ARRIVAL },
      // 1F 로비 북서·남서 계단실에서 내려오면 (Task 6 이 커피숍 북서·남서 계단으로 옮긴다; 지금은 기존 계단 아래)
      landings: {
        'b1-stair-n': { at: [6.4, -9.3], facing: Math.atan2(-6.4, 9.3) },
        'b1-stair-s': { at: [6.4, -9.3], facing: Math.atan2(-6.4, 9.3) },
      },
      // 계단에서 내려오면 원 가운데(테이블 가득한 단)를 본다
      arriveFacing: Math.atan2(-6.4, 9.3),
      // 동쪽 통로로 돌아오면 서쪽(원 가운데)을 본다
      arriveFacings: { foyer: -Math.PI / 2 },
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
      spawn: [-4, 9.3],
      doors: [
        { to: 'cafe', at: FOYER_STAIR_DOOR }, // 남쪽 계단 위 → 원형커피숍
        { to: 'plaza', at: GLASS_DOOR }, // 북쪽 유리 양문 → 두란노 서점 앞 지붕길
        // 1F 로비 남동 계단 (Task 6 이 약도대로 foyer 남쪽 1F 계단으로 다시 놓는다)
        { to: 'lobby', at: [12, 11.8], pair: 'foyer-1f' },
      ],
      arrivals: { cafe: [-4, 9.3], plaza: [7, -9.3] },
      // 1F 로비 남동 계단에서 내려오면 (Task 6 이 foyer 남쪽 1F 계단으로 옮긴다)
      landings: { 'foyer-1f': { at: [12, 9.3], facing: Math.PI } },
      // 계단을 막 내려와 홀(북쪽)을 본다
      arriveFacing: Math.PI,
      // 바깥에서 들어오면 홀(남쪽)을 본다
      arriveFacings: { plaza: 0 },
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
        { to: 'foyer', at: PLAZA_FOYER_DOOR }, // 남쪽 유리 양문 → B1 로비
        { to: 'duranno', at: BOOK_DOOR }, // 북쪽 세로 나무 띠 외벽의 서점 입구
      ],
      arrivals: { foyer: PLAZA_FOYER_ARRIVAL, duranno: BOOK_ARRIVAL },
      // 로비에서 나오면 길 끝 서점(북쪽)을 본다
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
  if (room.walkable && !room.walkable(x, z)) return false
  for (const o of room.obstacles ?? [])
    if (x > o.x0 - CLEARANCE && x < o.x1 + CLEARANCE && z > o.z0 - CLEARANCE && z < o.z1 + CLEARANCE)
      return false
  return true
}
