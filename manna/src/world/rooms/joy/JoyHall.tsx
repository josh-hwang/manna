/**
 * B1 기쁨홀 내부 — 사용자가 보낸 영상 재현. 건축은 build.ts, 좌표는 layout.ts. 여기서는 조명과 정리만 (점광원 6).
 */
import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { usePlayer } from '../../../state/player'
import { PALETTE, hex } from '../../palette'
import { buildJoy } from './build'
import { LIGHTS, STAGE } from './layout'
import QtPeople from '../feat/sojeong/qt/QtPeople'
import { JOY_QT } from '../feat/sojeong/qt/qtGroups'
import { buildJoyBand } from '../feat/sojeong/joyBand'

export default function JoyHall() {
  const hall = useMemo(buildJoy, [])
  const band = useMemo(buildJoyBand, [])
  useEffect(() => () => band.dispose(), [band])
  // 무대 앞(무대 끝에서 4m 안)으로 다가오면 찬양팀이 박자에 맞춰 움직인다 (사용자 요청)
  useFrame(({ clock }) => band.animate(clock.elapsedTime, usePlayer.getState().pos[0] > STAGE.x0 - 4))
  useEffect(() => () => hall.dispose(), [hall])
  const lamp = hex(PALETTE.lamp)
  return (
    <group>
      <hemisphereLight args={[hex(PALETTE.hemiSky), hex(PALETTE.ground), 0.28]} />
      <ambientLight args={[hex(PALETTE.ambient), 0.05]} />
      {LIGHTS.map(([x, y, z, i, d]) => (
        <pointLight key={`${x},${z}`} args={[lamp, i, d, 1.4]} position={[x, y, z]} />
      ))}
      <primitive object={hall.root} />
      {/* 앉아서 QT 책을 펼친 사람들 — 모두 무대를 본다 (소정 작업, 사용자 요청) */}
      <QtPeople list={JOY_QT} />
      {/* 무대 위 찬양 중인 찬양팀 (소정 작업, 사용자 요청) */}
      <primitive object={band.root} />
    </group>
  )
}
