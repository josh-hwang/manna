/** B2 샤론홀 건축 + 컴포넌트 */
import * as THREE from 'three'
import { useEffect, useMemo } from 'react'
import { PALETTE as P, hex } from '../../palette'
import { createRoomKit, type Item } from '../b2/roomKit'
import { CEIL, DOOR, HALF_D, HALF_W, LIGHTS, PODIUM, TABLES } from './layout'

export function buildSharon() {
  const k = createRoomKit('sharon')
  const floorMat = k.M(P.sharonFloor, { roughness: 0.35 })
  const wallMat = k.M(P.cream, { roughness: 0.85, emissive: hex(P.woodLight), emissiveIntensity: 0.14 })
  const steel = k.M(P.steel, { metalness: 0.7, roughness: 0.3 })

  k.shell(HALF_W, HALF_D, CEIL, floorMat, wallMat)
  // 앞벽(북): 원목 판넬 + TV + 화이트보드 + 강대상 (지하2층 샤론홀 실내.mp4)
  k.box(HALF_W * 2, CEIL, 0.1, k.M(P.woodLight, { roughness: 0.55 }), 0, CEIL / 2, -HALF_D + 0.05)
  k.box(2.2, 1.3, 0.08, k.M(P.tvBezel, { roughness: 0.4 }), 0.2, 2.0, -HALF_D + 0.12)
  k.plane(2.0, 1.2, k.M(P.white, { roughness: 0.4 }), -2.3, 2.0, -HALF_D + 0.12)
  k.box(0.55, 1.0, 0.42, k.M(P.wood, { roughness: 0.5 }), PODIUM.x, 0.5, PODIUM.z)
  // 천장 조명판
  k.plane(4.5, 6.5, new THREE.MeshBasicMaterial({ color: hex(P.glowSoft), toneMapped: false }), 0, CEIL - 0.02, 0).rotation.x = Math.PI / 2
  // 출입문 (서쪽 벽 → b2)
  k.door(1.6, 2.4, -HALF_W + 0.01, DOOR.at[1], Math.PI / 2, 'door-sharon')
  k.plane(0.85, 0.26, new THREE.MeshBasicMaterial({ map: k.signTex('샤론홀 → 복도') }), -HALF_W + 0.05, 2.68, DOOR.at[1], Math.PI / 2)

  // 회의 테이블 4개 + 회색 회전 의자
  k.instanced(new THREE.BoxGeometry(1.8, 0.04, 0.75), k.M(P.woodLight, { roughness: 0.4 }), TABLES.map(([x, z]) => ({ p: [x, 0.74, z] })))
  const { seat, legs } = k.foldingChairGeos()
  const chairs: Item[] = TABLES.flatMap(([x, z]) => [
    { p: [x - 0.45, 0, z + 0.68], ry: Math.PI },
    { p: [x + 0.45, 0, z + 0.68], ry: Math.PI },
  ])
  k.instanced(seat, k.M(P.swivelGrey, { roughness: 0.65 }), chairs)
  k.instanced(legs, steel, chairs)

  // 샤론홀 1명 (회의 테이블 착석)
  k.people([
    { x: 2.25, z: -1.52, ry: Math.PI, sit: true, long: true, top: P.wearBeige },
  ])

  return { root: k.S, dispose: k.dispose }
}

export default function SharonHall() {
  const scene = useMemo(buildSharon, [])
  useEffect(() => () => scene.dispose(), [scene])
  const lamp = hex(P.lamp)
  return (
    <group>
      <hemisphereLight args={[hex(P.hemiSky), hex(P.ground), 0.65]} />
      <ambientLight args={[hex(P.ambient), 0.22]} />
      {LIGHTS.map(([x, y, z, i, d]) => <pointLight key={`${x},${z}`} args={[lamp, i, d, 1.4]} position={[x, y, z]} />)}
      <primitive object={scene.root} />
    </group>
  )
}
