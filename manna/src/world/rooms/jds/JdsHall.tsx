/** B2 JDS홀 건축 + 컴포넌트 (교회 동선.mp4 04:20~04:50 재현) */
import * as THREE from 'three'
import { useEffect, useMemo } from 'react'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { PALETTE as P, hex } from '../../palette'
import { freeSeatFor } from '../../../cafe/spots'
import { usePeers } from '../../../net/presence'
import { usePlayer } from '../../../state/player'
import type { ActionSpot } from '../../Controls'
import { createRoomKit, type Item } from '../b2/roomKit'
import { makeB2Textures } from '../b2/textures'
import { CEIL, DOORS, HALF_D, HALF_W, JDS_TABLES, LIGHTS, PILLARS, PODIUM, TABLE_SIZE } from './layout'

export const JDS_SPOTS: ActionSpot[] = JDS_TABLES.map((t): ActionSpot => ({
  x: t.x,
  z: t.z,
  radius: 2.0,
  label: '자리에 앉기',
  run() {
    const occupied = Object.values(usePeers.getState().peers)
      .filter((p) => p.pose === 'sit')
      .map((p): [number, number] => [p.pos[0], p.pos[1]])
    const seat = freeSeatFor(t.seats, occupied, usePlayer.getState().pos)
    usePlayer.setState({ pos: seat, facing: seat[1] < t.z ? 0 : Math.PI })
    usePlayer.getState().sit()
  },
}))

export function buildJds() {
  const k = createRoomKit('jds')
  const t2 = makeB2Textures()
  const floorTex = t2.cafeFloor.clone()
  floorTex.needsUpdate = true
  floorTex.repeat.set(HALF_W / 1.4, HALF_D / 1.4)
  const wallTex = t2.beigeWall.clone()
  wallTex.needsUpdate = true
  wallTex.repeat.set(4, 1)
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.58 })
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.88 })
  const wood = k.M(P.wood, { roughness: 0.5 })
  const woodDeep = k.M(P.woodDeep, { roughness: 0.55 })
  const steel = k.M(P.steel, { metalness: 0.7, roughness: 0.3 })

  k.shell(HALF_W, HALF_D, CEIL, floorMat, wallMat)

  // 앞벽(북): 짙은 원목 판넬 벽 + 낮은 강단 + 스크린 + 강대상 + 스피커 2
  k.box(HALF_W * 2, CEIL, 0.12, wood, 0, CEIL / 2, -HALF_D + 0.06)
  k.box(8.0, 0.24, 1.8, woodDeep, 0, 0.12, -HALF_D + 0.9)
  k.box(5.0, 2.75, 0.08, k.M(P.tvBezel, { roughness: 0.4 }), 0, 2.45, -HALF_D + 0.12)
  k.plane(4.7, 2.5, k.M(P.screenWhite, { roughness: 0.55 }), 0, 2.45, -HALF_D + 0.17)
  k.box(0.65, 1.0, 0.45, k.M(P.woodLight, { roughness: 0.5 }), PODIUM.x, 0.74, PODIUM.z)
  for (const sx of [-4.2, 4.2]) k.box(0.45, 0.65, 0.35, k.M(P.tvBezel, { roughness: 0.4 }), sx, 2.6, -HALF_D + 0.28)

  // 좌우 흡음 판넬 벽면
  for (const side of [-1, 1]) {
    for (let z = -6; z <= 6; z += 4) {
      k.box(0.08, 2.2, 3.4, k.M(P.stone, { roughness: 0.7 }), side * (HALF_W - 0.05), 1.8, z)
    }
  }

  // 하단 짙은 원목 마감 사각 기둥 2개 (교회 동선.mp4 04:45)
  const darkWainscot = k.M(P.columnBrown, { roughness: 0.55 })
  for (const [px, pz] of PILLARS) {
    k.box(0.9, CEIL, 0.9, k.M(P.white, { roughness: 0.6 }), px, CEIL / 2, pz)
    k.box(0.94, 1.1, 0.94, darkWainscot, px, 0.55, pz)
  }

  // 뒤쪽(남쪽 벽) 출입문 2개 + 사이 복도 유리창 (요청사항 6: 홀 기준 뒤쪽 출입문 2개)
  for (const d of DOORS) {
    k.door(2.0, 2.45, d.at[0], HALF_D - 0.01, Math.PI, `door-${d.pair}`)
    k.plane(0.9, 0.26, new THREE.MeshBasicMaterial({ map: k.signTex('JDS홀 → 복도') }), d.at[0], 2.72, HALF_D - 0.05, Math.PI)
  }
  const frostMat = new THREE.MeshBasicMaterial({ map: t2.frostedWindow, transparent: true, side: THREE.DoubleSide, depthWrite: false })
  k.plane(3.6, 1.5, frostMat, 0, 1.8, HALF_D - 0.04, Math.PI)

  // 사각 접이식 테이블 6개 + 회색 접이식 의자 24석
  const { w, d, h } = TABLE_SIZE
  k.instanced(new THREE.BoxGeometry(w, 0.04, d), k.M(P.white, { roughness: 0.4 }), JDS_TABLES.map((t) => ({ p: [t.x, h, t.z] }))).name = 'jds-tables'
  const legGeo = mergeGeometries([
    [-w / 2 + 0.12, -d / 2 + 0.1], [w / 2 - 0.12, -d / 2 + 0.1], [-w / 2 + 0.12, d / 2 - 0.1], [w / 2 - 0.12, d / 2 - 0.1],
  ].map(([lx, lz]) => new THREE.CylinderGeometry(0.02, 0.02, h, 8).translate(lx, h / 2, lz)))!
  k.instanced(legGeo, steel, JDS_TABLES.map((t) => ({ p: [t.x, 0, t.z] })))
  const { seat, legs } = k.foldingChairGeos()
  const chairs: Item[] = JDS_TABLES.flatMap((t) =>
    t.seats.map(([cx, cz]): Item => ({ p: [cx, 0, cz], ry: cz < t.z ? 0 : Math.PI })),
  )
  k.instanced(seat, k.M(P.swivelGrey, { roughness: 0.65 }), chairs).name = 'jds-chairs'
  k.instanced(legs, steel, chairs)

  // 천장 조명 띠
  const stripMat = new THREE.MeshBasicMaterial({ color: hex(P.glowSoft) })
  for (const lz of [-5.5, 0, 5.0]) {
    for (const lx of [-5.5, 0, 5.5]) {
      k.plane(2.0, 0.28, stripMat, lx, CEIL - 0.02, lz).rotation.x = Math.PI / 2
    }
  }

  // JDS홀 소그룹 모임 사람 7명 (테이블 착석 6 · 앞쪽 서있는 1)
  k.people([
    { x: 1.5, z: -6.2, ry: -0.25, sit: false, long: false, top: P.wearNavy, bottom: P.wearCharcoal },
    { x: JDS_TABLES[0].seats[0][0], z: JDS_TABLES[0].seats[0][1], ry: 0, sit: true, long: true, top: P.wearOat },
    { x: JDS_TABLES[0].seats[3][0], z: JDS_TABLES[0].seats[3][1], ry: Math.PI, sit: true, long: false, top: P.wearDenim },
    { x: JDS_TABLES[1].seats[1][0], z: JDS_TABLES[1].seats[1][1], ry: 0, sit: true, long: true, top: P.wearWine },
    { x: JDS_TABLES[3].seats[0][0], z: JDS_TABLES[3].seats[0][1], ry: 0, sit: true, long: true, top: P.wearBeige },
    { x: JDS_TABLES[4].seats[2][0], z: JDS_TABLES[4].seats[2][1], ry: Math.PI, sit: true, long: false, top: P.wearSage },
    { x: JDS_TABLES[5].seats[1][0], z: JDS_TABLES[5].seats[1][1], ry: 0, sit: true, long: true, top: P.wearMocha },
  ])

  return { root: k.S, dispose: () => { floorTex.dispose(); wallTex.dispose(); t2.dispose(); k.dispose() } }
}

export default function JdsHall() {
  const scene = useMemo(buildJds, [])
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
