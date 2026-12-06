/** 화평홀 옆 계단실 (B1 화평홀·기쁨홀 로비 ↔ 1F 사랑홀 로비) — 영상 '화평홀에서 사랑홀 가는길'. 건축은 build.ts, 좌표는 layout.ts */
import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { usePlayer } from '../../../../../state/player'
import { PALETTE, hex } from '../../../../palette'
import { buildHpStair } from './build'
import { HP_LIGHTS, hpFloorY } from './layout'
import { kidsDoorwayCheck } from './spots'

export default function HpStair() {
  const scene = useMemo(buildHpStair, [])
  useEffect(() => () => scene.dispose(), [scene])
  // 들어갈 수 없는 유치부 교실 문간에 다가가면 '준비 중' (사용자 요청)
  useFrame(() => {
    const [x, z] = usePlayer.getState().pos
    kidsDoorwayCheck(x, z, hpFloorY(x, z))
  })
  const lamp = hex(PALETTE.lamp)
  return (
    <group>
      <hemisphereLight args={[hex(PALETTE.hemiSky), hex(PALETTE.ground), 0.65]} />
      <ambientLight args={[hex(PALETTE.ambient), 0.3]} />
      {HP_LIGHTS.map(([x, y, z, i, d]) => (
        <pointLight key={`${x},${y},${z}`} args={[lamp, i, d, 1.4]} position={[x, y, z]} />
      ))}
      <primitive object={scene.root} />
    </group>
  )
}
