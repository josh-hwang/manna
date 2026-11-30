/** B2 비전홀B 건축 + 컴포넌트 */
import * as THREE from 'three'
import { useEffect, useMemo } from 'react'
import { PALETTE as P, hex } from '../../palette'
import { createRoomKit, type Item } from '../b2/roomKit'
import { makeB2Textures } from '../b2/textures'
import { CABINETS, CEIL, CHAIR_ROWS_Z, DOOR, HALF_D, HALF_W, LIGHTS } from './layout'

export function buildVisionB() {
  const k = createRoomKit('visionB')
  const t2 = makeB2Textures()
  const floorTex = t2.woodCorrFloor.clone()
  floorTex.needsUpdate = true
  floorTex.repeat.set(HALF_W / 2.2, HALF_D / 2.2)
  const wallTex = t2.beigeWall.clone()
  wallTex.needsUpdate = true
  wallTex.repeat.set(3, 1)
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.48 })
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.88 })
  const steel = k.M(P.steel, { metalness: 0.7, roughness: 0.3 })

  k.shell(HALF_W, HALF_D, CEIL, floorMat, wallMat)
  // 앞벽(북): 원목 테 + 파란 예배 배너 + 스크린
  k.box(HALF_W * 2, CEIL, 0.12, k.M(P.wood, { roughness: 0.55 }), 0, CEIL / 2, -HALF_D + 0.06)
  k.plane(9.0, 2.6, new THREE.MeshBasicMaterial({ map: k.signTex('예수님을 따라가요 · 비전홀B', P.visionBannerBlue, P.tvText, 1024, 320) }), 0, 2.2, -HALF_D + 0.14)
  // 서쪽 수납장 줄
  k.box(CABINETS.x1 - CABINETS.x0, 1.9, CABINETS.z1 - CABINETS.z0, k.M(P.woodLight, { roughness: 0.6 }), (CABINETS.x0 + CABINETS.x1) / 2, 0.95, 0)
  // 출입문 (동쪽 벽 → b2) + 신발 매트
  k.door(2.1, 2.45, HALF_W - 0.01, DOOR.at[1], -Math.PI / 2, 'door-visionB')
  k.plane(0.9, 0.28, new THREE.MeshBasicMaterial({ map: k.signTex('비전홀B → 복도') }), HALF_W - 0.05, 2.72, DOOR.at[1], -Math.PI / 2)

  // 접이식 의자 줄
  const { seat, legs } = k.foldingChairGeos()
  const chairs: Item[] = []
  for (const z of CHAIR_ROWS_Z) {
    for (const x of [-4.6, -3.6, -2.6, -1.6, 1.6, 2.6, 3.6, 4.6]) chairs.push({ p: [x, 0, z], ry: Math.PI })
  }
  k.instanced(seat, k.M(P.swivelGrey, { roughness: 0.65 }), chairs)
  k.instanced(legs, steel, chairs)

  // 비전홀 B 3명 (의자 착석 2 · 앞쪽 통로 1)
  k.people([
    { x: -2.6, z: -5.0, ry: Math.PI, sit: true, long: true, top: P.wearOat },
    { x: 2.6, z: -3.4, ry: Math.PI, sit: true, long: false, top: P.wearDenim, bottom: P.wearCharcoal },
    { x: -0.2, z: -6.8, ry: 0.25, sit: false, long: true, top: P.wearWine },
  ])

  const dl = new THREE.CircleGeometry(0.11, 12).rotateX(Math.PI / 2)
  const dlItems: Item[] = []
  for (let x = -5; x <= 5; x += 3.3) for (let z = -7; z <= 7; z += 3.5) dlItems.push({ p: [x, CEIL - 0.01, z] })
  k.instanced(dl, new THREE.MeshBasicMaterial({ color: hex(P.glowSoft) }), dlItems)

  return { root: k.S, dispose: () => { floorTex.dispose(); wallTex.dispose(); t2.dispose(); k.dispose() } }
}

export default function VisionBHall() {
  const scene = useMemo(buildVisionB, [])
  useEffect(() => () => scene.dispose(), [scene])
  const lamp = hex(P.lamp)
  return (
    <group>
      <hemisphereLight args={[hex(P.hemiSky), hex(P.ground), 0.34]} />
      <ambientLight args={[hex(P.ambient), 0.07]} />
      {LIGHTS.map(([x, y, z, i, d]) => <pointLight key={`${x},${z}`} args={[lamp, i, d, 1.4]} position={[x, y, z]} />)}
      <primitive object={scene.root} />
    </group>
  )
}
