/** B2 비전홀B 건축 + 컴포넌트 */
import * as THREE from 'three'
import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { PALETTE as P, hex } from '../../palette'
import { createRoomKit, type Item } from '../b2/roomKit'
import { makeB2Textures } from '../b2/textures'
import { SANS } from '../sarang/textures'
import { canvasTex } from '../tex'
import { CABINETS, CEIL, CHAIR_ROWS_Z, DOOR, HALF_D, HALF_W, LIGHTS } from './layout'

export function buildVisionB() {
  const k = createRoomKit('visionB')
  const t2 = makeB2Textures()
  const wallTex = t2.beigeWall.clone()
  wallTex.needsUpdate = true
  wallTex.repeat.set(3, 1)
  const floorMat = k.M(P.white, { roughness: 0.45 })
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.88 })
  const steel = k.M(P.steel, { metalness: 0.7, roughness: 0.3 })

  k.shell(HALF_W, HALF_D, CEIL, floorMat, wallMat)
  // 앞벽(북): 원목 테 + 파란 예배 배너 ('예수사랑부 환영해요')
  k.box(HALF_W * 2, CEIL, 0.12, k.M(P.wood, { roughness: 0.55 }), 0, CEIL / 2, -HALF_D + 0.06)
  const bannerTex = canvasTex(1024, 320, (g, W, H) => {
    g.fillStyle = P.visionBannerBlue
    g.fillRect(0, 0, W, H)
    g.fillStyle = P.tvText
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = `800 72px ${SANS}`
    g.fillText('예수사랑부 환영해요', W / 2, H * 0.38)
    g.font = `600 38px ${SANS}`
    g.fillText('예수님을 따라가요 · 비전홀B', W / 2, H * 0.74)
  })
  k.plane(9.0, 2.6, new THREE.MeshBasicMaterial({ map: bannerTex }), 0, 2.2, -HALF_D + 0.14).name = 'visionB-banner'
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

  // 비전홀 B 8명 (의자 착석 4 · 앞쪽·뒤쪽 여유 공간에서 자유롭게 서서 대화하는 4)
  const face = (ax: number, az: number, bx: number, bz: number) => Math.atan2(bx - ax, bz - az)
  const updatePeople = k.animatedPeople([
    { x: -2.6, z: -5.0, ry: Math.PI, sit: true, role: 'listen', long: true, top: P.wearOat },
    { x: 2.6, z: -3.4, ry: Math.PI, sit: true, role: 'listen', long: false, top: P.wearDenim, bottom: P.wearCharcoal },
    { x: -3.6, z: -1.8, ry: Math.PI, sit: true, role: 'listen', long: false, top: P.wearNavy, bottom: P.wearCharcoal },
    { x: 1.6, z: -0.2, ry: Math.PI, sit: true, role: 'listen', long: true, top: P.wearSage },
    // 앞쪽 무대 아래에서 반갑게 이야기하는 두 사람
    { x: -0.8, z: -6.9, ry: face(-0.8, -6.9, 0.4, -6.5), sit: false, role: 'chat', long: true, top: P.wearWine },
    { x: 0.4, z: -6.5, ry: face(0.4, -6.5, -0.8, -6.9), sit: false, role: 'chat', long: false, top: P.wearCamel, bottom: P.wearCharcoal },
    // 의자 뒤쪽 열린 공간에서 담소를 나누는 두 사람
    { x: -3.4, z: 4.3, ry: face(-3.4, 4.3, -2.2, 4.9), sit: false, role: 'chat', long: true, top: P.wearBeige },
    { x: -2.2, z: 4.9, ry: face(-2.2, 4.9, -3.4, 4.3), sit: false, role: 'chat', long: false, top: P.wearMocha, bottom: P.wearCharcoal },
  ])

  const dl = new THREE.CircleGeometry(0.11, 12).rotateX(Math.PI / 2)
  const dlItems: Item[] = []
  for (let x = -5; x <= 5; x += 3.3) for (let z = -7; z <= 7; z += 3.5) dlItems.push({ p: [x, CEIL - 0.01, z] })
  k.instanced(dl, new THREE.MeshBasicMaterial({ color: hex(P.glowSoft) }), dlItems)

  return {
    root: k.S,
    update: updatePeople,
    dispose: () => { bannerTex.dispose(); wallTex.dispose(); t2.dispose(); k.dispose() },
  }
}

export default function VisionBHall() {
  const scene = useMemo(buildVisionB, [])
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
