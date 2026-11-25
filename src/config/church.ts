import { CAFE_OBSTACLES, CAFE_STAIRS, cafeFloorY, cafeWalkable, stairArrive as cafeStairArrive, stairDoor as cafeStairDoorAt, stairLanding as cafeLanding } from '../world/rooms/cafe/layout'
import {
  CAFE_STAIRS as FOYER_CAFE_STAIRS, FOYER_OBSTACLES, FLOOR as FOYER_FLOOR, GLASS_ARRIVAL, GLASS_DOOR, STAIR_ARRIVAL as FOYER_1F_ARRIVAL,
  cafeStairArrival, cafeStairDoor,
} from '../world/rooms/foyer/layout'
import { HP_DOORS, JOY_DOORS } from '../world/rooms/foyer/layout'
import {
  BOOKSTORE_DOOR as OUTSIDE_BOOKSTORE_DOOR, BOOKSTORE_LANDING as OUTSIDE_BOOKSTORE_LANDING, FLOOR as OUTSIDE_FLOOR, OUTSIDE_OBSTACLES, SPAWN as OUTSIDE_SPAWN,
  outsideFloorY, outsideWalkable,
} from '../world/rooms/outside/layout'
import { DOORS as JOY_HALL_DOORS, FLOOR as JOY_FLOOR, JOY_OBSTACLES } from '../world/rooms/joy/layout'
import { DOORS as HWAPYEONG_DOORS, FLOOR as HWAPYEONG_FLOOR, HWAPYEONG_OBSTACLES } from '../world/rooms/hwapyeong/layout'
import {
  B1_N, B1_S, DOWN_N as LOBBY_DOWN_N, DOWN_S as LOBBY_DOWN_S, FLOOR as LOBBY_FLOOR, FOOT_N, HALL_DOORS, LOBBY_OBSTACLES,
  SANCTUARY_ARRIVAL, SPAWN as LOBBY_SPAWN, UP_N, UP_S, PLAZA_DOORS, SPIRAL_N, SPIRAL_S, STAIR_MID_N, STAIR_MID_S, STAIR_SWAP_DOWN, faceTo, facadeX, lobbyFloorY, lobbyWalkable, stairDownFacing,
} from '../world/rooms/lobby/layout'
import {
  DOWN_N as UPPER_DOWN_N, DOWN_S as UPPER_DOWN_S, HEAD_FACE_N, HEAD_FACE_S, HEAD_N, HEAD_S, SARANG_DOORS_2F,
  SPAWN as LOBBY2F_SPAWN, LOBBY2F_OBSTACLES, lobby2FFloorY, lobby2FWalkable,
} from '../world/rooms/lobby2f/layout'
import {
  BOOK_ARRIVAL, BOOK_DOOR, PARKING_DOOR as PLAZA_PARKING_DOOR, FOYER_ARRIVAL as PLAZA_FOYER_ARRIVAL, FOYER_DOOR as PLAZA_FOYER_DOOR, PLAZA_FLOOR, PLAZA_OBSTACLES,
} from '../world/rooms/plaza/layout'
import { SARANG_OBSTACLES } from '../world/rooms/sarang/layout'
import {
  DOOR_N as SARANG2F_DOOR_N, DOOR_S as SARANG2F_DOOR_S, LAND_N as SARANG2F_LAND_N, LAND_S as SARANG2F_LAND_S,
  SPAWN as SARANG2F_SPAWN, onSarangBalcony,
} from '../world/rooms/sarang2f/layout'
import {
  DURANNO_1F_OBSTACLES, DURANNO_2F_OBSTACLES, ENTRY_ARRIVAL, ENTRY_DOOR, FLOOR_1F, FLOOR_2F, STAIR_DOWN_DOOR, STAIR_FOOT, STAIR_HEAD,
  STAIR_UP_DOOR, duranno1FFloorY, duranno2FFloorY,
} from '../world/rooms/duranno/layout'

export type RoomId = 'lobby' | 'lobby2f' | 'sanctuary' | 'sanctuary2f' | 'hwapyeong' | 'joy' | 'outside' | 'cafe' | 'foyer' | 'plaza' | 'duranno' | 'duranno2f'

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
  /** 카메라도 바닥 높이(floorY)를 따라 올라간다 (계단·광장처럼 높이 차이가 큰 바깥) */
  cameraFollowsFloor?: boolean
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
      // 사랑홀 로비: 광장 쪽 청동틀 유리문(서) ↔ 사랑홀 입구 6(동), 남북 끝에 대칭 곡선 계단 — 배치는 rooms/lobby/layout.ts
      floor: LOBBY_FLOOR,
      walkable: lobbyWalkable,
      // 곡선 계단을 걸어 오르내린다: 디딤판 높이 + 카메라도 따라 올라간다
      floorY: lobbyFloorY,
      cameraFollowsFloor: true,
      spawn: LOBBY_SPAWN, // 가운데 유리문 안쪽
      arriveFacing: Math.PI / 2, // 처음엔 사랑홀 정문(동)을 본다
      doors: [
        // 동쪽 벽 사랑홀 나무 양문 6개 (어느 문이든 사랑홀 뒤쪽 출입구로)
        ...HALL_DOORS.map((at) => ({ to: 'sanctuary' as const, at })),
        // 남북 끝 대칭 곡선 계단을 걸어 올라 꼭대기 → 2F 로비 (같은 계단 위로 이어진다)
        { to: 'lobby2f', at: UP_N, pair: 'lobby-up-n' },
        { to: 'lobby2f', at: UP_S, pair: 'lobby-up-s' },
        // 남북 끝 계단실 → B1 원형커피숍 (북서·남서 계단)
        { to: 'cafe', at: LOBBY_DOWN_N, pair: 'b1-stair-n' },
        { to: 'cafe', at: LOBBY_DOWN_S, pair: 'b1-stair-s' },
        // 청동틀 유리문 5곳 → 바깥 광장
        ...PLAZA_DOORS.map((d): Room['doors'][number] => ({ to: 'outside', at: [facadeX(d.z) + 0.8, d.z], pair: d.pair })),
      ],
      landings: {
        // 2F 에서 계단을 내려오면 1F 의 같은 계단 위에 이어서 (내려가는 쪽을 본다)
        'lobby-up-n': { at: STAIR_MID_N, facing: stairDownFacing(SPIRAL_N, STAIR_SWAP_DOWN) },
        'lobby-up-s': { at: STAIR_MID_S, facing: stairDownFacing(SPIRAL_S, STAIR_SWAP_DOWN) },
        'b1-stair-n': { at: B1_N, facing: faceTo(B1_N, SANCTUARY_ARRIVAL) },
        'b1-stair-s': { at: B1_S, facing: faceTo(B1_S, SANCTUARY_ARRIVAL) },
        // 바깥 광장에서 유리문으로 들어오면 사랑홀 정문 쪽(동)을 본다
        ...Object.fromEntries(PLAZA_DOORS.map((d) => [d.pair, { at: [facadeX(d.z) + 2.8, d.z] as [number, number], facing: Math.PI / 2 }])),
      },
      // pair 없이 들어올 때 (사랑홀 문, HUD 🚪)
      arrivals: { sanctuary: SANCTUARY_ARRIVAL, cafe: B1_N, lobby2f: FOOT_N },
      arriveFacings: { sanctuary: -Math.PI / 2, cafe: faceTo(B1_N, SANCTUARY_ARRIVAL), lobby2f: Math.PI / 2 },
      obstacles: LOBBY_OBSTACLES,
    },
    lobby2f: {
      id: 'lobby2f',
      name: '로비',
      floorLabel: '2F',
      // 1F 사랑홀 로비 위 ㄷ자 발코니 (같은 x·z, 이 방 바닥 = 1F 발코니 윗면) — rooms/lobby2f/layout.ts
      floor: LOBBY_FLOOR,
      walkable: lobby2FWalkable,
      floorY: lobby2FFloorY,
      // 영상 속 모임 의자·TV 장·강대상·나무 기둥·세족 조각상·스탠딩 테이블
      obstacles: LOBBY2F_OBSTACLES,
      cameraFollowsFloor: true,
      spawn: LOBBY2F_SPAWN,
      doors: [
        // 사랑홀 쪽 벽 남북 끝 사랑홀 입구 → 사랑홀 2층 (뒤 발코니)
        { to: 'sanctuary2f', at: SARANG_DOORS_2F[0], pair: 'sarang-2f-n' },
        { to: 'sanctuary2f', at: SARANG_DOORS_2F[1], pair: 'sarang-2f-s' },
        // 곡선 계단을 걸어 내려가다 → 1F 로비 같은 계단 위로 이어진다
        { to: 'lobby', at: UPPER_DOWN_N, pair: 'lobby-up-n' },
        { to: 'lobby', at: UPPER_DOWN_S, pair: 'lobby-up-s' },
      ],
      landings: {
        'lobby-up-n': { at: HEAD_N, facing: HEAD_FACE_N },
        'lobby-up-s': { at: HEAD_S, facing: HEAD_FACE_S },
        // 사랑홀 2층에서 나오면 그 입구 앞, 유리문 쪽(서)을 본다
        'sarang-2f-n': { at: [SARANG_DOORS_2F[0][0] - 2, SARANG_DOORS_2F[0][1]], facing: -Math.PI / 2 },
        'sarang-2f-s': { at: [SARANG_DOORS_2F[1][0] - 2, SARANG_DOORS_2F[1][1]], facing: -Math.PI / 2 },
      },
      arriveFacing: Math.PI / 2,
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
    sanctuary2f: {
      id: 'sanctuary2f',
      name: '사랑홀',
      floorLabel: '2F',
      // 사랑홀 뒤·옆 발코니 (같은 x·z, 이 방 바닥 = 발코니 윗면) — rooms/sarang2f/layout.ts
      floor: { x: 0, z: 9.05, w: 47, d: 44.7 },
      walkable: onSarangBalcony,
      spawn: SARANG2F_SPAWN,
      doors: [
        { to: 'lobby2f', at: SARANG2F_DOOR_N, pair: 'sarang-2f-n' },
        { to: 'lobby2f', at: SARANG2F_DOOR_S, pair: 'sarang-2f-s' },
      ],
      landings: {
        'sarang-2f-n': { at: SARANG2F_LAND_N, facing: Math.PI },
        'sarang-2f-s': { at: SARANG2F_LAND_S, facing: Math.PI },
      },
      arriveFacing: Math.PI, // 강단을 본다
    },
    cafe: {
      id: 'cafe',
      name: '원형커피숍',
      floorLabel: 'B1',
      // 원 안 + 둘레 계단 4개 끝까지 (걸을 수 있는 곳은 cafeWalkable)
      floor: { x: 0, z: 0, w: 44, d: 44 },
      shape: 'circle',
      walkable: cafeWalkable,
      cameraFollowsFloor: true,
      // 교회 약도 B1: 북서·남서 계단 → 1F 로비, 북동·남동 계단 → 화평홀·기쁨홀 로비 (배치는 rooms/cafe/layout.ts)
      doors: CAFE_STAIRS.map((s) => ({ to: s.to, at: cafeStairDoorAt(s), pair: s.pair })),
      // 건너편 방 계단에서 이어져 이 계단 위에 선다, 원 가운데(계단 아래) 쪽을 본다
      landings: Object.fromEntries(CAFE_STAIRS.map((s) => {
        const at = cafeStairArrive(s)
        return [s.pair, { at, facing: Math.atan2(-at[0], -at[1]) }]
      })),
      spawn: cafeLanding(CAFE_STAIRS[0]),
      arrivals: { lobby: cafeLanding(CAFE_STAIRS[0]), foyer: cafeLanding(CAFE_STAIRS[2]) },
      arriveFacing: Math.atan2(-cafeLanding(CAFE_STAIRS[0])[0], -cafeLanding(CAFE_STAIRS[0])[1]),
      arriveFacings: { foyer: Math.atan2(-cafeLanding(CAFE_STAIRS[2])[0], -cafeLanding(CAFE_STAIRS[2])[1]) },
      // 둥근 카운터·테이블·둘레 기둥 등
      obstacles: CAFE_OBSTACLES,
      floorY: cafeFloorY,
    },
    foyer: {
      id: 'foyer',
      name: '화평홀 · 기쁨홀 로비',
      floorLabel: 'B1',
      // 교회 약도 B1: 화평홀 동쪽 남북 복도 (배치는 rooms/foyer/layout.ts)
      floor: FOYER_FLOOR,
      spawn: cafeStairArrival(FOYER_CAFE_STAIRS[0].z),
      doors: [
        // 서쪽 북서·남서 계단 → 원형커피숍 북동·남동 계단
        ...FOYER_CAFE_STAIRS.map((c) => ({ to: 'cafe' as const, at: cafeStairDoor(c.z), pair: c.pair })),
        // 남동 유리 양문 → 지상주차장 · 두란노 서점 앞 지붕길
        { to: 'plaza', at: GLASS_DOOR },
        // 화평홀 출입문 4곳 → 화평홀 안
        ...HP_DOORS.map((d) => ({ to: 'hwapyeong' as const, at: d.at, pair: d.pair })),
        // 기쁨홀 출입문 3곳 → 기쁨홀 안
        ...JOY_DOORS.map((d) => ({ to: 'joy' as const, at: d.at, pair: d.pair })),
      ],
      landings: {
        ...Object.fromEntries(FOYER_CAFE_STAIRS.map((c) => [c.pair, { at: cafeStairArrival(c.z), facing: Math.PI / 2 }])),
        // 화평홀에서 나오면 그 문 앞, 복도 쪽을 본다
        ...Object.fromEntries([...HP_DOORS, ...JOY_DOORS].map((d) => [d.pair, { at: d.land, facing: d.face }])),
      },
      arrivals: { cafe: cafeStairArrival(FOYER_CAFE_STAIRS[0].z), lobby: FOYER_1F_ARRIVAL, plaza: GLASS_ARRIVAL, hwapyeong: HP_DOORS[3].land, joy: JOY_DOORS[1].land },
      // 커피숍 계단을 내려오면 복도(동쪽)를 본다
      arriveFacing: Math.PI / 2,
      // 1F 에서 내려오거나 바깥에서 들어오면 복도(북쪽)를 본다
      arriveFacings: { lobby: Math.PI, plaza: Math.PI },
      obstacles: FOYER_OBSTACLES,
    },
    hwapyeong: {
      id: 'hwapyeong',
      name: '화평홀',
      floorLabel: 'B1',
      // 화평홀 내부 (사용자가 보낸 영상) — 배치는 rooms/hwapyeong/layout.ts
      floor: HWAPYEONG_FLOOR,
      spawn: HWAPYEONG_DOORS[3].land,
      doors: HWAPYEONG_DOORS.map((d) => ({ to: 'foyer' as const, at: d.at, pair: d.pair })),
      landings: Object.fromEntries(HWAPYEONG_DOORS.map((d) => [d.pair, { at: d.land, facing: d.face }])),
      arriveFacing: Math.PI,
      obstacles: HWAPYEONG_OBSTACLES,
    },
    joy: {
      id: 'joy',
      name: '기쁨홀',
      floorLabel: 'B1',
      // 기쁨홀 내부 (사용자가 보낸 영상) — 배치는 rooms/joy/layout.ts
      floor: JOY_FLOOR,
      spawn: JOY_HALL_DOORS[1].land,
      doors: JOY_HALL_DOORS.map((d) => ({ to: 'foyer' as const, at: d.at, pair: d.pair })),
      landings: Object.fromEntries(JOY_HALL_DOORS.map((d) => [d.pair, { at: d.land, facing: d.face }])),
      arriveFacing: Math.PI / 2, // 무대를 본다
      obstacles: JOY_OBSTACLES,
    },
    outside: {
      id: 'outside',
      name: '사랑홀 앞 광장',
      floorLabel: '1F',
      // 교회 바깥: 지상주차장 → 넓은 돌계단 → 둥근 광장 → 사랑홀 로비 유리문 (rooms/outside/layout.ts)
      floor: OUTSIDE_FLOOR,
      walkable: outsideWalkable,
      floorY: outsideFloorY,
      cameraFollowsFloor: true,
      spawn: OUTSIDE_SPAWN,
      arriveFacing: Math.PI, // 주차장에서 계단(북쪽)을 본다
      doors: [
        // 사랑홀 로비 청동틀 유리문 5곳
        ...PLAZA_DOORS.map((d): Room['doors'][number] => ({ to: 'lobby', at: [facadeX(d.z) - 1, d.z], pair: d.pair })),
        // 주차장 남쪽 끝 유리문 → 두란노 서점 앞 지붕길
        { to: 'plaza', at: OUTSIDE_BOOKSTORE_DOOR, pair: 'parking-bookstore' },
      ],
      landings: {
        ...Object.fromEntries(PLAZA_DOORS.map((d) => [d.pair, { at: [facadeX(d.z) - 3.4, d.z] as [number, number], facing: -Math.PI / 2 }])),
        'parking-bookstore': { at: OUTSIDE_BOOKSTORE_LANDING, facing: Math.PI },
      },
      obstacles: OUTSIDE_OBSTACLES,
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
        // 오른편 금색 틀 유리 양문 → 지상주차장 (교회 바깥)
        { to: 'outside', at: [PLAZA_PARKING_DOOR.x - 0.7, PLAZA_PARKING_DOOR.z], pair: 'parking-bookstore' },
      ],
      landings: { 'parking-bookstore': { at: [PLAZA_PARKING_DOOR.x - 3.2, PLAZA_PARKING_DOOR.z], facing: -Math.PI / 2 } },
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
        { to: 'duranno2f', at: STAIR_UP_DOOR }, // WHY JESUS 계단을 걸어 올라 꼭대기 → 2F 같은 계단 위
      ],
      arrivals: { plaza: ENTRY_ARRIVAL, duranno2f: STAIR_FOOT },
      // 입구에서 매장 안쪽(북쪽)을 본다
      arriveFacing: Math.PI,
      // 2F 에서 계단을 내려오면 1F 같은 계단 위에서 내려가는 쪽(-x)을 본다
      arriveFacings: { duranno2f: -Math.PI / 2 },
      obstacles: DURANNO_1F_OBSTACLES,
      floorY: duranno1FFloorY,
      cameraFollowsFloor: true,
    },
    duranno2f: {
      id: 'duranno2f',
      name: '카페 · Coffee & Tea & Bread',
      floorLabel: '2F',
      // 시안 2F (y 만 4.5 내림) — 카페 + 계단 도착 로비 + 41 세미나실
      floor: FLOOR_2F,
      spawn: STAIR_HEAD,
      doors: [{ to: 'duranno', at: STAIR_DOWN_DOOR }], // 계단을 걸어 내려가다 → 1F 같은 계단 위
      arrivals: { duranno: STAIR_HEAD },
      // 1F 에서 계단을 올라와 같은 계단 위, 올라가는 쪽(+x)을 본다
      arriveFacing: Math.PI / 2,
      obstacles: DURANNO_2F_OBSTACLES,
      floorY: duranno2FFloorY,
      cameraFollowsFloor: true,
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
