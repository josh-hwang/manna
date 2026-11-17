/**
 * 1층 로비 — 실제 사랑홀 앞 로비 영상 + docs/reference/phase2/lobby-layout.html 재현.
 * 건축은 build.ts, 좌표는 layout.ts. 여기서는 조명과 정리만 (점광원 4개).
 */
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { PALETTE, hex } from '../../palette'
import { buildLobby } from './build'
import { HALF_D } from './layout'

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
  // 시작할 때처럼 카메라가 유리벽 너머(회전문 자리)에서 들여다보면 회전문이 시야를 가리지 않게 숨긴다
  useFrame(({ camera }) => {
    lobby.revolving.visible = camera.position.z < HALF_D - 0.05
  })
  const lamp = hex(PALETTE.lamp)
  return (
    <group>
      <hemisphereLight args={[0xfff1dc, hex(PALETTE.ground), 0.5]} />
      <ambientLight args={[0xffe9cf, 0.12]} />
      {/* 남쪽 유리벽에서 들어오는 낮빛 */}
      <directionalLight args={[0xfff4e2, 0.4]} position={[-6, 14, 22]} />
      {LIGHTS.map(([x, y, z, i, d]) => (
        <pointLight key={`${x},${z}`} args={[lamp, i, d, 1.6]} position={[x, y, z]} />
      ))}
      <primitive object={lobby.root} />
    </group>
  )
}
