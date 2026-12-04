/**
 * 1층 로비 — 교회 약도 1층 사랑홀 로비 (광장 쪽 청동틀 유리문 ↔ 사랑홀 입구 6).
 * 건축은 build.ts, 좌표는 layout.ts. 여기서는 조명과 정리만 (점광원 6개).
 */
import { useEffect, useMemo } from 'react'
import { useBulletin } from '../../../bulletin/bulletin'
import { PALETTE, hex } from '../../palette'
import { buildLobby } from './build'
import ChristmasTree from './ChristmasTree'
import StandingPeople from '../feat/sojeong/npc/StandingPeople'
import WorshipMirrors from '../feat/sojeong/worship/WorshipMirrors'
import { CABINET, CABINETS_Z } from './layout'
import Vestibule from '../feat/sojeong/vestibule/Vestibule'
import { BULLETIN_BOARDS, EAST_X } from './layout'

export const LIGHTS: [number, number, number, number, number][] = [
  // x, y, z, 세기, 거리 — 1F 천장(6m) 밑: 유리문 쪽 3 + 사랑홀 쪽 3
  [-4, 5.5, -9, 0.47, 15],
  [-4, 5.5, 0, 0.47, 15],
  [-4, 5.5, 9, 0.47, 15],
  [5.5, 5.5, -8, 0.50, 15],
  [5.5, 5.5, 0, 0.55, 15],
  [5.5, 5.5, 8, 0.50, 15],
]

export default function LobbyHall() {
  const lobby = useMemo(buildLobby, [])
  useEffect(() => () => lobby.dispose(), [lobby])
  const lamp = hex(PALETTE.lamp)
  return (
    <group>
      <hemisphereLight args={[hex(PALETTE.hemiSky), hex(PALETTE.ground), 0.5]} />
      <ambientLight args={[hex(PALETTE.ambient), 0.12]} />
      {/* 서쪽 광장 유리문으로 들어오는 낮빛 */}
      <directionalLight args={[hex(PALETTE.sun), 0.4]} position={[-30, 16, 6]} />
      {LIGHTS.map(([x, y, z, i, d]) => (
        <pointLight key={`${x},${z}`} args={[lamp, i, d, 1.6]} position={[x, y, z]} />
      ))}
      <primitive object={lobby.root} />
      {/* 이중 유리문 · 주보 비치대 (소정 작업, 사용자 사진) */}
      <Vestibule />
      <ChristmasTree />
      {/* 정문 앞 주보 테이블 안내위원 (소정 작업) */}
      <StandingPeople room="lobby" />
      {/* 예배 참여 뒤 나무장 TV 넷에도 같은 영상 (음소거) */}
      <WorshipMirrors name="lobby-tv" screens={CABINETS_Z.map((z) => ({ x: EAST_X - 0.135, y: CABINET.h + 0.45, z, w: 0.96, h: 0.54, ry: -Math.PI / 2 }))} />
      {BULLETIN_BOARDS.map((b) => (
        <mesh
          key={b.id}
          position={[EAST_X - 0.11, 1.65, b.z]}
          rotation-y={-Math.PI / 2}
          onClick={(e) => {
            e.stopPropagation()
            useBulletin.getState().open()
          }}
        >
          <planeGeometry args={[2.3, 1.5]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      ))}
    </group>
  )
}
