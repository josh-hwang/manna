/**
 * 조작 — 레퍼런스 sarang_hall.html 의 조이스틱 · WASD/방향키 · 드래그 시점(yaw/pitch) ·
 * free() 축 분리 이동 · 3인칭 카메라 lerp 추적 이식. 추가: 짧은 탭 → 그 바닥 지점으로 자동 걷기.
 *
 * 성능: 매 프레임 상태는 모듈 ref(input/rig)만 바꾸고, zustand에는 ~10Hz·멈출 때·방 이동 때만 쓴다.
 */
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { create } from 'zustand'
import { CHURCH, isWalkable, platformTop, type RoomId } from '../config/church'
import { useMentoring } from '../mentoring/mentoring'
import { usePlayer } from '../state/player'
import { useWardrobe } from '../state/wardrobe'
import { anyModalOpen, useUi } from '../state/ui'
import { useSpeech } from './speech'
import { Avatar, type AvatarLook } from './avatar/Avatar'
import { isTypingTarget, keyOf, type KeyAction } from './keys'
import { arrivalYaw, firstPersonCamera, followCamera } from './camera'
import { findFloorPath, findRoomRoute, useGuide } from './guide'
import { WALK_SPEED, doorAt, doorHit, joystickToMove, nearestWalkable, slide, step, turnToward, velocity } from './movement'
import { createJump, pressJump, resetJump, spinAngle, stepJump } from './jump'
import { hallShift, isSarangHall } from './seamless'

// ---------- 입력 (프레임 루프가 읽는 가변 상태) ----------
const input = {
  jx: 0,
  jy: 0,
  keys: new Set<KeyAction>(),
  yaw: 0,
  pitch: 0.25,
  lastDrag: 0,
  /** 앉아서 고정 카메라로 보는 중 (드래그가 seatYaw/seatPitch 를 돌린다) */
  seatMode: false,
  seatYaw: 0,
  seatPitch: 0,
  /** 화면의 점프 버튼을 누르고 있는 중 (연속 점프) */
  jumpHeld: false,
}

// ---------- 점프 (Space · 점프 버튼. 공중에서 한 번 더 = 2단 점프, 누르고 있으면 연속) ----------
const jumpState = createJump()

/** 테스트용: 지금 점프 높이 */
export const jumpHeight = () => jumpState.y

function tryJump() {
  const s = usePlayer.getState()
  if (s.seated || anyModalOpen()) return
  pressJump(jumpState)
}

/** 조이스틱 오른쪽 점프 버튼 — 누르고 있으면 착지할 때마다 다시 뛴다 */
export function JumpButton() {
  const pid = useRef<number | null>(null)
  const end = (e: React.PointerEvent) => {
    if (e.pointerId !== pid.current) return
    pid.current = null
    input.jumpHeld = false
  }
  useEffect(() => () => { input.jumpHeld = false }, [])
  return (
    <button
      className="jump"
      aria-label="점프"
      onPointerDown={(e) => {
        e.preventDefault()
        pid.current = e.pointerId
        e.currentTarget.setPointerCapture(e.pointerId)
        input.jumpHeld = true
        tryJump()
      }}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
    >
      ⤒
    </button>
  )
}

// ---------- 상호작용 지점 ----------
export interface ActionSpot {
  x: number
  z: number
  label: string
  run(): void
  /** 버튼이 뜨는 거리 (기본 2.2m, 레퍼런스 SPOTS) */
  radius?: number
  /** 층이 겹친 계단실: 이 지점이 있는 층 바닥 높이 — 있으면 그 높이 근처(±1.2m)에서만 뜬다 */
  y?: number
}

export const useNear = create<{ spot: ActionSpot | null }>(() => ({ spot: null }))

/** 테스트용: 지금 눌려 있는 게임 키 */
export const heldKeys = (): ReadonlySet<KeyAction> => input.keys

function runNear() {
  const spot = useNear.getState().spot
  if (spot && !usePlayer.getState().seated && !anyModalOpen()) spot.run()
}

// ---------- DOM 오버레이 ----------
/** 왼쪽 아래 조이스틱 (레퍼런스 #joy/#knob: 118px, 반경 45px) */
export function Joystick() {
  const knob = useRef<HTMLDivElement>(null)
  const pid = useRef<number | null>(null)
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    let dx = e.clientX - r.left - 59
    let dy = e.clientY - r.top - 59
    const l = Math.hypot(dx, dy)
    const m = 45
    if (l > m) {
      dx *= m / l
      dy *= m / l
    }
    input.jx = dx / m
    input.jy = dy / m
    if (knob.current) knob.current.style.transform = `translate(${dx}px,${dy}px)`
  }
  const end = (e: React.PointerEvent) => {
    if (e.pointerId !== pid.current) return
    pid.current = null
    input.jx = input.jy = 0
    if (knob.current) knob.current.style.transform = ''
  }
  useEffect(() => () => { input.jx = input.jy = 0 }, [])
  return (
    <div
      className="joy"
      onPointerDown={(e) => {
        pid.current = e.pointerId
        e.currentTarget.setPointerCapture(e.pointerId)
        move(e)
      }}
      onPointerMove={(e) => e.pointerId === pid.current && move(e)}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <div className="knob" ref={knob} />
    </div>
  )
}

/** 상호작용 지점 근처에서 하단 가운데 액션 버튼 (레퍼런스 #act) */
export function ActionButton() {
  const spot = useNear((s) => s.spot)
  if (!spot) return null
  return (
    <button className="act" onClick={runNear}>
      {spot.label}
      <small>E</small>
    </button>
  )
}

/** 앉은(무릎 꿇은) 동안 하단 바 (레퍼런스 #seatbar). children = 방별 추가 버튼 (사랑홀 📖 말씀) */
export function SeatBar({ children }: { children?: React.ReactNode }) {
  const stand = usePlayer((s) => s.stand)
  return (
    <div className="seatbar">
      {children}
      <button className="dark" onClick={stand}>일어나기</button>
    </div>
  )
}

/** WASD/방향키 · E: 상호작용 · Esc: 일어나기(양육 중 제외) — e.code 기준이라 한글 IME에서도 동작 (R10) */
export function useKeyboard() {
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target as HTMLElement | null)) return
      if (anyModalOpen()) return // 모달 위에서는 걷기·상호작용 없음
      const k = keyOf(e.code, e.key)
      if (!k) return
      // 방향키가 페이지를 스크롤하지 않게
      if (k !== 'act' && k !== 'escape' && k !== 'view') e.preventDefault()
      if (k === 'view') {
        usePlayer.getState().toggleView()
        return
      }
      if (k === 'jump' && !e.repeat) tryJump()
      input.keys.add(k)
      if (k === 'act') runNear()
      // 양육 중에는 Esc로 일어나지 않는다 (일어나면 대화가 사라진다 — '양육 마치기'·'일어나기' 버튼으로만)
      if (k === 'escape' && usePlayer.getState().seated && !useMentoring.getState().session) usePlayer.getState().stand()
    }
    const up = (e: KeyboardEvent) => {
      const k = keyOf(e.code, e.key)
      if (k) input.keys.delete(k)
    }
    const clear = () => input.keys.clear()
    addEventListener('keydown', down)
    addEventListener('keyup', up)
    addEventListener('blur', clear)
    // 모달이 열리면 누르고 있던 키를 놓은 것으로
    const unsub = useUi.subscribe((st, prev) => {
      if (st.modals > 0 && prev.modals === 0) clear()
    })
    return () => {
      unsub()
      removeEventListener('keydown', down)
      removeEventListener('keyup', up)
      removeEventListener('blur', clear)
      clear()
    }
  }, [])
}

// ---------- 캔버스 안: 내 캐릭터 + 이동 + 카메라 ----------
const TAP_PX = 8
const TAP_MS = 250
const STORE_HZ = 10
/** 작은 방에서도 카메라가 너무 붙지 않게 벽 밖으로 이만큼 나갈 수 있다 (벽·문은 안쪽만 보이는 평면이라 밖에서는 안 가린다) */
const CAM_OUTSIDE = 2.5
const _ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
const _ndc = new THREE.Vector2()
const _hit = new THREE.Vector3()
const _camT = new THREE.Vector3()
const _look = new THREE.Vector3()
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

/** 바닥 탭/드래그: 짧은 탭은 목적지, 그 외 드래그는 시점 회전 (레퍼런스 cv pointer 핸들러) */
function usePointerControls(room: () => RoomId) {
  const { gl, camera, raycaster } = useThree()
  useEffect(() => {
    const el = gl.domElement
    let did: number | null = null
    let lx = 0, ly = 0, sx = 0, sy = 0, st = 0
    const down = (e: PointerEvent) => {
      if (did !== null) return
      did = e.pointerId
      lx = sx = e.clientX
      ly = sy = e.clientY
      st = performance.now()
      el.setPointerCapture(did)
    }
    const move = (e: PointerEvent) => {
      if (e.pointerId !== did) return
      const dx = e.clientX - lx, dy = e.clientY - ly
      lx = e.clientX
      ly = e.clientY
      if (Math.hypot(e.clientX - sx, e.clientY - sy) < TAP_PX) return // 탭일 수도 있으니 아직 돌리지 않음
      if (input.seatMode) {
        // 레퍼런스 seatLook: 앉은 자리에서 둘러보기 (좌우 ±1.2, 위아래 -.4~.6)
        input.seatYaw = clamp(input.seatYaw - dx * 0.004, -1.2, 1.2)
        input.seatPitch = clamp(input.seatPitch - dy * 0.003, -0.4, 0.6)
        return
      }
      input.lastDrag = performance.now()
      input.yaw -= dx * 0.006
      const first = usePlayer.getState().viewMode === 'first'
      input.pitch = clamp(input.pitch + dy * 0.004, first ? -0.55 : 0.02, first ? 0.75 : 1.1)
    }
    const up = (e: PointerEvent) => {
      if (e.pointerId !== did) return
      did = null
      const tap = Math.hypot(e.clientX - sx, e.clientY - sy) < TAP_PX && performance.now() - st < TAP_MS
      if (!tap || usePlayer.getState().seated || anyModalOpen()) return
      const r = el.getBoundingClientRect()
      _ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
      raycaster.setFromCamera(_ndc, camera)
      if (!raycaster.ray.intersectPlane(_ground, _hit)) return
      const rm = CHURCH.rooms[room()]
      // 무대 위에 서 있으면 무대 위 지점도 그대로 목적지로 (아니면 가장 가까운 바닥)
      usePlayer.getState().setTarget(isWalkable(rm, _hit.x, _hit.z, jumpState.y) ? [_hit.x, _hit.z] : nearestWalkable(rm, _hit.x, _hit.z))
    }
    const cancel = (e: PointerEvent) => {
      if (e.pointerId === did) did = null
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', cancel)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', cancel)
    }
  }, [gl, camera, raycaster, room])
}

export interface PlayerControllerProps {
  nickname: string
  outfitId: string
  look: AvatarLook
  badges?: string
  spots: ActionSpot[]
  /** 카메라가 넘지 않는 천장 높이 */
  ceiling: number
  /** 앉으면 이 고정 시점으로 가고 내 아바타를 숨긴다 (사랑홀). 없으면 3인칭 그대로 (기도실 무릎 꿇기) */
  seatedCamera?: { position: [number, number, number]; lookAt: [number, number, number] }
  /** 방 전용 카메라 제한. 주면 기본 클램프(벽 밖 2.5m·ceiling) 대신 이것만 쓴다. (px,pz) = 내 위치 */
  constrainCamera?: (cam: THREE.Vector3, px: number, pz: number) => void
  /** 카메라가 보는 곳: 내 캐릭터에서 앞으로 ahead m, 높이 y (없으면 내 캐릭터 1.2m). 강당처럼 먼 무대를 보여줄 때 */
  lookAhead?: { ahead: number; y: number }
}

/** 서 있을 때 보는 곳 (방마다 lookAhead 가 없으면): 내 캐릭터 너머 앞쪽 눈높이 — 바닥만 내려다보지 않게 */
export const DEFAULT_LOOK = { ahead: 4, y: 1.6 }

/** 내 캐릭터를 그리고, 매 프레임 이동·문·상호작용·카메라를 처리한다 */
export function PlayerController({ nickname, outfitId, look, badges, spots, ceiling, seatedCamera, constrainCamera, lookAhead }: PlayerControllerProps) {
  const rig = useRef<THREE.Group>(null)
  const marker = useRef<THREE.Mesh>(null)
  const [walking, setWalking] = useState(false)
  const seated = usePlayer((s) => s.seated)
  const kneeling = usePlayer((s) => s.pose === 'kneel')
  const sitting = usePlayer((s) => s.pose === 'sit')
  const drink = usePlayer((s) => s.drink)
  const emote = usePlayer((s) => s.emote)
  const custom = useWardrobe((s) => s.equipped)
  const camera = useThree((s) => s.camera)
  const spotsRef = useRef(spots)
  spotsRef.current = spots
  const ceilRef = useRef(ceiling)
  ceilRef.current = ceiling
  const seatCamRef = useRef(seatedCamera)
  seatCamRef.current = seatedCamera
  const constrainRef = useRef(constrainCamera)
  constrainRef.current = constrainCamera
  const lookRef = useRef(lookAhead)
  lookRef.current = lookAhead

  // 프레임 루프 전용 가변 상태
  const cur = useRef({
    room: null as RoomId | null,
    synced: null as [number, number] | null, // 마지막으로 스토어와 맞춘 pos 객체
    x: 0, z: 0, face: Math.PI,
    y: 0, // 발 높이 (가운데 단처럼 한 칸 높은 바닥이면 부드럽게 올라선다)
    walking: false, dirty: false, syncT: 0,
    armed: false, // 방금 들어온 문 위에서 곧장 되돌아가지 않도록
    seated: false,
    viewMode: usePlayer.getState().viewMode,
    syncedYaw: 0,
    yawT: 0,
    guidePath: [] as [number, number][],
    guideKey: null as string | null,
    guideBlockedLen: 0,
    guideAvoidR: 0.85,
    stuckTime: 0,
    stuckOrigin: null as [number, number] | null,
    detourTries: 0,
  })
  const roomRef = useRef<() => RoomId>(() => usePlayer.getState().room)
  usePointerControls(roomRef.current)

  useEffect(() => () => {
    useNear.setState({ spot: null })
    input.seatMode = false
  }, [])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const c = cur.current
    const s = usePlayer.getState()

    // 스토어가 바깥에서 바뀌었으면(방 이동·방석 위치 등) 그 값을 받아들인다
    const roomChanged = s.room !== c.room
    const viewChanged = s.viewMode !== c.viewMode
    if (viewChanged) {
      c.viewMode = s.viewMode
      input.pitch = s.viewMode === 'first' ? 0.05 : 0.25
    }
    // 사랑홀 흰 계단을 걸어서 1층↔2층: 같은 자리면 시점을 새로 잡지 않고 카메라만 층 높이만큼 옮긴다
    const seamless = roomChanged && !!c.room && isSarangHall(c.room) && isSarangHall(s.room) && Math.hypot(s.pos[0] - c.x, s.pos[1] - c.z) < 0.5
    if (seamless) camera.position.y += hallShift(s.room)
    if (roomChanged || s.pos !== c.synced) {
      c.x = s.pos[0]
      c.z = s.pos[1]
      c.face = s.facing
      c.synced = s.pos
      if (roomChanged) {
        c.room = s.room
        c.y = CHURCH.rooms[s.room].floorY?.(c.x, c.z, s.arrivalY ?? undefined) ?? 0
        c.armed = false
        c.guidePath = []
        c.guideKey = null
        c.guideBlockedLen = 0
        c.guideAvoidR = 0.85
        c.stuckTime = 0
        c.stuckOrigin = null
        c.detourTries = 0
        if (useGuide.getState().blockedSpots.length) useGuide.getState().clearBlocked()
        if (!seamless) {
          input.yaw = arrivalYaw(s.facing) // 들어올 때 내 등 뒤에서 (방마다 arriveFacing)
          // 원형커피숍은 계단으로 내려오므로 카메라를 위로 (카페 전체가 보이게)
          const cafePitch = s.room === 'cafe' ? 0.02 : 0.25
          input.pitch = s.viewMode === 'first' ? 0.05 : cafePitch
        }
        c.syncedYaw = input.yaw
        usePlayer.setState({ gazeYaw: input.yaw })
        if (!seamless) { velocity.x = 0; velocity.z = 0 } // 방 전환 시 관성 리셋
      }
    }
    const room = CHURCH.rooms[s.room]

    // ----- 이동 -----
    let moved = false
    if (!s.seated) {
      const k = input.keys
      let ix = input.jx, iz = input.jy
      if (k.has('up')) iz -= 1
      if (k.has('down')) iz += 1
      if (k.has('left')) ix -= 1
      if (k.has('right')) ix += 1
      const isFirst = s.viewMode === 'first'
      let dx = 0, dz = 0
      let turningFirst = false
      if (isFirst) {
        // 1인칭(아바타 시선): 좌우(A/D·←/→·조이스틱 좌우)는 아바타와 카메라를 함께 회전, 앞뒤(W/S)만 이동
        if (Math.abs(ix) > 0.08) {
          input.yaw -= clamp(ix, -1, 1) * 2.4 * dt
          turningFirst = true
        }
        if (Math.abs(iz) > 0.08) {
          ;[dx, dz] = joystickToMove(0, clamp(iz, -1, 1), input.yaw, iz > 0 ? WALK_SPEED * 0.75 : WALK_SPEED, dt)
        }
      } else {
        ;[dx, dz] = joystickToMove(ix, iz, input.yaw, WALK_SPEED, dt)
      }
      const manual = turningFirst || dx !== 0 || dz !== 0
      let target = s.target
      const guide = useGuide.getState()
      if ((manual || target) && guide.autoWalk) {
        guide.setAutoWalk(false)
        c.guidePath = []
        c.guideKey = null
        c.stuckTime = 0
        c.stuckOrigin = null
        c.detourTries = 0
      }
      if (manual && target) {
        s.setTarget(null)
        target = null
      }
      if (!manual && target && Math.hypot(target[0] - c.x, target[1] - c.z) < 1e-3) {
        s.setTarget(null) // 이미 그 자리
        target = null
      }
      const autoGuiding = !manual && !target && guide.autoWalk && !!guide.targetRoom && guide.targetRoom !== s.room
      if (!manual && target) {
        const n = step([c.x, c.z], target, WALK_SPEED, dt)
        dx = n[0] - c.x
        dz = n[1] - c.z
      } else if (autoGuiding && guide.targetRoom) {
        const gKey = `${s.room}->${guide.targetRoom}`
        if (
          c.guideKey !== gKey ||
          c.guidePath.length === 0 ||
          c.guideBlockedLen !== guide.blockedSpots.length ||
          c.guideAvoidR !== guide.avoidRadius
        ) {
          c.guideKey = gKey
          c.guideBlockedLen = guide.blockedSpots.length
          c.guideAvoidR = guide.avoidRadius
          const route = findRoomRoute(s.room, guide.targetRoom, [c.x, c.z], c.y)
          if (route.length > 0) {
            const path = findFloorPath(room, [c.x, c.z], route[0].doorAt, {
              blocked: guide.blockedSpots,
              avoidRadius: guide.avoidRadius,
              startY: c.y,
              goalY: route[0].doorY,
            })
            c.guidePath = path.slice(1)
          } else {
            c.guidePath = []
          }
        }
        const wpTol = room.id === 'hpstair' || room.id === 'sarangstair' ? 0.28 : 0.45
        while (c.guidePath.length > 1 && Math.hypot(c.guidePath[0][0] - c.x, c.guidePath[0][1] - c.z) < wpTol) {
          c.guidePath.shift()
        }
        if (c.guidePath.length > 0) {
          const n = step([c.x, c.z], c.guidePath[0], WALK_SPEED, dt)
          dx = n[0] - c.x
          dz = n[1] - c.z
        }
      }
      if (dx !== 0 || dz !== 0) {
        const [nx, nz] = slide(room, [c.x, c.z], dx, dz, jumpState.y)
        moved = nx !== c.x || nz !== c.z
        c.x = nx
        c.z = nz
        if (moved) {
          if (isFirst && manual) {
            // 1인칭 수동 이동 중에는 항상 아바타 시선 방향과 일치 (뒷걸음질 시 180도 돌아서지 않게)
            c.face = input.yaw + Math.PI
          } else {
            c.face = turnToward(c.face, Math.atan2(dx, dz), Math.min(1, dt * 10))
            if (isFirst) input.yaw = c.face + Math.PI
          }
        }
        // 도착했거나 벽·장애물에 완전히 막히면 목적지 취소
        if (target && (!moved || Math.hypot(target[0] - nx, target[1] - nz) < 1e-3)) s.setTarget(null)
        // 3인칭 앞으로 걷거나 자동 이동할 때 카메라가 천천히 등 뒤로
        if (!isFirst && ((manual && moved && performance.now() - input.lastDrag > 1200 && iz < -0.3) || (autoGuiding && moved && performance.now() - input.lastDrag > 1200)))
          input.yaw = turnToward(input.yaw, c.face + Math.PI, Math.min(1, dt * 2.0))
      }
      // 길잡이 안내 중(자동 이동 또는 직접 걷기 시도 중) 장애물에 걸려 1초 이상 제자리에 머물면 우회 경로로 다시 안내
      const tryingWalk = autoGuiding || ((dx !== 0 || dz !== 0) && !!guide.targetRoom && guide.targetRoom !== s.room)
      if (tryingWalk && guide.targetRoom && guide.targetRoom !== s.room) {
        if (!c.stuckOrigin) {
          c.stuckOrigin = [c.x, c.z]
          c.stuckTime = 0
        } else if (Math.hypot(c.x - c.stuckOrigin[0], c.z - c.stuckOrigin[1]) >= 0.45) {
          c.stuckOrigin = [c.x, c.z]
          c.stuckTime = 0
          c.detourTries = 0
        } else {
          c.stuckTime += dt
          if (c.stuckTime >= 1.0) {
            const wp = c.guidePath[0]
            const vx = wp ? wp[0] - c.x : (dx !== 0 || dz !== 0 ? dx : Math.sin(c.face))
            const vz = wp ? wp[1] - c.z : (dx !== 0 || dz !== 0 ? dz : Math.cos(c.face))
            const vlen = Math.hypot(vx, vz) || 1
            const nextAvoid = 0.85 + c.detourTries * 0.25
            guide.addBlocked([c.x + (vx / vlen) * 0.55, c.z + (vz / vlen) * 0.55], nextAvoid)
            const gNow = useGuide.getState()
            const blocked = gNow.blockedSpots
            const route = findRoomRoute(s.room, guide.targetRoom, [c.x, c.z], c.y)
            if (route.length > 0 && c.detourTries < 6) {
              let detour = findFloorPath(room, [c.x, c.z], route[0].doorAt, {
                blocked,
                avoidRadius: nextAvoid,
                startY: c.y,
                goalY: route[0].doorY,
              })
              // 직선 fallback 으로 막힌 방향을 그대로 가리키면 좌우 걷기 가능한 옆 칸으로 1단계 비켜선다
              if (detour.length <= 2) {
                const px = -vz / vlen
                const pz = vx / vlen
                const dirs = c.detourTries % 2 === 0 ? [1, -1] : [-1, 1]
                let sidestep: [number, number] | null = null
                for (const dist of [1.0, 0.7, 0.45]) {
                  for (const sgn of dirs) {
                    const sx = c.x + px * dist * sgn
                    const sz = c.z + pz * dist * sgn
                    if (
                      isWalkable(room, sx, sz, c.y) &&
                      !blocked.some((b) => Math.hypot(b[0] - sx, b[1] - sz) < 0.4)
                    ) {
                      sidestep = [sx, sz]
                      break
                    }
                  }
                  if (sidestep) break
                }
                if (sidestep) detour = [[c.x, c.z], sidestep, ...detour.slice(1)]
              }
              c.guidePath = detour.slice(1)
              c.guideBlockedLen = blocked.length
              c.guideAvoidR = nextAvoid
              c.stuckOrigin = [c.x, c.z]
              c.stuckTime = 0
              c.detourTries += 1
            } else {
              if (autoGuiding) guide.setAutoWalk(false)
              c.stuckTime = 0
              c.stuckOrigin = [c.x, c.z]
              c.detourTries = 0
            }
          }
        }
      } else {
        c.stuckTime = 0
        c.stuckOrigin = null
        c.detourTries = 0
      }
    }
    if (moved !== c.walking) {
      c.walking = moved
      setWalking(moved)
      if (moved && s.emote) s.setEmote(null)
    }

    // ----- 스토어 동기화 (거칠게) -----
    if (s.viewMode === 'first' && !moved && !s.seated) {
      c.face = input.yaw + Math.PI
    }
    c.yawT += dt
    if (Math.abs(input.yaw - c.syncedYaw) > 0.012 && c.yawT >= 0.06) {
      c.syncedYaw = input.yaw
      c.yawT = 0
      usePlayer.setState({ gazeYaw: input.yaw, facing: c.face })
    }
    if (moved) {
      c.dirty = true
      c.syncT += dt
    }
    if (c.dirty && (c.syncT >= 1 / STORE_HZ || !moved)) {
      c.synced = [c.x, c.z]
      c.dirty = false
      c.syncT = 0
      usePlayer.setState({ pos: c.synced, posY: c.y, facing: c.face })
    }

    // ----- 문 -----
    if (!c.armed) {
      if (!doorAt(room, c.x, c.z, 1.5, c.y)) c.armed = true
    } else if (moved) {
      const d = doorHit(room, c.x, c.z, 1, c.y)
      if (d) s.walkThrough(d.to, d.pair, [c.x, c.z], c.face)
    }

    // ----- 상호작용 지점 -----
    let best: ActionSpot | null = null
    if (!s.seated) {
      let bd = Infinity
      for (const sp of spotsRef.current) {
        if (sp.y !== undefined && Math.abs(sp.y - c.y) > 1.2) continue
        const d = Math.hypot(sp.x - c.x, sp.z - c.z)
        if (d < (sp.radius ?? 2.2) && d < bd) {
          bd = d
          best = sp
        }
      }
    }
    if (best !== useNear.getState().spot) useNear.setState({ spot: best })

    // ----- 내 캐릭터 -----
    // 층이 겹친 계단실: 방을 막 옮겼으면 도착한 층 높이, 아니면 지금 높이에 가장 가까운 바닥
    const fy = room.floorY?.(c.x, c.z, roomChanged ? s.arrivalY ?? undefined : c.y) ?? 0
    c.y = roomChanged || s.seated ? fy : c.y + (fy - c.y) * Math.min(1, dt * 14)
    // 점프: 앉았거나 방을 옮기면 땅으로, 아니면 Space·점프 버튼을 누르고 있는 동안 연속으로
    // 무대·강단(높이가 있는 장애물) 위면 그 높이에 착지, 걸어 나가면 떨어진다
    if (roomChanged || s.seated) resetJump(jumpState, platformTop(room, c.x, c.z, Infinity))
    else {
      jumpState.base = platformTop(room, c.x, c.z, jumpState.y)
      stepJump(jumpState, dt, (input.keys.has('jump') || input.jumpHeld) && !anyModalOpen())
    }
    if (rig.current) {
      rig.current.position.set(c.x, c.y + jumpState.y, c.z)
      rig.current.rotation.y = c.face + spinAngle(jumpState)
    }
    if (marker.current) {
      const t = usePlayer.getState().target
      marker.current.visible = !!t
      if (t) marker.current.position.set(t[0], (room.floorY?.(t[0], t[1]) ?? 0) + 0.02, t[1])
    }

    // ----- 앉기 시점 (레퍼런스 sitDown/standUp) -----
    const seatCam = seatCamRef.current
    if (s.seated !== c.seated) {
      c.seated = s.seated
      if (s.seated) input.seatYaw = input.seatPitch = 0
      else if (seatCam) input.yaw = 0 // standUp: 다시 강단 쪽을 보며
    }
    input.seatMode = s.seated && !!seatCam
    if (input.seatMode && seatCam) {
      const [px, py, pz] = seatCam.position
      const dx = seatCam.lookAt[0] - px, dz = seatCam.lookAt[2] - pz, hl = Math.hypot(dx, dz)
      const cs = Math.cos(input.seatYaw), sn = Math.sin(input.seatYaw)
      _camT.set(px, py, pz)
      if (roomChanged) camera.position.copy(_camT)
      else camera.position.lerp(_camT, Math.min(1, dt * 3))
      _look.set(px + dx * cs + dz * sn, seatCam.lookAt[1] + input.seatPitch * hl, pz - dx * sn + dz * cs)
      camera.lookAt(_look)
      return
    }

    // ----- 카메라 (1인칭 뒷통수 시점 또는 3인칭 레퍼런스 공식) -----
    const { floor } = room
    const clampCam = (x: number, y: number, z: number) => {
      _camT.set(x, y, z)
      if (constrainRef.current) constrainRef.current(_camT, c.x, c.z)
      else {
        _camT.x = clamp(x, floor.x - floor.w / 2 - CAM_OUTSIDE, floor.x + floor.w / 2 + CAM_OUTSIDE)
        _camT.z = clamp(z, floor.z - floor.d / 2 - CAM_OUTSIDE, floor.z + floor.d / 2 + CAM_OUTSIDE)
        _camT.y = clamp(y, 0.8, ceilRef.current - 0.35)
      }
    }
    if (s.viewMode === 'first') {
      const fp = firstPersonCamera(c.x, c.y + jumpState.y, c.z, input.yaw, input.pitch, s.pose)
      clampCam(fp.position.x, fp.position.y, fp.position.z)
      camera.position.lerp(_camT, Math.min(1, dt * 15))
      _look.set(fp.lookAt.x, fp.lookAt.y, fp.lookAt.z)
      camera.lookAt(_look)
      return
    }
    const { x: cx, y: cy0, z: cz } = followCamera(c.x, c.z, input.yaw, input.pitch)
    // 높낮이가 큰 바깥(계단·광장)에서는 카메라·보는 곳도 내 발 높이만큼 올린다
    // 무대 위에 올라서면 그 높이만큼도 (점프 중 오르내림은 따라가지 않아 화면이 흔들리지 않는다)
    const lift = (room.cameraFollowsFloor ? c.y : 0) + jumpState.base
    const cy = cy0 + lift
    clampCam(cx, cy, cz)
    if ((roomChanged && !seamless) || viewChanged) camera.position.copy(_camT)
    else camera.position.lerp(_camT, Math.min(1, dt * 8))
    const la = lookRef.current ?? DEFAULT_LOOK
    if (la) {
      const lookDist = la.ahead
      _look.set(
        c.x - Math.sin(input.yaw) * lookDist * Math.cos(input.pitch),
        la.y + lift - Math.sin(input.pitch) * lookDist,
        c.z - Math.cos(input.yaw) * lookDist * Math.cos(input.pitch),
      )
    } else _look.set(c.x, 1.2 + lift, c.z)
    camera.lookAt(_look)
  })

  const mySay = useSpeech((s) => s.mine?.text)

  return (
    <>
      <group ref={rig}>
        {!(seated && seatedCamera) && <Avatar
          nickname={nickname}
          outfitId={outfitId}
          look={look}
          position={[0, 0]}
          facing={0}
          walking={walking}
          badges={badges}
          isMe
          kneeling={kneeling}
          sitting={sitting}
          drink={drink}
          emote={emote}
          say={mySay}
          custom={custom}
        />}
        {/* 1인칭에서도 내 머리 위 닉네임을 보여 준다 (사용자 요청 — 예전에는 1인칭이면 숨겼다) */}
      </group>
      <mesh ref={marker} rotation-x={-Math.PI / 2} visible={false}>
        <ringGeometry args={[0.18, 0.26, 24]} />
        <meshBasicMaterial color={0xffd27a} transparent opacity={0.7} />
      </mesh>
    </>
  )
}
