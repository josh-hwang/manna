/**
 * 1층 로비 — 교회 약도 1층 사랑홀 로비 (광장 쪽 청동틀 유리문 ↔ 사랑홀 입구 6).
 * 건축은 build.ts, 좌표는 layout.ts. 여기서는 조명과 정리만 (점광원 6개).
 */
import { useEffect, useMemo } from 'react'
import { PALETTE, hex } from '../../palette'
import { buildLobby } from './build'

export const LIGHTS: [number, number, number, number, number][] = [
  // x, y, z, 세기, 거리 — 유리문 쪽 복층 2 + 발코니 밑 사랑홀 쪽 3 + 계단 쪽 1
  [-4, 7.5, -6, 0.5, 22],
  [-4, 7.5, 6, 0.5, 22],
  [5.5, 4.1, -8, 0.45, 13],
  [5.5, 4.1, 0, 0.5, 13],
  [5.5, 4.1, 8, 0.45, 13],
  [-3, 7, 0, 0.3, 26],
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
    </group>
  )
}
