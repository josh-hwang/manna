/**
 * 2층 로비 — 1F 둥근 로비 건물(rooms/lobby/build.ts)을 통째로 BALCONY_TOP 만큼 내려 놓고,
 * 그 위를 걷는다. 2F 에만 있는 가구는 build.ts (사용자 영상 기준). 좌표는 layout.ts, 조명만 여기.
 */
import { useEffect, useMemo } from 'react'
import { PALETTE, hex } from '../../palette'
import { buildLobby } from '../lobby/build'
import { buildLobby2F } from './build'
import { Door } from '../Lobby'
import { EAST_X } from '../lobby/layout'
import RestingPeople, { ARMCHAIR_FIT } from '../feat/sojeong/npc/RestingPeople'
import WorshipMirrors from '../feat/sojeong/worship/WorshipMirrors'
import { LOBBY2F_SITTERS } from '../feat/sojeong/qt/qtGroups'
import { GATHER_Z, LIGHTS_2F, LOWER, SARANG_SIDE_DOORS_2F, TV_2F } from './layout'

export default function Lobby2F() {
  const lobby = useMemo(buildLobby, [])
  useEffect(() => () => lobby.dispose(), [lobby])
  // 영상 속 2F 가구 (TV·모임 의자·나무 기둥·칸막이·세족 조각상·스탠딩 테이블)
  const furniture = useMemo(buildLobby2F, [])
  useEffect(() => () => furniture.dispose(), [furniture])
  const lamp = hex(PALETTE.lamp)
  return (
    <group>
      <hemisphereLight args={[hex(PALETTE.hemiSky), hex(PALETTE.ground), 0.5]} />
      <ambientLight args={[hex(PALETTE.ambient), 0.12]} />
      {/* 서쪽 광장 유리벽으로 들어오는 낮빛 */}
      <directionalLight args={[hex(PALETTE.sun), 0.4]} position={[-30, 12, 6]} />
      {LIGHTS_2F.map(([x, y, z, i, d]) => (
        <pointLight key={`${x},${y},${z}`} args={[lamp, i, d, 1.6]} position={[x, y, z]} />
      ))}
      <group position={[0, LOWER, 0]}>
        <primitive object={lobby.root} />
      </group>
      <primitive object={furniture.root} />
      {/* 모임 의자에 앉아 있는 사람들 (소정 작업, 사용자 요청) */}
      <RestingPeople list={LOBBY2F_SITTERS} fit={ARMCHAIR_FIT} />
      {/* 예배 참여 뒤 2F 로비 TV 둘에도 같은 영상 (음소거) */}
      <WorshipMirrors name="lobby2f-tv" screens={GATHER_Z.map((z) => ({ x: EAST_X - 0.085, y: TV_2F.y, z, w: TV_2F.w, h: TV_2F.h, ry: -Math.PI / 2 }))} />
      {/* 사랑홀 쪽 벽 남북 끝 입구 조금 안쪽 문 → 사랑홀 2층 가로 통로 옆벽 출입구 */}
      {SARANG_SIDE_DOORS_2F.map(([, z]) => (
        <Door key={z} position={[EAST_X - 0.02, z]} ry={-Math.PI / 2} kind="gold" label="사랑홀 2층" />
      ))}
    </group>
  )
}
