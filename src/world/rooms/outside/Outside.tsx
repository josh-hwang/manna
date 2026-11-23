/**
 * 교회 바깥 (지상주차장 · 계단 · 광장) — 사용자가 보낸 영상 재현. 건축은 build.ts, 좌표는 layout.ts.
 * 낮빛: 반구광 + 해 (점광원 없음).
 */
import { useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { PALETTE, hex } from '../../palette'
import { buildOutside } from './build'

export default function Outside() {
  const scene = useMemo(buildOutside, [])
  useEffect(() => () => scene.dispose(), [scene])
  // 바깥에 있는 동안만: 하늘빛 배경 + 먼 곳이 하늘로 스미는 옅은 안개 (나가면 원래대로)
  const three = useThree((s) => s.scene)
  useEffect(() => {
    const bg = three.background, fog = three.fog
    three.background = new THREE.Color(hex(PALETTE.skyHorizon))
    three.fog = new THREE.Fog(hex(PALETTE.skyHorizon), 110, 150)
    return () => {
      three.background = bg
      three.fog = fog
    }
  }, [three])
  return (
    <group>
      <hemisphereLight args={[hex(PALETTE.skyZenith), hex(PALETTE.hillMid), 0.55]} />
      <ambientLight args={[hex(PALETTE.ambient), 0.06]} />
      <directionalLight args={[hex(PALETTE.sun), 0.9]} position={[-120, 90, 60]} />
      <primitive object={scene.root} />
    </group>
  )
}
