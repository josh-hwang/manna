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
      {/* 땅 반사는 따뜻한 돌빛(풀빛이면 그늘 벽이 올리브색이 된다) */}
      <hemisphereLight args={[hex(PALETTE.skyZenith), hex(PALETTE.facadeStone), 0.6]} />
      <ambientLight args={[hex(PALETTE.ambient), 0.12]} />
      <directionalLight args={[hex(PALETTE.sun), 0.9]} position={[-120, 90, 60]} />
      {/* 반대쪽 보조 햇빛: 그늘 진 벽도 햇빛 받는 벽과 같은 베이지로 */}
      <directionalLight args={[hex(PALETTE.sun), 0.6]} position={[120, 70, -60]} />
      <primitive object={scene.root} />
    </group>
  )
}
