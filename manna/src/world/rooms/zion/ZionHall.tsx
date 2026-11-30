/** B2 시온홀 건축 + 컴포넌트 (교회 동선.mp4 02:37~03:03 재현) */
import * as THREE from 'three'
import { useEffect, useMemo } from 'react'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { PALETTE as P, hex } from '../../palette'
import { freeSeatFor } from '../../../cafe/spots'
import { usePeers } from '../../../net/presence'
import { usePlayer } from '../../../state/player'
import type { ActionSpot } from '../../Controls'
import { createRoomKit, type Item } from '../b2/roomKit'
import { makeDreamTextures } from '../dream/textures'
import { canvasTex } from '../tex'
import { CEIL, DOOR, HALF_D, HALF_W, LIGHTS, SHOE_RACK, ZION_TABLE } from './layout'

export const ZION_SPOTS: ActionSpot[] = [
  {
    x: ZION_TABLE.x,
    z: ZION_TABLE.z,
    radius: 2.0,
    label: '자리에 앉기',
    run() {
      const occupied = Object.values(usePeers.getState().peers)
        .filter((p) => p.pose === 'sit')
        .map((p): [number, number] => [p.pos[0], p.pos[1]])
      const seat = freeSeatFor(ZION_TABLE.seats, occupied, usePlayer.getState().pos)
      usePlayer.setState({ pos: seat, facing: seat[1] < ZION_TABLE.z ? 0 : Math.PI })
      usePlayer.getState().sit()
    },
  },
]

export function buildZion() {
  const k = createRoomKit('zion')
  const dt = makeDreamTextures()
  const plank = dt.plank.clone()
  plank.needsUpdate = true
  plank.repeat.set(HALF_W / 2.2, HALF_D / 2.2)
  const floorMat = new THREE.MeshStandardMaterial({ map: plank, roughness: 0.35 })

  const acousticTex = canvasTex(256, 256, (g, W, H) => {
    g.fillStyle = P.stone
    g.fillRect(0, 0, W, H)
    g.fillStyle = P.cream
    g.fillRect(2, 2, W - 4, H / 4 - 4)
    g.fillRect(2, H / 4 + 2, W - 4, H / 4 - 4)
    g.fillRect(2, H / 2 + 2, W - 4, H / 4 - 4)
    g.fillRect(2, (H * 3) / 4 + 2, W - 4, H / 4 - 4)
    g.fillStyle = P.tvBezel
    g.fillRect(0, H - 10, W, 10)
  })
  const wallMat = new THREE.MeshStandardMaterial({ map: acousticTex, roughness: 0.85, emissive: hex(P.cream), emissiveIntensity: 0.14 })
  const steel = k.M(P.steel, { metalness: 0.7, roughness: 0.3 })

  k.shell(HALF_W, HALF_D, CEIL, floorMat, wallMat)
  k.plane(HALF_W * 1.4, HALF_D * 1.4, k.M(P.graniteLight, { roughness: 0.9 }), 0, 0.004, -0.4).rotation.x = -Math.PI / 2
  k.mesh(new THREE.PlaneGeometry(HALF_W * 1.36, HALF_D * 1.36).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: plank, roughness: 0.35 }), 0, 0.008, -0.4)

  // 앞벽(북): 대형 스크린 2개 + 하단 원목 수납장 + 스피커 2개
  for (const sx of [-3.9, 3.9]) {
    k.box(4.4, 2.45, 0.08, k.M(P.tvBezel, { roughness: 0.4 }), sx, 2.22, -HALF_D + 0.06)
    k.plane(4.1, 2.2, k.M(P.white, { roughness: 0.4, emissive: hex(P.cream), emissiveIntensity: 0.12 }), sx, 2.22, -HALF_D + 0.11)
  }
  k.box(13.6, 0.88, 0.6, k.M(P.woodLight, { roughness: 0.55 }), 0, 0.44, -HALF_D + 0.32)
  k.box(0.42, 0.55, 0.35, k.M(P.tvBezel, { roughness: 0.5 }), -6.8, 2.4, -HALF_D + 0.25)
  k.box(0.42, 0.55, 0.35, k.M(P.tvBezel, { roughness: 0.5 }), 6.8, 2.4, -HALF_D + 0.25)

  // 서쪽 수납장 줄 · 동쪽 무지개 줄무늬 블라인드 & 기둥
  k.box(0.65, 2.1, 5.8, k.M(P.stone, { roughness: 0.6 }), -HALF_W + 0.36, 1.05, -1.2)
  const blindTex = canvasTex(256, 256, (g, W, H) => {
    const cols = [P.flyerBlue, P.flyerYellow, P.flyerGreen, P.flyerPink, P.cream]
    for (let y = 0; y < H; y += 16) {
      g.fillStyle = cols[(y / 16) % cols.length]
      g.fillRect(0, y, W, 14)
    }
  })
  k.plane(2.4, 1.8, new THREE.MeshBasicMaterial({ map: blindTex }), HALF_W - 0.05, 1.9, -4.6, -Math.PI / 2)
  k.box(0.8, CEIL, 0.8, k.M(P.cream, { roughness: 0.7 }), HALF_W - 0.4, CEIL / 2, -2.5)

  // 입구 출입문(남쪽 → b2 전실) + 우측 칸막이 신발장(신발 벗고 입장) + 낮은 수납장
  k.door(2.0, 2.45, DOOR.at[0], HALF_D - 0.01, Math.PI, 'door-b2-zion')
  k.plane(0.95, 0.26, new THREE.MeshBasicMaterial({ map: k.signTex('시온홀 → 복도') }), DOOR.at[0], 2.72, HALF_D - 0.05, Math.PI)
  k.shoeRack(SHOE_RACK.w, SHOE_RACK.h, SHOE_RACK.d, SHOE_RACK.x, SHOE_RACK.z, 0, 5, 6, { text: '신발장 (실내화)', bg: P.white, fg: P.dark }).name = 'zion-shoe-rack'
  k.box(1.35, 0.95, 0.46, k.M(P.stone, { roughness: 0.6 }), 0.2, 0.475, 4.9)

  // 중앙 좌측 모임 테이블 + 의자 4
  const { w, d, h } = ZION_TABLE
  k.box(w, 0.04, d, k.M(P.white, { roughness: 0.4 }), ZION_TABLE.x, h, ZION_TABLE.z).name = 'zion-table'
  const legGeo = mergeGeometries([
    [-w / 2 + 0.12, -d / 2 + 0.1], [w / 2 - 0.12, -d / 2 + 0.1], [-w / 2 + 0.12, d / 2 - 0.1], [w / 2 - 0.12, d / 2 - 0.1],
  ].map(([lx, lz]) => new THREE.CylinderGeometry(0.02, 0.02, h, 8).translate(lx, h / 2, lz)))!
  k.mesh(legGeo, steel, ZION_TABLE.x, 0, ZION_TABLE.z)
  const { seat, legs } = k.foldingChairGeos()
  const chairs: Item[] = ZION_TABLE.seats.map(([cx, cz]) => ({ p: [cx, 0, cz], ry: cz < ZION_TABLE.z ? 0 : Math.PI }))
  k.instanced(seat, k.M(P.swivelGrey, { roughness: 0.65 }), chairs)
  k.instanced(legs, steel, chairs)

  // 천장 조명 띠
  for (const lz of [-3.8, 0.8, 4.4]) {
    for (const lx of [-4.0, 4.0]) {
      k.plane(2.4, 0.45, new THREE.MeshBasicMaterial({ color: hex(P.glowSoft), toneMapped: false }), lx, CEIL - 0.02, lz).rotation.x = Math.PI / 2
    }
  }

  // 시온홀 내 사람 4명 (모임 테이블 착석 3 · 동쪽 서있는 1)
  k.people([
    { x: ZION_TABLE.seats[0][0], z: ZION_TABLE.seats[0][1], ry: 0, sit: true, long: true, top: P.wearBeige },
    { x: ZION_TABLE.seats[1][0], z: ZION_TABLE.seats[1][1], ry: 0, sit: true, long: false, top: P.wearNavy, bottom: P.wearCharcoal },
    { x: ZION_TABLE.seats[2][0], z: ZION_TABLE.seats[2][1], ry: Math.PI, sit: true, long: true, top: P.wearOat },
    { x: 3.4, z: 2.0, ry: -0.4, sit: false, long: false, top: P.wearDenim },
  ])

  return {
    root: k.S,
    dispose: () => { plank.dispose(); acousticTex.dispose(); blindTex.dispose(); dt.dispose(); k.dispose() },
  }
}

export default function ZionHall() {
  const scene = useMemo(buildZion, [])
  useEffect(() => () => scene.dispose(), [scene])
  const lamp = hex(P.lamp)
  return (
    <group>
      <hemisphereLight args={[hex(P.hemiSky), hex(P.ground), 0.68]} />
      <ambientLight args={[hex(P.ambient), 0.25]} />
      {LIGHTS.map(([x, y, z, i, d]) => <pointLight key={`${x},${z}`} args={[lamp, i, d, 1.4]} position={[x, y, z]} />)}
      <primitive object={scene.root} />
    </group>
  )
}
