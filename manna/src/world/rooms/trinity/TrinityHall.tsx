/** B2 트리니티 학생식당 건축 + 컴포넌트 (원형카페...mp4 00:44~ 재현) */
import * as THREE from 'three'
import { useEffect, useMemo } from 'react'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { PALETTE as P, hex } from '../../palette'
import { createRoomKit, type Item } from '../b2/roomKit'
import { makeB2Textures } from '../b2/textures'
import {
  CEIL, DOOR, FLOOR_AC, HALF_D, HALF_W, LIGHTS, MICROWAVE_TABLE, PARTITION_STACK, PARTITION_X,
  TABLE_SIZE, TRINITY_TABLES, WATER_DISPENSER,
} from './layout'

export function buildTrinity() {
  const k = createRoomKit('trinity')
  const t2 = makeB2Textures()
  const floorTex = t2.cafeFloor.clone()
  floorTex.needsUpdate = true
  floorTex.repeat.set(HALF_W / 1.4, HALF_D / 1.4)
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.56, metalness: 0.04 })
  const wallMat = new THREE.MeshStandardMaterial({ map: t2.beigeWall, roughness: 0.88 })
  const wood = k.M(P.wood, { roughness: 0.52 })
  const woodLight = k.M(P.woodLight, { roughness: 0.48 })
  const steel = k.M(P.steel, { metalness: 0.7, roughness: 0.3 })
  const glassPartMat = new THREE.MeshBasicMaterial({ map: t2.glassPartition, transparent: true, side: THREE.DoubleSide, depthWrite: false })

  k.shell(HALF_W, HALF_D, CEIL, floorMat, wallMat)

  // 서쪽 입구 벽: 트리니티 학생식당 오렌지 상단 사인 + 가로 불투명 띠 유리 칸막이 + 오크 문 + 나가기 명패
  k.plane(2.0, 2.45, new THREE.MeshBasicMaterial({ map: t2.woodDoor }), -HALF_W + 0.05, 1.22, DOOR.at[1], Math.PI / 2).name = 'door-b2-trinity'
  k.plane(1.3, 2.55, glassPartMat, -HALF_W + 0.06, 1.275, -1.75, Math.PI / 2)
  k.plane(1.3, 2.55, glassPartMat, -HALF_W + 0.06, 1.275, 1.75, Math.PI / 2)
  k.plane(4.6, 0.95, new THREE.MeshBasicMaterial({ map: t2.trinitySign }), -HALF_W + 0.07, 3.08, 0, Math.PI / 2)
  k.plane(0.95, 0.26, new THREE.MeshBasicMaterial({ map: k.signTex('← B2 식당 복도') }), -HALF_W + 0.08, 2.52, -1.75, Math.PI / 2)

  // 천장 긴 연속 라인 조명 + 매입등 (원형카페...mp4 00:44~)
  const stripMat = new THREE.MeshBasicMaterial({ color: hex(P.glowSoft) })
  for (const sz of [-4.2, 4.2]) {
    k.plane(HALF_W * 1.78, 0.28, stripMat, 0, CEIL - 0.02, sz).rotation.x = Math.PI / 2
  }
  const downlightGeo = new THREE.CircleGeometry(0.1, 12).rotateX(Math.PI / 2)
  const downlights: Item[] = []
  for (let x = -8.5; x <= 9.5; x += 3.6) {
    for (const z of [-7.5, -1.2, 1.2, 7.5]) downlights.push({ p: [x, CEIL - 0.015, z] })
  }
  k.instanced(downlightGeo, stripMat, downlights)

  // 중앙 원목 천장 보 + 접이식 아코디언 칸막이 수납 (t_05, t_06)
  k.box(0.42, 0.85, HALF_D * 2, wood, PARTITION_X, CEIL - 0.425, 0)
  for (let z = PARTITION_STACK.z0 + 0.2; z <= PARTITION_STACK.z1 - 0.1; z += 0.26) {
    k.box(0.46, CEIL - 0.85, 0.08, woodLight, PARTITION_X, (CEIL - 0.85) / 2, z)
  }

  // 벽 블라인드 창 5곳 (남벽 2, 북벽 2, 동벽 1 — t_04, t_06)
  const drawBlindWindow = (x: number, z: number, ry: number, w = 3.2) => {
    k.box(w + 0.14, 1.74, 0.08, k.M(P.woodDeep, { roughness: 0.6 }), x, 2.1, z, ry)
    k.plane(w, 1.6, k.M(P.carpetGrey, { roughness: 0.8 }), x + Math.sin(ry) * 0.05, 2.1, z + Math.cos(ry) * 0.05, ry)
  }
  drawBlindWindow(-4.5, HALF_D - 0.04, Math.PI)
  drawBlindWindow(5.0, HALF_D - 0.04, Math.PI)
  drawBlindWindow(-4.5, -HALF_D + 0.04, 0)
  drawBlindWindow(6.0, -HALF_D + 0.04, 0)
  drawBlindWindow(HALF_W - 0.04, 4.6, -Math.PI / 2)

  // 동쪽 뒷벽: '일대일 상담센터' 배너(t_05) + 흰 스탠드 에어컨(t_06)
  k.plane(
    2.4,
    1.5,
    new THREE.MeshBasicMaterial({ map: k.signTex('일대일 상담센터', P.white, P.screen, 512, 320) }),
    HALF_W - 0.06,
    2.05,
    -4.6,
    -Math.PI / 2,
  )
  k.box(0.48, 1.85, 0.56, k.M(P.white, { roughness: 0.4 }), FLOOR_AC[0], 0.925, FLOOR_AC[1])
  k.box(0.04, 0.55, 0.44, k.M(P.tvBezel, { roughness: 0.4 }), FLOOR_AC[0] - 0.24, 1.48, FLOOR_AC[1])

  // 남쪽 벽 정수기 + 전자레인지 2대 테이블 (t_04)
  k.box(0.45, 1.28, 0.45, k.M(P.white, { roughness: 0.4 }), WATER_DISPENSER[0], 0.64, WATER_DISPENSER[1])
  k.box(0.46, 0.22, 0.46, k.M(P.visionBannerBlue, { roughness: 0.4 }), WATER_DISPENSER[0], 1.18, WATER_DISPENSER[1])
  const mt = MICROWAVE_TABLE
  k.box(mt.w, 0.04, mt.d, k.M(P.cream, { roughness: 0.45 }), mt.x, mt.h, mt.z)
  for (const lx of [mt.x - mt.w / 2 + 0.1, mt.x + mt.w / 2 - 0.1]) {
    for (const lz of [mt.z - mt.d / 2 + 0.08, mt.z + mt.d / 2 - 0.08]) {
      k.mesh(new THREE.CylinderGeometry(0.022, 0.022, mt.h, 8), steel, lx, mt.h / 2, lz)
    }
  }
  for (const mx of [mt.x - 0.48, mt.x + 0.48]) {
    k.box(0.54, 0.32, 0.4, k.M(P.white, { roughness: 0.35 }), mx, mt.h + 0.18, mt.z)
    k.plane(0.32, 0.22, k.M(P.tvBezel, { roughness: 0.2 }), mx - 0.06, mt.h + 0.18, mt.z - 0.21, Math.PI)
  }

  // 크림 상판 사각 식탁 10개 + 카멜/탄 천 크롬 의자 40석 (t_04, t_05, t_06)
  const { w, d, h } = TABLE_SIZE
  k.instanced(new THREE.BoxGeometry(w, 0.04, d), k.M(P.cream, { roughness: 0.42 }), TRINITY_TABLES.map((t) => ({ p: [t.x, h, t.z] }))).name = 'trinity-tables'
  const legGeo = mergeGeometries([
    [-w / 2 + 0.12, -d / 2 + 0.1],
    [w / 2 - 0.12, -d / 2 + 0.1],
    [-w / 2 + 0.12, d / 2 - 0.1],
    [w / 2 - 0.12, d / 2 - 0.1],
  ].map(([lx, lz]) => new THREE.CylinderGeometry(0.024, 0.024, h, 8).translate(lx, h / 2, lz)))!
  k.instanced(legGeo, steel, TRINITY_TABLES.map((t) => ({ p: [t.x, 0, t.z] })))

  const { seat, legs } = k.foldingChairGeos()
  const chairs: Item[] = TRINITY_TABLES.flatMap((t) =>
    t.seats.map(([cx, cz]): Item => ({ p: [cx, 0, cz], ry: cz < t.z ? 0 : Math.PI })),
  )
  k.instanced(seat, k.M(P.wood, { roughness: 0.58 }), chairs).name = 'trinity-chairs'
  k.instanced(legs, steel, chairs)

  // 학생식당 4명 (앉아서 식사 3 · 정수기 앞 서있는 사람 1)
  k.people([
    { x: -4.85, z: -1.76, ry: Math.PI, sit: true, long: true, top: P.wearIvory },
    { x: -3.55, z: -3.44, ry: 0, sit: true, long: false, top: P.wearNavy, bottom: P.wearCharcoal },
    { x: 3.55, z: 1.76, ry: 0, sit: true, long: true, top: P.wearCamel },
    { x: -1.6, z: 7.5, ry: 0.25, sit: false, long: false, top: P.wearSage },
  ])

  return { root: k.S, dispose: () => { floorTex.dispose(); t2.dispose(); k.dispose() } }
}

export default function TrinityHall() {
  const scene = useMemo(buildTrinity, [])
  useEffect(() => () => scene.dispose(), [scene])
  const lamp = hex(P.lamp)
  return (
    <group>
      <hemisphereLight args={[hex(P.hemiSky), hex(P.ground), 0.36]} />
      <ambientLight args={[hex(P.ambient), 0.08]} />
      {LIGHTS.map(([x, y, z, i, d]) => <pointLight key={`${x},${z}`} args={[lamp, i, d, 1.4]} position={[x, y, z]} />)}
      <primitive object={scene.root} />
    </group>
  )
}
