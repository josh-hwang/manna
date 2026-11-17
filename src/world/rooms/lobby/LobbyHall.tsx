/**
 * 1층 로비 — 실제 사랑홀 앞 로비 영상 + docs/reference/phase2/lobby-layout.html 재현.
 * 건축은 build.ts, 좌표는 layout.ts. 여기서는 조명과 정리만 (점광원 4개).
 */
import { useEffect, useMemo } from 'react'
import { PALETTE, hex } from '../../palette'
import { buildLobby } from './build'

const LIGHTS: [number, number, number, number, number][] = [
  // x, y, z, 세기, 거리
  [-8, 7.5, -5, 0.55, 22],
  [-6, 7.5, 7, 0.5, 22],
  [9, 4.2, -8, 0.5, 14],
  [7, 7.5, 9, 0.45, 18],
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
