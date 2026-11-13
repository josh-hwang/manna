import { Canvas } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { CHURCH, type RoomId } from '../config/church'
import { usePlayer } from '../state/player'
import { useProfile } from '../state/profile'
import { defaultLook } from './avatar/blocky'
import { ActionButton, Joystick, PlayerController, SeatBar, useKeyboard, type ActionSpot } from './Controls'
import Lobby, { BaseLights, Door, Shell } from './rooms/Lobby'
import PrayerRoom, { KNEEL_SPOT } from './rooms/PrayerRoom'
import { woodFloor } from './rooms/tex'

/** 사랑홀 자리 표시 — Task 5b가 레퍼런스 사랑홀로 바꾼다 */
function SanctuaryPlaceholder() {
  const { floor, doors } = CHURCH.rooms.sanctuary
  const floorTex = useMemo(() => woodFloor(['#5b4a3e', '#6e5a4c', '#54443a'], [8, 12]), [])
  useEffect(() => () => floorTex.dispose(), [floorTex])
  return (
    <group>
      <BaseLights />
      <Shell floor={floor} height={8} wall={0xe9dcc4} base={0xd8cbb4} ceiling={0x3a332c} floorTex={floorTex} />
      <Door position={[doors[0].at[0], floor.z + floor.d / 2]} ry={Math.PI} kind="gold" label="로비" />
    </group>
  )
}

interface RoomView {
  /** 장소 표시 앞 굵은 글씨 (레퍼런스 <b>1F</b>) */
  tag: string
  ceiling: number
  Scene: () => JSX.Element
  spots: ActionSpot[]
}

const ROOMS: Record<RoomId, RoomView> = {
  lobby: { tag: '1F', ceiling: 5, Scene: Lobby, spots: [] },
  sanctuary: { tag: '1F', ceiling: 8, Scene: SanctuaryPlaceholder, spots: [] },
  prayer: {
    tag: '1F',
    ceiling: 3.4,
    Scene: PrayerRoom,
    spots: [
      {
        x: KNEEL_SPOT[0],
        z: KNEEL_SPOT[1] + 0.4,
        radius: 1.6,
        label: '방석에 무릎 꿇고 기도하기',
        run() {
          usePlayer.setState({ pos: [...KNEEL_SPOT], facing: Math.PI })
          usePlayer.getState().sit()
        },
      },
    ],
  },
}

/** 3D 교회: 지금 방 + 내 캐릭터 + 조작 UI */
export default function World() {
  const profile = useProfile((s) => s.profile)!
  const room = usePlayer((s) => s.room)
  const seated = usePlayer((s) => s.seated)
  const look = useMemo(() => defaultLook(profile.id), [profile.id])
  const view = ROOMS[room]
  useKeyboard()

  return (
    <div className="world">
      <Canvas
        legacy
        dpr={[1, 1.75]}
        camera={{ fov: 62, near: 0.1, far: 140, position: [0, 4.2, 9] }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          // 레퍼런스(three r128)와 같은 밝기: 레거시 조명 단위 + 노출 1.05
          gl.useLegacyLights = true
          gl.toneMappingExposure = 1.05
        }}
      >
        <color attach="background" args={['#15120f']} />
        <view.Scene key={room} />
        <PlayerController
          nickname={profile.nickname ?? ''}
          outfitId={profile.equipped_outfit}
          look={look}
          spots={view.spots}
          ceiling={view.ceiling}
        />
      </Canvas>
      <div className="top">
        <div className="pill place">
          <b>{view.tag}</b>
          {CHURCH.rooms[room].name}
        </div>
      </div>
      {seated ? (
        <SeatBar />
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
