/**
 * 1층 로비 — 교회 약도 1층의 둥근 홀 (docs/reference/phase2/floor-1f.jpg).
 * 건축은 build.ts, 좌표는 layout.ts. 여기서는 조명과 정리만 (점광원 6개).
 */
import { useEffect, useMemo } from 'react'
import { PALETTE, hex } from '../../palette'
import { buildLobby } from './build'

export const LIGHTS: [number, number, number, number, number][] = [
  // x, y, z, 세기, 거리 — 가운데 복층 1 + 링 밑 5 (사랑홀 쪽, 양쪽 계단, 남쪽 정문 양옆)
  [0, 8, 0, 0.6, 24],
  [11.5, 4.1, 0, 0.5, 14],
  [-6.5, 4.1, -10.5, 0.45, 13],
  [-6.5, 4.1, 10.5, 0.45, 13],
  [6.5, 4.1, 10.5, 0.4, 13],
  [6.5, 4.1, -10.5, 0.4, 13],
]

export default function LobbyHall() {
  const lobby = useMemo(buildLobby, [])
  useEffect(() => () => lobby.dispose(), [lobby])
  const lamp = hex(PALETTE.lamp)
  return (
    <group>
      <hemisphereLight args={[hex(PALETTE.hemiSky), hex(PALETTE.ground), 0.5]} />
      <ambientLight args={[hex(PALETTE.ambient), 0.12]} />
      {/* 남쪽 유리벽에서 들어오는 낮빛 */}
      <directionalLight args={[hex(PALETTE.sun), 0.4]} position={[-6, 14, 22]} />
      {LIGHTS.map(([x, y, z, i, d]) => (
        <pointLight key={`${x},${z}`} args={[lamp, i, d, 1.6]} position={[x, y, z]} />
      ))}
      <primitive object={lobby.root} />
    </group>
  )
}
