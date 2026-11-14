import { Canvas } from '@react-three/fiber'
import { useMemo } from 'react'
import type * as THREE from 'three'
import type { RoomId } from '../config/church'
import { usePlayer } from '../state/player'
import { useProfile } from '../state/profile'
import { useUi } from '../state/ui'
import { setupRenderer } from './renderer'
import { defaultLook } from './avatar/blocky'
import { ActionButton, Joystick, PlayerController, SeatBar, useKeyboard, type ActionSpot } from './Controls'
import OtherPlayers from './OtherPlayers'
import { placeLabel } from './place'
import Lobby from './rooms/Lobby'
import PrayerRoom, { KNEEL_SPOT } from './rooms/PrayerRoom'
import SarangHall, { SarangSeatExtra } from './rooms/sarang/SarangHall'
import { SCREEN_SPOT, SEAT_SPOT, constrainSarangCamera, seatedCameraAt } from './rooms/sarang/layout'
import { seatFor } from './seats'
import AttendanceButton from '../rewards/AttendanceButton'
import PrayerTimer from '../rewards/PrayerTimer'
import { Toaster } from '../ui/Toast'
import SermonPicker from '../worship/SermonPicker'
import HUD from '../ui/HUD'
import { badgesFor } from '../ui/badges'
import { WorshipPanel } from '../worship/WorshipScreen'
import { useWorship } from '../worship/worship'

interface RoomView {
  ceiling: number
  Scene: () => JSX.Element
  spots: ActionSpot[]
  /** 앉았을 때 내 자리 기준 고정 카메라 (없으면 3인칭 유지) */
  seatedCamera?: (seat: [number, number]) => { position: [number, number, number]; lookAt: [number, number, number] }
  /** 방 전용 카메라 제한 */
  constrainCamera?: (cam: THREE.Vector3, px: number, pz: number) => void
  /** 앉은 동안 하단 바에 더할 버튼 */
  SeatExtra?: () => JSX.Element
}

const myId = () => useProfile.getState().profile?.id ?? ''

const ROOMS: Record<RoomId, RoomView> = {
  lobby: { ceiling: 5, Scene: Lobby, spots: [] },
  sanctuary: {
    ceiling: 17,
    Scene: SarangHall,
    spots: [
      {
        x: SEAT_SPOT.x,
        z: SEAT_SPOT.z,
        label: '자리에 앉아 예배드리기',
        run() {
          usePlayer.setState({ pos: seatFor('sanctuary', myId()), facing: Math.PI })
          usePlayer.getState().sit()
        },
      },
      {
        // 큰 왼쪽 스크린 아래 (강단 앞 통로)
        x: SCREEN_SPOT.x,
        z: SCREEN_SPOT.z,
        label: '설교 선택',
        run() {
          useWorship.getState().openPicker()
        },
      },
    ],
    seatedCamera: ([x, z]) => seatedCameraAt(x, z),
    constrainCamera: constrainSarangCamera,
    SeatExtra: SarangSeatExtra,
  },
  prayer: {
    ceiling: 3.4,
    Scene: PrayerRoom,
    spots: [
      {
        x: KNEEL_SPOT[0],
        z: KNEEL_SPOT[1] + 0.4,
        radius: 1.6,
        label: '방석에 무릎 꿇고 기도하기',
        run() {
          usePlayer.setState({ pos: seatFor('prayer', myId()), facing: Math.PI })
          usePlayer.getState().sit()
        },
      },
    ],
    SeatExtra: () => <PrayerTimer />,
  },
}

/** 3D 교회: 지금 방 + 내 캐릭터 + 조작 UI */
export default function World() {
  const profile = useProfile((s) => s.profile)!
  const room = usePlayer((s) => s.room)
  const seated = usePlayer((s) => s.seated)
  const paused = useUi((s) => s.modals > 0)
  const look = useMemo(() => defaultLook(profile.id), [profile.id])
  const view = ROOMS[room]
  const seatCam = useMemo(
    // 고정 시점은 사랑홀에만 있다 (기도실은 3인칭으로 무릎 꿇은 내 모습을 본다)
    () => (view.seatedCamera ? view.seatedCamera(seatFor('sanctuary', profile.id)) : undefined),
    [view, profile.id],
  )
  const place = placeLabel(room, seated)
  useKeyboard()

  return (
    <div className="world">
      <Canvas
        legacy
        dpr={[1, 1.75]}
        camera={{ fov: 62, near: 0.1, far: 140, position: [0, 4.2, 9] }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        onCreated={setupRenderer}
        // 모달(상점·보물창고·설교 선택·말씀)이 열려 있으면 3D를 멈춘다
        frameloop={paused ? 'never' : 'always'}
      >
        <color attach="background" args={['#15120f']} />
        <view.Scene key={room} />
        <OtherPlayers key={room} />
        <PlayerController
          nickname={profile.nickname ?? ''}
          outfitId={profile.equipped_outfit}
          badges={badgesFor(profile)}
          look={look}
          spots={view.spots}
          ceiling={view.ceiling}
          seatedCamera={seatCam}
          constrainCamera={view.constrainCamera}
        />
      </Canvas>
      <div className="top">
        <div className="pill place">
          <b>{place.tag}</b>
          {place.name}
        </div>
      </div>
      <HUD />
      <Toaster />
      <AttendanceButton />
      {room === 'sanctuary' && (
        <>
          <WorshipPanel />
          <SermonPicker />
        </>
      )}
      {seated ? (
        <SeatBar>{view.SeatExtra && <view.SeatExtra />}</SeatBar>
      ) : (
        <>
          <ActionButton />
          <Joystick />
          <div className="hint">
            드래그: 시점 회전 · 탭: 그 자리로 이동
            <br />
            WASD/방향키 · E: 상호작용
          </div>
        </>
      )}
    </div>
  )
}
