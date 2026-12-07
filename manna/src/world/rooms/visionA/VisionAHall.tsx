/** B2 비전홀A 건축 + 컴포넌트 */
import * as THREE from 'three'
import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { PALETTE as P, hex } from '../../palette'
import { createRoomKit, type Item } from '../b2/roomKit'
import { makeB2Textures } from '../b2/textures'
import { CEIL, DOOR, HALF_D, HALF_W, LIGHTS, PIANO, PILLAR, PODIUM, TABLES } from './layout'

export function buildVisionA() {
  const k = createRoomKit('visionA')
  const t2 = makeB2Textures()
  const wallTex = t2.beigeWall.clone()
  wallTex.needsUpdate = true
  wallTex.repeat.set(3, 1)
  const floorMat = k.M(P.white, { roughness: 0.45 })
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.88 })
  const wood = k.M(P.wood, { roughness: 0.55 })
  const steel = k.M(P.steel, { metalness: 0.7, roughness: 0.3 })

  k.shell(HALF_W, HALF_D, CEIL, floorMat, wallMat)
  // 앞벽(북): 나무 몰딩 + 흰색 보드 + 강대상 + 업라이트 피아노
  k.box(HALF_W * 2, CEIL, 0.12, wood, 0, CEIL / 2, -HALF_D + 0.06)
  k.plane(4.6, 2.5, k.M(P.screenWhite, { roughness: 0.55 }), 0, 2.35, -HALF_D + 0.14).name = 'visionA-board'
  k.box(0.65, 1.05, 0.45, k.M(P.woodLight, { roughness: 0.5 }), PODIUM.x, 0.525, PODIUM.z)
  k.box(1.5, 1.15, 0.65, k.M(P.woodDeep, { roughness: 0.4 }), PIANO.x, 0.575, PIANO.z)
  // 서쪽 대형 거울 (지하2층 비전홀A.mp4)
  k.plane(10.0, 2.2, k.M(P.glass, { metalness: 0.45, roughness: 0.15 }), -HALF_W + 0.04, 1.4, 1.0, Math.PI / 2)
  // 사각 기둥
  k.box(PILLAR.w, CEIL, PILLAR.d, k.M(P.stone, { roughness: 0.65 }), PILLAR.x, CEIL / 2, PILLAR.z)
  // 출입문 (동쪽 벽 → b2)
  k.door(2.1, 2.45, HALF_W - 0.01, DOOR.at[1], -Math.PI / 2, 'door-visionA')
  k.plane(0.9, 0.28, new THREE.MeshBasicMaterial({ map: k.signTex('비전홀A → 복도') }), HALF_W - 0.05, 2.72, DOOR.at[1], -Math.PI / 2)

  // 접이식 흰 테이블 (상판 + 4개 다리) + 회색 접이식 의자
  k.instanced(new THREE.BoxGeometry(2.0, 0.04, 0.7), k.M(P.stone, { roughness: 0.45 }), TABLES.map(([x, z]) => ({ p: [x, 0.74, z] })))
  const tableLegs: Item[] = TABLES.flatMap(([x, z]) =>
    [-0.9, 0.9].flatMap((dx) => [-0.27, 0.27].map((dz) => ({ p: [x + dx, 0.36, z + dz] as [number, number, number] }))),
  )
  k.instanced(new THREE.CylinderGeometry(0.022, 0.022, 0.72, 8), steel, tableLegs).name = 'visionA-table-legs'
  const { seat, legs } = k.foldingChairGeos()
  const chairs: Item[] = TABLES.flatMap(([x, z]) => [
    { p: [x - 0.5, 0, z + 0.68], ry: Math.PI },
    { p: [x + 0.5, 0, z + 0.68], ry: Math.PI },
  ])
  k.instanced(seat, k.M(P.swivelGrey, { roughness: 0.65 }), chairs)
  k.instanced(legs, steel, chairs)

  // 비전홀 A 8명 (테이블 착석 4 · 강단 앞·통로에서 자유롭게 서서 대화하는 4)
  const face = (ax: number, az: number, bx: number, bz: number) => Math.atan2(bx - ax, bz - az)
  const updatePeople = k.animatedPeople([
    { x: -4.5, z: -0.92, ry: Math.PI, sit: true, role: 'listen', long: true, top: P.wearSage },
    { x: -3.5, z: -4.52, ry: Math.PI, sit: true, role: 'listen', long: false, top: P.wearBeige, bottom: P.wearCharcoal },
    { x: 3.1, z: -4.52, ry: Math.PI, sit: true, role: 'listen', long: true, top: P.wearOat },
    { x: 4.1, z: 2.68, ry: Math.PI, sit: true, role: 'listen', long: false, top: P.wearDenim, bottom: P.wearCharcoal },
    // 강단 앞 오른쪽에서 마주 보며 대화하는 두 사람
    { x: 0.8, z: -7.8, ry: face(0.8, -7.8, 2.0, -7.2), sit: false, role: 'chat', long: false, top: P.wearNavy, bottom: P.wearCharcoal },
    { x: 2.0, z: -7.2, ry: face(2.0, -7.2, 0.8, -7.8), sit: false, role: 'chat', long: true, top: P.wearWine },
    // 뒤쪽 통로에서 자유롭게 이야기 나누는 두 사람
    { x: -1.3, z: 4.6, ry: face(-1.3, 4.6, -0.2, 5.2), sit: false, role: 'chat', long: true, top: P.wearCamel },
    { x: -0.2, z: 5.2, ry: face(-0.2, 5.2, -1.3, 4.6), sit: false, role: 'chat', long: false, top: P.wearMocha, bottom: P.wearCharcoal },
  ])

  const dl = new THREE.CircleGeometry(0.11, 12).rotateX(Math.PI / 2)
  const dlItems: Item[] = []
  for (let x = -5; x <= 5; x += 3.3) for (let z = -8; z <= 8; z += 4) dlItems.push({ p: [x, CEIL - 0.01, z] })
  k.instanced(dl, new THREE.MeshBasicMaterial({ color: hex(P.glowSoft) }), dlItems)

  return {
    root: k.S,
    update: updatePeople,
    dispose: () => { wallTex.dispose(); t2.dispose(); k.dispose() },
  }
}

export default function VisionAHall() {
  const scene = useMemo(buildVisionA, [])
  useEffect(() => () => scene.dispose(), [scene])
  useFrame(({ clock }) => scene.update(clock.getElapsedTime()))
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
