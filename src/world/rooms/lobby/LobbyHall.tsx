/**
 * 1층 로비 — 교회 약도 1층 사랑홀 로비 (광장 쪽 청동틀 유리문 ↔ 사랑홀 입구 6).
 * 건축은 build.ts, 좌표는 layout.ts. 여기서는 조명과 정리만 (점광원 6개).
 */
import { useEffect, useMemo } from 'react'
import { PALETTE, hex } from '../../palette'
import { buildLobby } from './build'
import ChristmasTree from './ChristmasTree'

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
      <ChristmasTree />
    </group>
  )
}
