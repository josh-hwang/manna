/**
 * B1 기쁨홀 내부 — 사용자가 보낸 영상 재현. 건축은 build.ts, 좌표는 layout.ts. 여기서는 조명과 정리만 (점광원 6).
 */
import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { usePlayer } from '../../../state/player'
import { PALETTE, hex } from '../../palette'
import { buildJoy } from './build'
import { HALF_D, HALF_W, LIGHTS, SCREEN_MAIN, SCREEN_SIDE, STAGE } from './layout'
import HallWorship, { type HallScreen } from '../../../worship/HallWorship'
import QtPeople from '../feat/sojeong/qt/QtPeople'
import { JOY_QT } from '../feat/sojeong/qt/qtGroups'
import { buildJoyBand } from '../feat/sojeong/joyBand'

/** 사랑홀과 같은 예배 영상: 무대 벽 가운데 스크린(소리) + 양옆 벽 스크린 (build.ts 의 판과 같은 자리) */
const JOY_SCREENS: HallScreen[] = [
  { position: [HALF_W - 0.09, SCREEN_MAIN.y + SCREEN_MAIN.h / 2, SCREEN_MAIN.z], rotation: [0, -Math.PI / 2, 0], w: SCREEN_MAIN.w, h: SCREEN_MAIN.h },
  ...[-1, 1].map((s): HallScreen => ({ position: [SCREEN_SIDE.x, SCREEN_SIDE.y + SCREEN_SIDE.h / 2, s * (HALF_D - 0.09)], rotation: [0, s < 0 ? 0 : Math.PI, 0], w: SCREEN_SIDE.w, h: SCREEN_SIDE.h })),
]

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
      {/* 무대 벽·양옆 스크린: 사랑홀과 같은 예배 영상 (사용자 요청). 무대 위·바로 앞에선 찬양팀을 가리지 않게 숨김 */}
      <HallWorship name="joy" screens={JOY_SCREENS} hideNear={(x) => x > STAGE.x0 - 1.5} />
    </group>
  )
}
