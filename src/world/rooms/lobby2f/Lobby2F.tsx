/**
 * 2층 로비 — 1F 둥근 로비 건물(rooms/lobby/build.ts)을 통째로 BALCONY_TOP 만큼 내려 놓고,
 * 그 링 위를 걷는다. 좌표는 layout.ts, 조명만 여기 (점광원 5개).
 */
import { useEffect, useMemo } from 'react'
import { PALETTE, hex } from '../../palette'
import { buildLobby } from '../lobby/build'
import { LIGHTS_2F, LOWER } from './layout'

export default function Lobby2F() {
  const lobby = useMemo(buildLobby, [])
  useEffect(() => () => lobby.dispose(), [lobby])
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
    </group>
  )
}
