import { CAFE_OBSTACLES, CAFE_STAIRS, PASS_DOOR as CAFE_PASS_DOOR, PASS_LANDING as CAFE_PASS_LANDING, cafeFloorY, cafeWalkable, stairArrive as cafeStairArrive, stairDoor as cafeStairDoorAt, stairLanding as cafeLanding } from '../world/rooms/cafe/layout'
import {
  B2_STAIR_ARRIVAL, B2_STAIR_DOOR, CAFE_STAIRS as FOYER_CAFE_STAIRS, FOYER_OBSTACLES, FLOOR as FOYER_FLOOR, GLASS_ARRIVAL, GLASS_ARRIVE_FACE, GLASS_DOOR, STAIR_ARRIVAL as FOYER_1F_ARRIVAL,
  cafeStairArrival, cafeStairDoor,
} from '../world/rooms/foyer/layout'
import {
  FLOOR as HP_FLOOR, B2_DOOR as HP_B2_DOOR, B2_LANDING as HP_B2_LANDING, FOYER_DOWN_DOOR as HP_FOYER_DOWN_DOOR, FOYER_DOWN_LANDING as HP_FOYER_DOWN_LANDING, FOYER_DOOR as HP_FOYER_DOOR, FOYER_LANDING as HP_FOYER_LANDING, HP_OBSTACLES, LANDING_FACE as HP_LANDING_FACE,
  LOBBY_DOOR as HP_LOBBY_DOOR, LOBBY_LANDING as HP_LOBBY_LANDING, LEVEL as HP_LEVEL, hpFloorY, hpSetLevel, hpWalkable,
} from '../world/rooms/feat/sojeong/hpstair/layout'
import {
  FLOOR as SS_FLOOR, FOYER_DOOR as SS_FOYER_DOOR, FOYER_LANDING as SS_FOYER_LANDING, FOYER_SIDE_DOOR as SS_FOYER_SIDE_DOOR, FOYER_SIDE_LANDING as SS_FOYER_SIDE_LANDING,
  LANDING_FACE as SS_LANDING_FACE, LEVEL as SS_LEVEL, LOBBY_DOOR as SS_LOBBY_DOOR, LOBBY_LANDING as SS_LOBBY_LANDING, SS_OBSTACLES, ssFloorY, ssSetLevel, ssWalkable,
} from '../world/rooms/feat/sojeong/sarangstair/layout'
import { PARKED_OBSTACLES } from '../world/rooms/feat/sojeong/parking/layout'
import { npcBoxes } from '../world/rooms/feat/sojeong/npc/npcs'
import { HWAPYEONG_QT_TABLE_BOXES } from '../world/rooms/feat/sojeong/qt/qtGroups'
import {
  KUM_DOOR, KUM_FLOOR, KUM_LANDING, KUM_OBSTACLES, MIDEUM_DOOR, MIDEUM_FLOOR, MIDEUM_LANDING, MIDEUM_OBSTACLES, ONYU_DOOR, ONYU_FLOOR, ONYU_LANDING, ONYU_OBSTACLES,
  kumWalkable, mideumWalkable, onyuWalkable,
} from '../world/rooms/feat/sojeong/halls/layout'
import { B2_OBSTACLES, B2_ROOM_DOORS, B2_STAIRS, FLOOR as B2_FLOOR, CAFETERIA_SPAWN, b2FloorY, b2Walkable } from '../world/rooms/b2/layout'
import { DOORS as DREAM_DOORS, DREAM_OBSTACLES, FLOOR as DREAM_FLOOR } from '../world/rooms/dream/layout'
import { DOOR as VISION_A_DOOR, FLOOR as VISION_A_FLOOR, VISION_A_OBSTACLES } from '../world/rooms/visionA/layout'
import { DOOR as VISION_B_DOOR, FLOOR as VISION_B_FLOOR, VISION_B_OBSTACLES } from '../world/rooms/visionB/layout'
import { DOOR as SHARON_DOOR, FLOOR as SHARON_FLOOR, SHARON_OBSTACLES } from '../world/rooms/sharon/layout'
import { DOOR as B2_PARKING_DOOR, DOOR_S as B2_PARKING_DOOR_S, FLOOR as B2_PARKING_FLOOR, B2_PARKING_OBSTACLES } from '../world/rooms/b2parking/layout'
import { DOOR as TRINITY_DOOR, FLOOR as TRINITY_FLOOR, TRINITY_OBSTACLES } from '../world/rooms/trinity/layout'
import { DOOR as ZION_DOOR, FLOOR as ZION_FLOOR, ZION_OBSTACLES } from '../world/rooms/zion/layout'
import { DOOR as CHUNGSEONG_DOOR, FLOOR as CHUNGSEONG_FLOOR, CHUNGSEONG_OBSTACLES } from '../world/rooms/chungseong/layout'
import { DOORS as JDS_DOORS, FLOOR as JDS_FLOOR, JDS_OBSTACLES } from '../world/rooms/jds/layout'
import { HALL_ENTRANCES, HPSTAIR_ARRIVAL as FOYER_HPSTAIR_ARRIVAL, HPSTAIR_DOOR as FOYER_HPSTAIR_DOOR, HP_DOORS, JOY_DOORS, hallEntranceArrival, hallEntranceDoor, hallEntranceFace } from '../world/rooms/foyer/layout'
import {
  BOOKSTORE_DOOR as OUTSIDE_BOOKSTORE_DOOR, BOOKSTORE_LANDING as OUTSIDE_BOOKSTORE_LANDING, FLOOR as OUTSIDE_FLOOR, OUTSIDE_OBSTACLES, SPAWN as OUTSIDE_SPAWN,
  PLAZA_PASS_DOOR, PLAZA_PASS_FACING, PLAZA_PASS_LANDING, PARKING_PASS_DOOR, PARKING_PASS_LANDING,
  outsideFloorY, outsideWalkable,
} from '../world/rooms/outside/layout'
import { DOORS as JOY_HALL_DOORS, FLOOR as JOY_FLOOR, JOY_OBSTACLES } from '../world/rooms/joy/layout'
import { DOORS as HWAPYEONG_DOORS, FLOOR as HWAPYEONG_FLOOR, HWAPYEONG_OBSTACLES } from '../world/rooms/hwapyeong/layout'
import {
  B1_S, HPSTAIR_LOBBY_ARRIVAL, HPSTAIR_LOBBY_DOOR, DOWN_S as LOBBY_DOWN_S, FLOOR as LOBBY_FLOOR, FOOT_N, HALL_DOORS, LOBBY_OBSTACLES,
  SANCTUARY_ARRIVAL, SPAWN as LOBBY_SPAWN, UP_N, UP_S, PLAZA_DOORS, SPIRAL_N, SPIRAL_S, STAIR_MID_N, STAIR_MID_S, STAIR_SWAP_DOWN, faceTo, facadeX, plazaFacadeX, lobbyFloorY, lobbyWalkable, stairDownFacing,
} from '../world/rooms/lobby/layout'
import {
  DOWN_N as UPPER_DOWN_N, DOWN_S as UPPER_DOWN_S, HEAD_FACE_N, HEAD_FACE_S, HEAD_N, HEAD_S, SARANG_SIDE_DOORS_2F, SARANG_SIDE_LANDINGS_2F,
  SPAWN as LOBBY2F_SPAWN, LOBBY2F_OBSTACLES, lobby2FFloorY, lobby2FWalkable,
} from '../world/rooms/lobby2f/layout'
import {
  BOOK_ARRIVAL, BOOK_DOOR, PARKING_DOOR as PLAZA_PARKING_DOOR, FOYER_ARRIVAL as PLAZA_FOYER_ARRIVAL, FOYER_DOOR as PLAZA_FOYER_DOOR, PLAZA_FLOOR, PLAZA_OBSTACLES,
} from '../world/rooms/plaza/layout'
import { BACK_DOORS as SARANG_BACK_DOORS, SARANG_OBSTACLES, SIDE_STAIR_1F_LAND as SARANG_SIDE_STAIR_1F_LAND, SIDE_STAIR_UP as SARANG_SIDE_STAIR_UP, sarangFloorY } from '../world/rooms/sarang/layout'
import {
  FLOOR as SARANG2F_FLOOR, SARANG2F_OBSTACLES,
  SIDE_DOOR_N as SARANG2F_SIDE_DOOR_N, SIDE_DOOR_S as SARANG2F_SIDE_DOOR_S, SIDE_LAND_FACE_N as SARANG2F_SIDE_LAND_FACE_N,
  SIDE_LAND_FACE_S as SARANG2F_SIDE_LAND_FACE_S, SIDE_STAIR_2F_LAND as SARANG2F_SIDE_STAIR_2F_LAND, SIDE_STAIR_DOWN as SARANG2F_SIDE_STAIR_DOWN, SIDE_LAND_N as SARANG2F_SIDE_LAND_N, SIDE_LAND_S as SARANG2F_SIDE_LAND_S, SPAWN as SARANG2F_SPAWN, onSarangBalcony, sarang2FFloorY,
} from '../world/rooms/sarang2f/layout'
import {
  DURANNO_1F_OBSTACLES, DURANNO_2F_OBSTACLES, ENTRY_ARRIVAL, ENTRY_DOOR, FLOOR_1F, FLOOR_2F, STAIR_DOWN_DOOR, STAIR_FOOT, STAIR_HEAD,
  STAIR_UP_DOOR, duranno1FFloorY, duranno2FFloorY,
} from '../world/rooms/duranno/layout'
import { ENTRY_DOOR as SEONGYO_DOOR, ENTRY_LAND as SEONGYO_LAND, FLOOR as SEONGYO_FLOOR, SEONGYO_OBSTACLES, seongyoFloorAt, seongyoWalkable } from '../world/rooms/seongyo/layout'
import { PASSAGE, SEONGYO_DOOR as OUTSIDE_SEONGYO_DOOR, SEONGYO_LANDING as OUTSIDE_SEONGYO_LANDING } from '../world/rooms/outside/layout'
import {
  CAFE_DOOR as PASS_CAFE_DOOR, CAFE_LANDING as PASS_CAFE_LANDING, FLOOR as PASS_FLOOR, PASS_OBSTACLES, PLAZA_DOOR as PASS_PLAZA_DOOR, PLAZA_LANDING as PASS_PLAZA_LANDING,
  TUNNEL_DOOR as PASS_TUNNEL_DOOR, TUNNEL_LANDING as PASS_TUNNEL_LANDING, passFloorY, passWalkable,
} from '../world/rooms/cafepass/layout'

export type RoomId = 'lobby' | 'lobby2f' | 'sanctuary' | 'sanctuary2f' | 'hwapyeong' | 'joy' | 'outside' | 'cafe' | 'foyer' | 'plaza' | 'duranno' | 'duranno2f' | 'cafepass'
  | 'hpstair' | 'sarangstair' | 'onyu' | 'mideum' | 'kumnuri' | 'b2' | 'dream' | 'visionA' | 'visionB' | 'sharon' | 'b2parking' | 'trinity' | 'zion' | 'chungseong' | 'jds' | 'seongyo'

/** 중심 x,z / 폭 w / 깊이 d (미터) */
export interface Rect { x: number; z: number; w: number; d: number }

/**
 * 걸을 수 없는 직사각형 (x0<x1, z0<z1, 미터).
 * top 이 있으면 그 높이의 단(무대·강단 계단): 발이 top - STEP_UP 보다 높으면 올라서서 걸을 수 있다 (낮은 단은 걸어서, 높은 단은 점프로).
 */
export interface Box { x0: number; x1: number; z0: number; z1: number; top?: number }

export interface Room {
  id: RoomId
  name: string
  floor: Rect
  /** 'circle'이면 반지름 floor.w/2 */
  shape?: 'rect' | 'circle'
  floorLabel: '1F' | 'B1' | '2F' | 'B2'
  spawn: [number, number]
  /** pair: 서로 이어진 두 문이 같은 이름을 쓴다 → 건너편 방의 landings[pair] 에 도착 */
  /** y: 위아래로 겹친 층(계단실)에서 이 문이 있는 층 바닥 높이 — 있으면 그 높이 근처(±1.2m)에서만 열린다 */
  doors: { to: RoomId; at: [number, number]; pair?: string; y?: number }[]
  /** 이 방에 있는 pair 문의 이 방 쪽 도착 지점·방향 */
  landings?: Record<string, { at: [number, number]; facing: number; y?: number }>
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
  /** 서 있는 곳의 바닥 높이 (없으면 0). 커피숍 가운데 단처럼 한 칸 높은 곳.
   *  nearY: 같은 자리에 층이 위아래로 겹친 곳(계단실)에서 지금 높이 — 그에 가장 가까운 바닥을 고른다 */
  floorY?: (x: number, z: number, nearY?: number) => number
  /** 층이 겹친 방에 문으로 들어올 때 도착한 층 높이를 알려 준다 (그 방 표시·카메라가 바로 그 층 기준으로) */
  onArrive?: (y: number) => void
}

/** 원형커피숍 둘레 계단을 짝 이름으로 (계단을 지우거나 더해도 번호가 밀리지 않게) */
const cafeStair = (pair: string) => CAFE_STAIRS.find((s) => s.pair === pair)!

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
        // 남쪽 끝 계단실 → 사랑홀 계단(남) → B1 화평홀·기쁨홀 로비 (사용자 영상 IMG_7888, 원형커피숍 갈래 없음)
        { to: 'sarangstair', at: LOBBY_DOWN_S, pair: 'b1-stair-s' },
        // 북쪽 끝 벽 '꿈아이홀 · B1 화평홀 계단' 문 → 화평홀 옆 계단실 (영상 '화평홀에서 사랑홀 가는길')
        { to: 'hpstair', at: HPSTAIR_LOBBY_DOOR, pair: 'lobby-hpstair' },
        // 청동틀 유리문 5곳 → 바깥 광장
        ...PLAZA_DOORS.map((d): Room['doors'][number] => ({ to: 'outside', at: [facadeX(d.z) + 0.8, d.z], pair: d.pair })),
      ],
      landings: {
        // 2F 에서 계단을 내려오면 1F 의 같은 계단 위에 이어서 (내려가는 쪽을 본다)
        'lobby-up-n': { at: STAIR_MID_N, facing: stairDownFacing(SPIRAL_N, STAIR_SWAP_DOWN) },
        'lobby-up-s': { at: STAIR_MID_S, facing: stairDownFacing(SPIRAL_S, STAIR_SWAP_DOWN) },
        'b1-stair-s': { at: B1_S, facing: faceTo(B1_S, SANCTUARY_ARRIVAL) },
        // 계단실에서 올라오면 문 앞, 로비(남)를 본다 (영상 끝 장면)
        'lobby-hpstair': { at: HPSTAIR_LOBBY_ARRIVAL, facing: faceTo(HPSTAIR_LOBBY_ARRIVAL, SANCTUARY_ARRIVAL) },
        // 바깥 광장에서 유리문으로 들어오면 사랑홀 정문 쪽(동)을 본다
        ...Object.fromEntries(PLAZA_DOORS.map((d) => [d.pair, { at: [facadeX(d.z) + 2.8, d.z] as [number, number], facing: Math.PI / 2 }])),
      },
      // pair 없이 들어올 때 (사랑홀 문, HUD 🚪)
      arrivals: { sanctuary: SANCTUARY_ARRIVAL, sarangstair: B1_S, lobby2f: FOOT_N },
      arriveFacings: { sanctuary: -Math.PI / 2, sarangstair: faceTo(B1_S, SANCTUARY_ARRIVAL), lobby2f: Math.PI / 2 },
      obstacles: [...LOBBY_OBSTACLES, ...npcBoxes('lobby')], // + 주보 테이블 안내위원 (feat/sojeong)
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
        // 사랑홀 쪽 벽 문 2개 → 사랑홀 2층 가로 통로 양끝 옆벽 출입구 계단
        { to: 'sanctuary2f', at: SARANG_SIDE_DOORS_2F[0], pair: 'sarang-2f-side-n' },
        { to: 'sanctuary2f', at: SARANG_SIDE_DOORS_2F[1], pair: 'sarang-2f-side-s' },
        // 곡선 계단을 걸어 내려가다 → 1F 로비 같은 계단 위로 이어진다
        { to: 'lobby', at: UPPER_DOWN_N, pair: 'lobby-up-n' },
        { to: 'lobby', at: UPPER_DOWN_S, pair: 'lobby-up-s' },
      ],
      landings: {
        'lobby-up-n': { at: HEAD_N, facing: HEAD_FACE_N },
        'lobby-up-s': { at: HEAD_S, facing: HEAD_FACE_S },
        // 사랑홀 2층에서 나오면 그 입구 앞, 유리문 쪽(서)을 본다
        'sarang-2f-side-n': { at: SARANG_SIDE_LANDINGS_2F[0], facing: -Math.PI / 2 },
        'sarang-2f-side-s': { at: SARANG_SIDE_LANDINGS_2F[1], facing: -Math.PI / 2 },
      },
      arriveFacing: Math.PI / 2,
    },
    sanctuary: {
      id: 'sanctuary',
      name: '사랑홀',
      floorLabel: '1F',
      floor: { x: 0, z: 9.05, w: 54.9, d: 44.7 }, // 흰 계단이 있는 앞쪽 옆벽 폭 (뒤쪽은 장애물로 막는다)
      // 앞으로 당겨 둔 자리: 3인칭 카메라(뒤로 5.4m)가 뒤 벽(z 31.6 클램프)에 눌려 아바타 등에 붙지 않게
      spawn: [0, 26],
      // 뒷벽 금색 문 4곳 + 가운데 통로 끝 → 1F 로비 (맨 뒤 의자와 벽 사이 가로 통로로 걸어간다)
      doors: [
        ...SARANG_BACK_DOORS.map((at) => ({ to: 'lobby' as const, at })),
        // 강단 옆 흰 사선 계단을 걸어 올라 꼭대기 → 2층 옆 발코니 (같은 계단 위로 이어진다)
        { to: 'sanctuary2f' as const, at: SARANG_SIDE_STAIR_UP[0], pair: 'sarang-stair-l' },
        { to: 'sanctuary2f' as const, at: SARANG_SIDE_STAIR_UP[1], pair: 'sarang-stair-r' },
      ],
      landings: {
        // 2층에서 계단을 내려오면 1층 같은 계단 위, 내려가는 쪽(강단 쪽)을 본다
        'sarang-stair-l': { at: SARANG_SIDE_STAIR_1F_LAND[0], facing: Math.PI },
        'sarang-stair-r': { at: SARANG_SIDE_STAIR_1F_LAND[1], facing: Math.PI },
      },
      floorY: sarangFloorY,
      cameraFollowsFloor: true,
      obstacles: [...SARANG_OBSTACLES, ...npcBoxes('sanctuary')], // 강단·계단 난간·기둥·장의자 섹션 (레퍼런스 block()) + 강단 가운데 목사님 (feat/sojeong)
    },
    sanctuary2f: {
      id: 'sanctuary2f',
      name: '사랑홀',
      floorLabel: '2F',
      // 사랑홀 뒤·옆 발코니: 2층 장의자 계단식 단 → 가로 통로 → 3층 주황 의자 단 → 맨 뒤 통로 (영상 IMG_7576)
      // 같은 x·z, 이 방 바닥 = 발코니 판 윗면. 단 높이·의자는 rooms/sarang/balcony.ts, 걷기·문은 rooms/sarang2f/layout.ts
      floor: SARANG2F_FLOOR,
      walkable: onSarangBalcony,
      floorY: sarang2FFloorY,
      cameraFollowsFloor: true,
      spawn: SARANG2F_SPAWN,
      doors: [
        // 2층 가로 통로 양끝 옆벽 출입구 계단 아래 문 → 2층 로비
        { to: 'lobby2f', at: SARANG2F_SIDE_DOOR_N, pair: 'sarang-2f-side-n' },
        { to: 'lobby2f', at: SARANG2F_SIDE_DOOR_S, pair: 'sarang-2f-side-s' },
        // 옆 발코니 → 흰 사선 계단을 걸어 내려가다 → 1층 같은 계단 위로 이어진다
        { to: 'sanctuary', at: SARANG2F_SIDE_STAIR_DOWN[0], pair: 'sarang-stair-l' },
        { to: 'sanctuary', at: SARANG2F_SIDE_STAIR_DOWN[1], pair: 'sarang-stair-r' },
      ],
      landings: {
        // 뒤 벽 양끝 나무 계단실 아래로 들어와 계단을 본다
        // 옆벽 출입구로 들어오면 계단 위 가로 통로 끝, 사랑홀 안쪽을 본다
        'sarang-2f-side-n': { at: SARANG2F_SIDE_LAND_N, facing: SARANG2F_SIDE_LAND_FACE_N },
        'sarang-2f-side-s': { at: SARANG2F_SIDE_LAND_S, facing: SARANG2F_SIDE_LAND_FACE_S },
        // 1층에서 계단을 올라오면 2층 같은 계단 위, 올라가는 쪽(뒤)을 본다
        'sarang-stair-l': { at: SARANG2F_SIDE_STAIR_2F_LAND[0], facing: 0 },
        'sarang-stair-r': { at: SARANG2F_SIDE_STAIR_2F_LAND[1], facing: 0 },
      },
      arriveFacing: Math.PI, // 강단을 본다
      obstacles: SARANG2F_OBSTACLES,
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
      doors: [
        ...CAFE_STAIRS.map((s): Room['doors'][number] => ({ to: s.to, at: cafeStairDoorAt(s), pair: s.pair })),
        // 남쪽 '지상주차장' 유리문 → 커피숍 앞 통로 (→ 바깥 큰 돌계단 쉼 단 · 사랑홀 앞 광장)
        { to: 'cafepass', at: CAFE_PASS_DOOR, pair: 'cafe-pass' },
      ],
      // 건너편 방 계단에서 이어져 이 계단 위에 선다, 원 가운데(계단 아래) 쪽을 본다
      landings: {
        ...Object.fromEntries(CAFE_STAIRS.map((s) => {
          const at = cafeStairArrive(s)
          return [s.pair, { at, facing: Math.atan2(-at[0], -at[1]) }]
        })),
        // 통로에서 유리문으로 들어오면 원 가운데(북)를 본다
        'cafe-pass': { at: CAFE_PASS_LANDING, facing: Math.atan2(-CAFE_PASS_LANDING[0], -CAFE_PASS_LANDING[1]) },
      },
      spawn: cafeLanding(CAFE_STAIRS[0]),
      arrivals: { foyer: cafeLanding(cafeStair('cafe-foyer-n')), b2: cafeLanding(cafeStair('b1-b2-cafe')) },
      arriveFacing: Math.atan2(-cafeLanding(CAFE_STAIRS[0])[0], -cafeLanding(CAFE_STAIRS[0])[1]),
      arriveFacings: {
        foyer: Math.atan2(-cafeLanding(cafeStair('cafe-foyer-n'))[0], -cafeLanding(cafeStair('cafe-foyer-n'))[1]),
        b2: Math.atan2(-cafeLanding(cafeStair('b1-b2-cafe'))[0], -cafeLanding(cafeStair('b1-b2-cafe'))[1]),
      },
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
        // 북쪽 믿음홀·온유홀 사이 계단 → B2 시온홀·충성홀·JDS홀 복도
        { to: 'hpstair', at: B2_STAIR_DOOR, pair: 'foyer-hpstair-down' }, // 입구 왼쪽 반: 계단실 안 내려가는 계단 (점프 없이 걸어 내려간다)
        // 북벽 믿음홀과 B2 계단 사이 문 → 화평홀 옆 계단실 → 1F 사랑홀 로비 (영상 '화평홀에서 사랑홀 가는길')
        { to: 'hpstair', at: FOYER_HPSTAIR_DOOR, pair: 'foyer-hpstair' },
        // 남벽(소파 줄 서쪽) 뚫린 입구 → 사랑홀 계단(남) → 1F 사랑홀 로비 남쪽 계단실 (영상 IMG_7888)
        { to: 'sarangstair', at: SS_FOYER_SIDE_DOOR, pair: 'foyer-sarangstair' },
        // 북벽 꿈누리홀(노란 문) · 믿음홀 · 온유홀 → 각 홀 안 (사용자 영상)
        ...HALL_ENTRANCES.map((e): Room['doors'][number] => ({ to: e.room, at: hallEntranceDoor(e), pair: e.pair })),
        // 남동 유리 양문 → 지상주차장 · 두란노 서점 앞 지붕길
        { to: 'plaza', at: GLASS_DOOR },
        // 화평홀 출입문 4곳 → 화평홀 안
        ...HP_DOORS.map((d) => ({ to: 'hwapyeong' as const, at: d.at, pair: d.pair })),
        // 기쁨홀 출입문 3곳 → 기쁨홀 안
        ...JOY_DOORS.map((d) => ({ to: 'joy' as const, at: d.at, pair: d.pair })),
      ],
      landings: {
        ...Object.fromEntries(FOYER_CAFE_STAIRS.map((c) => [c.pair, { at: cafeStairArrival(c.z), facing: Math.PI / 2 }])),
        'foyer-hpstair-down': { at: B2_STAIR_ARRIVAL, facing: 0 },
        // 계단실에서 내려오면 문 앞, 복도(남)를 본다
        'foyer-hpstair': { at: FOYER_HPSTAIR_ARRIVAL, facing: 0 },
        // 사랑홀 계단에서 내려오면 입구 앞, 복도(북)를 본다 (끊기지 않게 같은 자리)
        'foyer-sarangstair': { at: SS_FOYER_SIDE_LANDING, facing: Math.PI },
        // 홀에서 나오면 그 문 앞, 복도(남)를 본다
        ...Object.fromEntries(HALL_ENTRANCES.map((e) => [e.pair, { at: hallEntranceArrival(e), facing: hallEntranceFace(e) }])),
        // 화평홀에서 나오면 그 문 앞, 복도 쪽을 본다
        ...Object.fromEntries([...HP_DOORS, ...JOY_DOORS].map((d) => [d.pair, { at: d.land, facing: d.face }])),
      },
      arrivals: { cafe: cafeStairArrival(FOYER_CAFE_STAIRS[0].z), lobby: FOYER_1F_ARRIVAL, plaza: GLASS_ARRIVAL, hwapyeong: HP_DOORS[3].land, joy: JOY_DOORS[1].land, b2: B2_STAIR_ARRIVAL },
      // 커피숍 계단을 내려오면 복도(동쪽)를 본다
      arriveFacing: Math.PI / 2,
      // 1F 에서 내려오거나 바깥에서 들어오면 복도(북쪽)를 보고, B2에서 올라오면 남쪽을 본다
      arriveFacings: { lobby: Math.PI, plaza: GLASS_ARRIVE_FACE, b2: 0 },
      obstacles: [...FOYER_OBSTACLES, ...npcBoxes('foyer')], // + 복도에 서 있는 사람들 (feat/sojeong/npc)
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
      obstacles: [...HWAPYEONG_OBSTACLES, ...HWAPYEONG_QT_TABLE_BOXES],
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
        ...PLAZA_DOORS.map((d): Room['doors'][number] => ({ to: 'lobby', at: [plazaFacadeX(d.z) - 1, d.z], pair: d.pair })),
        // 주차장 남쪽 끝 유리문 → 두란노 서점 앞 지붕길
        { to: 'plaza', at: OUTSIDE_BOOKSTORE_DOOR, pair: 'parking-bookstore' },
        // 지상주차장 → 계단 왼쪽 파란 유리 지붕길 끝 TORCH TRINITY 문장 유리문 → B1 원형커피숍 앞 통로 (커피숍 바로 앞)
        { to: 'cafepass', at: PARKING_PASS_DOOR, pair: 'pass-parking' },
        // 광장 서북쪽 TORCH TRINITY 옆 유리문 → 통로 유리 지붕 큰 계단 꼭대기
        { to: 'cafepass', at: PLAZA_PASS_DOOR, pair: 'pass-plaza' },
        // 광장 북쪽 길 → 연결 통로 · 안뜰 · 선교동 두란노홀 (영상)
        { to: 'seongyo', at: OUTSIDE_SEONGYO_DOOR, pair: 'plaza-seongyo' },
      ],
      landings: {
        ...Object.fromEntries(PLAZA_DOORS.map((d) => [d.pair, { at: [plazaFacadeX(d.z) - 3.4, d.z] as [number, number], facing: -Math.PI / 2 }])),
        'parking-bookstore': { at: OUTSIDE_BOOKSTORE_LANDING, facing: Math.PI },
        // 통로에서 나오면: 유리 지붕길에서는 주차장(남)을, 광장에서는 트리를 본다
        'pass-parking': { at: PARKING_PASS_LANDING, facing: 0 },
        'pass-plaza': { at: PLAZA_PASS_LANDING, facing: PLAZA_PASS_FACING },
        // 두란노홀 쪽에서 돌아오면 광장 북쪽 끝, 광장 가운데(남)를 본다
        'plaza-seongyo': { at: OUTSIDE_SEONGYO_LANDING, facing: Math.atan2(-Math.cos((PASSAGE.a * Math.PI) / 180), -Math.sin((PASSAGE.a * Math.PI) / 180)) },
      },
      obstacles: [...OUTSIDE_OBSTACLES, ...PARKED_OBSTACLES, ...npcBoxes('outside')], // + 지상주차장 귀여운 자동차 · 서 있는 사람들 (feat/sojeong)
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
    onyu: {
      id: 'onyu',
      name: '온유홀',
      floorLabel: 'B1',
      // 사용자 영상 '온유홀, 믿음홀, 꿈누리홀 내부' — feat/sojeong/halls/layout.ts. B1 로비 북벽 문 ↔ 남쪽 벽 출입문
      floor: ONYU_FLOOR,
      walkable: onyuWalkable,
      spawn: ONYU_LANDING,
      doors: [{ to: 'foyer', at: ONYU_DOOR, pair: 'foyer-onyu' }],
      landings: { 'foyer-onyu': { at: ONYU_LANDING, facing: Math.PI } },
      arriveFacing: Math.PI,
      obstacles: ONYU_OBSTACLES,
    },
    mideum: {
      id: 'mideum',
      name: '믿음홀',
      floorLabel: 'B1',
      // 사용자 영상 '온유홀, 믿음홀, 꿈누리홀 내부' — feat/sojeong/halls/layout.ts. B1 로비 북벽 문 ↔ 남쪽 벽 출입문
      floor: MIDEUM_FLOOR,
      walkable: mideumWalkable,
      spawn: MIDEUM_LANDING,
      doors: [{ to: 'foyer', at: MIDEUM_DOOR, pair: 'foyer-mideum' }],
      landings: { 'foyer-mideum': { at: MIDEUM_LANDING, facing: Math.PI } },
      arriveFacing: Math.PI,
      obstacles: MIDEUM_OBSTACLES,
    },
    kumnuri: {
      id: 'kumnuri',
      name: '꿈누리홀',
      floorLabel: 'B1',
      // 사용자 영상 '온유홀, 믿음홀, 꿈누리홀 내부' — feat/sojeong/halls/layout.ts. B1 로비 북벽 문 ↔ 남쪽 벽 출입문
      floor: KUM_FLOOR,
      walkable: kumWalkable,
      spawn: KUM_LANDING,
      doors: [{ to: 'foyer', at: KUM_DOOR, pair: 'foyer-kumnuri' }],
      landings: { 'foyer-kumnuri': { at: KUM_LANDING, facing: Math.PI } },
      arriveFacing: Math.PI,
      obstacles: KUM_OBSTACLES,
    },
    hpstair: {
      id: 'hpstair',
      name: '화평홀 옆 계단',
      floorLabel: 'B1',
      // 사용자 영상 '화평홀에서 사랑홀 가는길' · 그림 '계단 구조': 두 줄 U자 계단이 층마다 위로 겹친다 (B2 ↔ B1 ↔ 유치부 ↔ 1F) — feat/sojeong/hpstair/layout.ts
      floor: HP_FLOOR,
      walkable: hpWalkable,
      floorY: hpFloorY,
      onArrive: hpSetLevel,
      cameraFollowsFloor: true,
      spawn: HP_FOYER_LANDING,
      doors: [
        // 층이 위로 겹친 계단실: 문마다 그 층 높이(y)에서만 열린다
        { to: 'foyer', at: HP_FOYER_DOOR, pair: 'foyer-hpstair', y: HP_LEVEL.E },
        { to: 'foyer', at: HP_FOYER_DOWN_DOOR, pair: 'foyer-hpstair-down', y: HP_LEVEL.E },
        { to: 'b2', at: HP_B2_DOOR, pair: 'hpstair-b2', y: HP_LEVEL.D },
        { to: 'lobby', at: HP_LOBBY_DOOR, pair: 'lobby-hpstair', y: HP_LEVEL.T },
      ],
      landings: {
        'foyer-hpstair': { at: HP_FOYER_LANDING, facing: HP_LANDING_FACE, y: HP_LEVEL.E },
        'foyer-hpstair-down': { at: HP_FOYER_DOWN_LANDING, facing: HP_LANDING_FACE, y: HP_LEVEL.E },
        'hpstair-b2': { at: HP_B2_LANDING, facing: HP_LANDING_FACE, y: HP_LEVEL.D },
        'lobby-hpstair': { at: HP_LOBBY_LANDING, facing: HP_LANDING_FACE, y: HP_LEVEL.T },
      },
      arriveFacing: HP_LANDING_FACE,
      obstacles: HP_OBSTACLES,
    },
    sarangstair: {
      id: 'sarangstair',
      name: '사랑홀 가는 계단',
      floorLabel: 'B1',
      // 사용자 영상 IMG_7888: B1 화평홀·기쁨홀 로비 남벽 → 두 줄 U자 계단 → 1F 사랑홀 로비 남쪽 계단실 (원형커피숍 갈래 없음) — feat/sojeong/sarangstair/layout.ts
      floor: SS_FLOOR,
      walkable: ssWalkable,
      floorY: ssFloorY,
      onArrive: ssSetLevel,
      cameraFollowsFloor: true,
      spawn: SS_FOYER_LANDING,
      doors: [
        { to: 'foyer', at: SS_FOYER_DOOR, pair: 'foyer-sarangstair', y: SS_LEVEL.E },
        { to: 'lobby', at: SS_LOBBY_DOOR, pair: 'b1-stair-s', y: SS_LEVEL.T },
      ],
      landings: {
        'foyer-sarangstair': { at: SS_FOYER_LANDING, facing: SS_LANDING_FACE, y: SS_LEVEL.E },
        'b1-stair-s': { at: SS_LOBBY_LANDING, facing: SS_LANDING_FACE, y: SS_LEVEL.T },
      },
      arriveFacing: SS_LANDING_FACE,
      obstacles: SS_OBSTACLES,
    },
    cafepass: {
      id: 'cafepass',
      name: '원형커피숍 앞 통로',
      floorLabel: 'B1',
      // 사용자 영상 IMG_7580: 커피숍 남쪽 유리문 ↔ 화강암 복도 ↔ 문장 유리문(→ 계단 왼쪽 파란 유리 지붕길 · 지상주차장) · 유리 지붕 큰 계단(→ 사랑홀 앞 광장) — rooms/cafepass/layout.ts
      floor: PASS_FLOOR,
      walkable: passWalkable,
      floorY: passFloorY,
      cameraFollowsFloor: true,
      spawn: PASS_CAFE_LANDING,
      doors: [
        { to: 'cafe', at: PASS_CAFE_DOOR, pair: 'cafe-pass' },
        { to: 'outside', at: PASS_TUNNEL_DOOR, pair: 'pass-parking' },
        { to: 'outside', at: PASS_PLAZA_DOOR, pair: 'pass-plaza' },
      ],
      landings: {
        // 커피숍에서 나오면 복도(남)를, 바깥 주차장에서 들어오면 복도(북 = 커피숍)를, 광장에서 들어오면 계단 아래(남)를 본다
        'cafe-pass': { at: PASS_CAFE_LANDING, facing: 0 },
        'pass-parking': { at: PASS_TUNNEL_LANDING, facing: Math.PI },
        'pass-plaza': { at: PASS_PLAZA_LANDING, facing: 0 },
      },
      arriveFacing: 0,
      obstacles: PASS_OBSTACLES,
    },
    b2: {
      id: 'b2',
      name: '식당 · B2 로비',
      floorLabel: 'B2',
      floor: B2_FLOOR,
      walkable: b2Walkable,
      floorY: b2FloorY,
      cameraFollowsFloor: true,
      spawn: CAFETERIA_SPAWN,
      arriveFacing: Math.PI,
      doors: [
        ...B2_STAIRS.map((s) => ({ to: s.to, at: s.doorAt, pair: s.pair })),
        ...Object.values(B2_ROOM_DOORS).map((d) => ({ to: d.to, at: d.at, pair: d.pair })),
      ],
      landings: {
        ...Object.fromEntries(B2_STAIRS.map((s) => [s.pair, { at: s.landAt, facing: s.dir === 'E' ? -Math.PI / 2 : 0 }])),
        ...Object.fromEntries(Object.values(B2_ROOM_DOORS).map((d) => [d.pair, { at: d.land, facing: d.face }])),
      },
      arrivals: {
        cafe: B2_STAIRS[0].landAt,
        hpstair: B2_STAIRS[1].landAt,
        dream: B2_ROOM_DOORS.dreamW.land,
        visionA: B2_ROOM_DOORS.visionA.land,
        visionB: B2_ROOM_DOORS.visionB.land,
        sharon: B2_ROOM_DOORS.sharon.land,
        b2parking: B2_ROOM_DOORS.parking.land,
        trinity: B2_ROOM_DOORS.trinity.land,
        zion: B2_ROOM_DOORS.zion.land,
        chungseong: B2_ROOM_DOORS.chungseong.land,
        jds: B2_ROOM_DOORS.jds1.land,
      },
      arriveFacings: {
        dream: B2_ROOM_DOORS.dreamW.face,
        visionA: B2_ROOM_DOORS.visionA.face,
        visionB: B2_ROOM_DOORS.visionB.face,
        sharon: B2_ROOM_DOORS.sharon.face,
        b2parking: B2_ROOM_DOORS.parking.face,
        trinity: B2_ROOM_DOORS.trinity.face,
        zion: B2_ROOM_DOORS.zion.face,
        chungseong: B2_ROOM_DOORS.chungseong.face,
        jds: B2_ROOM_DOORS.jds1.face,
        foyer: -Math.PI / 2,
      },
      obstacles: B2_OBSTACLES,
    },
    dream: {
      id: 'dream',
      name: '드림홀',
      floorLabel: 'B2',
      floor: DREAM_FLOOR,
      shape: 'circle',
      spawn: DREAM_DOORS[0].land,
      arriveFacing: DREAM_DOORS[0].face,
      doors: DREAM_DOORS.map((d) => ({ to: 'b2' as const, at: d.at, pair: d.pair })),
      landings: Object.fromEntries(DREAM_DOORS.map((d) => [d.pair, { at: d.land, facing: d.face }])),
      arrivals: { b2: DREAM_DOORS[0].land },
      obstacles: DREAM_OBSTACLES,
    },
    visionA: {
      id: 'visionA',
      name: '비전홀A',
      floorLabel: 'B2',
      floor: VISION_A_FLOOR,
      spawn: VISION_A_DOOR.land,
      arriveFacing: VISION_A_DOOR.face,
      doors: [{ to: 'b2', at: VISION_A_DOOR.at, pair: VISION_A_DOOR.pair }],
      landings: { [VISION_A_DOOR.pair]: { at: VISION_A_DOOR.land, facing: VISION_A_DOOR.face } },
      arrivals: { b2: VISION_A_DOOR.land },
      obstacles: VISION_A_OBSTACLES,
    },
    visionB: {
      id: 'visionB',
      name: '비전홀B',
      floorLabel: 'B2',
      floor: VISION_B_FLOOR,
      spawn: VISION_B_DOOR.land,
      arriveFacing: VISION_B_DOOR.face,
      doors: [{ to: 'b2', at: VISION_B_DOOR.at, pair: VISION_B_DOOR.pair }],
      landings: { [VISION_B_DOOR.pair]: { at: VISION_B_DOOR.land, facing: VISION_B_DOOR.face } },
      arrivals: { b2: VISION_B_DOOR.land },
      obstacles: VISION_B_OBSTACLES,
    },
    sharon: {
      id: 'sharon',
      name: '샤론홀',
      floorLabel: 'B2',
      floor: SHARON_FLOOR,
      spawn: SHARON_DOOR.land,
      arriveFacing: SHARON_DOOR.face,
      doors: [{ to: 'b2', at: SHARON_DOOR.at, pair: SHARON_DOOR.pair }],
      landings: { [SHARON_DOOR.pair]: { at: SHARON_DOOR.land, facing: SHARON_DOOR.face } },
      arrivals: { b2: SHARON_DOOR.land },
      obstacles: SHARON_OBSTACLES,
    },
    b2parking: {
      id: 'b2parking',
      name: 'B2주차장',
      floorLabel: 'B2',
      floor: B2_PARKING_FLOOR,
      spawn: B2_PARKING_DOOR.land,
      arriveFacing: B2_PARKING_DOOR.face,
      doors: [
        { to: 'b2', at: B2_PARKING_DOOR.at, pair: B2_PARKING_DOOR.pair },
        { to: 'b2', at: B2_PARKING_DOOR_S.at, pair: B2_PARKING_DOOR_S.pair },
      ],
      landings: {
        [B2_PARKING_DOOR.pair]: { at: B2_PARKING_DOOR.land, facing: B2_PARKING_DOOR.face },
        [B2_PARKING_DOOR_S.pair]: { at: B2_PARKING_DOOR_S.land, facing: B2_PARKING_DOOR_S.face },
      },
      arrivals: { b2: B2_PARKING_DOOR.land },
      obstacles: B2_PARKING_OBSTACLES,
    },
    trinity: {
      id: 'trinity',
      name: '트리니티 학생식당',
      floorLabel: 'B2',
      floor: TRINITY_FLOOR,
      spawn: TRINITY_DOOR.land,
      arriveFacing: TRINITY_DOOR.face,
      doors: [{ to: 'b2', at: TRINITY_DOOR.at, pair: TRINITY_DOOR.pair }],
      landings: { [TRINITY_DOOR.pair]: { at: TRINITY_DOOR.land, facing: TRINITY_DOOR.face } },
      arrivals: { b2: TRINITY_DOOR.land },
      obstacles: TRINITY_OBSTACLES,
    },
    zion: {
      id: 'zion',
      name: '시온홀',
      floorLabel: 'B2',
      floor: ZION_FLOOR,
      spawn: ZION_DOOR.land,
      arriveFacing: ZION_DOOR.face,
      doors: [{ to: 'b2', at: ZION_DOOR.at, pair: ZION_DOOR.pair }],
      landings: { [ZION_DOOR.pair]: { at: ZION_DOOR.land, facing: ZION_DOOR.face } },
      arrivals: { b2: ZION_DOOR.land },
      obstacles: ZION_OBSTACLES,
    },
    chungseong: {
      id: 'chungseong',
      name: '충성홀',
      floorLabel: 'B2',
      floor: CHUNGSEONG_FLOOR,
      spawn: CHUNGSEONG_DOOR.land,
      arriveFacing: CHUNGSEONG_DOOR.face,
      doors: [{ to: 'b2', at: CHUNGSEONG_DOOR.at, pair: CHUNGSEONG_DOOR.pair }],
      landings: { [CHUNGSEONG_DOOR.pair]: { at: CHUNGSEONG_DOOR.land, facing: CHUNGSEONG_DOOR.face } },
      arrivals: { b2: CHUNGSEONG_DOOR.land },
      obstacles: CHUNGSEONG_OBSTACLES,
    },
    jds: {
      id: 'jds',
      name: 'JDS홀',
      floorLabel: 'B2',
      floor: JDS_FLOOR,
      spawn: JDS_DOORS[0].land,
      arriveFacing: JDS_DOORS[0].face,
      doors: JDS_DOORS.map((d) => ({ to: 'b2' as const, at: d.at, pair: d.pair })),
      landings: Object.fromEntries(JDS_DOORS.map((d) => [d.pair, { at: d.land, facing: d.face }])),
      arrivals: { b2: JDS_DOORS[0].land },
      obstacles: JDS_OBSTACLES,
    },
    seongyo: {
      id: 'seongyo',
      name: '선교동 · 두란노홀',
      floorLabel: '1F',
      // 사용자 영상: 통로 끝 → 안뜰 → 선교동 로비 → B1 계단 → 큐티나눔방 · 두란노홀 (rooms/seongyo/layout.ts)
      floor: SEONGYO_FLOOR,
      walkable: seongyoWalkable,
      floorY: seongyoFloorAt,
      cameraFollowsFloor: true,
      spawn: SEONGYO_LAND,
      doors: [{ to: 'outside', at: SEONGYO_DOOR, pair: 'plaza-seongyo' }],
      landings: { 'plaza-seongyo': { at: SEONGYO_LAND, facing: Math.PI } },
      arriveFacing: Math.PI, // 통로 안쪽(북)을 본다
      obstacles: SEONGYO_OBSTACLES,
    },
  },
}

const MARGIN = 1
/** 장애물 둘레 여유 (레퍼런스 free()와 같은 0.3m) */
export const CLEARANCE = 0.3

/** 걸어서 그냥 올라서는 단 높이 (이보다 높은 단은 점프해야 올라간다) */
export const STEP_UP = 0.38

const inBox = (o: Box, x: number, z: number) =>
  x > o.x0 - CLEARANCE && x < o.x1 + CLEARANCE && z > o.z0 - CLEARANCE && z < o.z1 + CLEARANCE

/** 발 높이 footY 로 단(top) 위에 설 수 있나 */
const canStand = (o: Box, footY: number) => o.top !== undefined && footY >= o.top - STEP_UP

/**
 * (x,z) 아래에서 발 높이 footY 로 올라설 수 있는 가장 높은 단의 높이 (없으면 0). 점프·걷기가 이 높이에 착지한다.
 * footY 를 Infinity 로 주면 그 자리의 단 높이 그대로 (방에 들어올 때·일어날 때).
 */
export function platformTop(room: Room, x: number, z: number, footY = 0): number {
  let top = 0
  for (const o of room.obstacles ?? []) if (o.top !== undefined && o.top > top && canStand(o, footY) && inBox(o, x, z)) top = o.top
  return top
}

/**
 * 바닥 경계(원형이면 반지름)에서 1m 안쪽이고, 어떤 장애물의 0.3m 여유 안에도 들지 않아야 걸을 수 있다.
 * footY(발 높이, 기본 0)가 단의 top 가까이면 그 단은 막지 않는다 (점프해서 무대 위로).
 */
export function isWalkable(room: Room, x: number, z: number, footY = 0): boolean {
  const { floor } = room
  if (room.shape === 'circle') {
    if (Math.hypot(x - floor.x, z - floor.z) > floor.w / 2 - MARGIN) return false
  } else if (
    Math.abs(x - floor.x) > floor.w / 2 - MARGIN ||
    Math.abs(z - floor.z) > floor.d / 2 - MARGIN
  )
    return false
  if (room.walkable && !room.walkable(x, z)) return false
  for (const o of room.obstacles ?? []) if (inBox(o, x, z) && !canStand(o, footY)) return false
  return true
}
