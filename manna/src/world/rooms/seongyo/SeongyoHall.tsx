/**
 * 1F 선교동 · 두란노홀 — 사용자가 보낸 영상 재현. 건축은 build.ts, 좌표는 layout.ts. 여기서는 조명과 정리만 (점광원 6).
 */
import { useEffect, useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { PALETTE, hex } from '../../palette'
import { buildSeongyo } from './build'
import { LIGHTS } from './layout'

export default function SeongyoHall() {
  const hall = useMemo(buildSeongyo, [])
  useEffect(() => () => hall.dispose(), [hall])
  const three = useThree((q) => q.scene)
  // 안뜰 위 하늘
  useEffect(() => {
    const bg = three.background
    three.background = new THREE.Color(hex(PALETTE.passSky))
    return () => { three.background = bg }
  }, [three])
  const lamp = hex(PALETTE.lamp)
  return (
    <group>
      <hemisphereLight args={[hex(PALETTE.hemiSky), hex(PALETTE.ground), 0.8]} />
      <ambientLight args={[hex(PALETTE.ambient), 0.22]} />
      <directionalLight args={[hex(PALETTE.sun), 0.6]} position={[10, 30, 20]} />
      {LIGHTS.map(([x, y, z, i, d]) => (
        <pointLight key={`${x},${z}`} args={[lamp, i, d, 1.4]} position={[x, y, z]} />
      ))}
      <primitive object={hall.root} />
    </group>
  )
}
