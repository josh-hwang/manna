/** B2 충성홀(유치부) 건축 + 컴포넌트 (교회 동선.mp4 03:04~03:40 재현) */
import * as THREE from 'three'
import { useEffect, useMemo } from 'react'
import { PALETTE as P, hex } from '../../palette'
import { freeSeatFor } from '../../../cafe/spots'
import { usePeers } from '../../../net/presence'
import { usePlayer } from '../../../state/player'
import type { ActionSpot } from '../../Controls'
import { createRoomKit, type Item } from '../b2/roomKit'
import { makeB2Textures } from '../b2/textures'
import { SANS } from '../sarang/textures'
import { canvasTex } from '../tex'
import { BALLOON_CLUSTERS, CEIL, CHUNGSEONG_CIRCLE, DOOR, HALF_D, HALF_W, LIGHTS, PILLAR, SHOE_RACK, STAGE } from './layout'

const faceCircleCenter = (p: [number, number]) => Math.atan2(CHUNGSEONG_CIRCLE.x - p[0], CHUNGSEONG_CIRCLE.z - p[1])

export const CHUNGSEONG_SPOTS: ActionSpot[] = [
  {
    x: CHUNGSEONG_CIRCLE.x,
    z: CHUNGSEONG_CIRCLE.z,
    radius: 2.5,
    label: '바닥에 둘러앉기',
    run() {
      const occupied = Object.values(usePeers.getState().peers)
        .filter((p) => p.pose === 'sit')
        .map((p): [number, number] => [p.pos[0], p.pos[1]])
      const seat = freeSeatFor(CHUNGSEONG_CIRCLE.seats, occupied, usePlayer.getState().pos)
      usePlayer.setState({ pos: seat, facing: faceCircleCenter(seat) })
      usePlayer.getState().sit()
    },
  },
]

export function buildChungseong() {
  const k = createRoomKit('chungseong')
  const t2 = makeB2Textures()
  const wallTex = t2.beigeWall.clone()
  wallTex.needsUpdate = true
  wallTex.repeat.set(3, 1)
  const floorMat = k.M(P.carpetSage, { roughness: 0.78 })
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.88 })
  const steel = k.M(P.steel, { metalness: 0.7, roughness: 0.3 })

  k.shell(HALF_W, HALF_D, CEIL, floorMat, wallMat)
  // 바닥 파란 테이프 경계선 (교회 동선.mp4 03:38)
  const tapeMat = k.M(P.flyerBlue, { roughness: 0.5 })
  k.plane(9.4, 0.08, tapeMat, -1.6, 0.008, -6.2).rotation.x = -Math.PI / 2
  k.plane(9.4, 0.08, tapeMat, -1.6, 0.008, 1.8).rotation.x = -Math.PI / 2
  k.plane(0.08, 8.0, tapeMat, -6.3, 0.008, -2.2).rotation.x = -Math.PI / 2
  k.plane(0.08, 8.0, tapeMat, 3.1, 0.008, -2.2).rotation.x = -Math.PI / 2

  // 북쪽 유치부 예배 무대(원목 단) + 일러스트 배경벽 + 강대상 + 스탠드 에어컨 2
  k.box(STAGE.x1 - STAGE.x0, STAGE.h, STAGE.z1 - STAGE.z0, k.M(P.wood, { roughness: 0.55 }), (STAGE.x0 + STAGE.x1) / 2, STAGE.h / 2, (STAGE.z0 + STAGE.z1) / 2)
  const muralTex = canvasTex(512, 192, (g, W, H) => {
    g.fillStyle = P.sky
    g.fillRect(0, 0, W, H)
    g.fillStyle = P.leafGreen
    g.fillRect(0, H * 0.62, W, H * 0.38)
    g.fillStyle = P.flyerYellow
    g.beginPath(); g.arc(72, 48, 24, 0, Math.PI * 2); g.fill()
    g.fillStyle = P.tvText
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = `800 36px ${SANS}`
    g.fillStyle = P.drPromoBlue
    g.fillText('유치부 예배 · 충성홀', W / 2, H * 0.38)
    g.font = `700 22px ${SANS}`
    g.fillStyle = P.white
    g.fillText('예수님 안에서 무럭무럭 자라요!', W / 2, H * 0.8)
  })
  k.plane(10.8, 2.8, new THREE.MeshBasicMaterial({ map: muralTex }), -1.8, 1.9, -HALF_D + 0.06)
  k.box(0.6, 0.95, 0.42, k.M(P.woodLight, { roughness: 0.5 }), -1.8, STAGE.h + 0.475, -8.4)
  k.box(0.5, 1.85, 0.5, k.M(P.white, { roughness: 0.4 }), 5.8, 0.925, -HALF_D + 0.4)
  k.box(0.5, 1.85, 0.5, k.M(P.white, { roughness: 0.4 }), 6.5, 0.925, -HALF_D + 0.4)

  // 서쪽 벽 긴 하얀 사물함 줄 + 스톤 기둥 + 동쪽 초록 숲 울타리
  k.box(0.62, 2.25, 14.5, k.M(P.white, { roughness: 0.65 }), -HALF_W + 0.34, 1.125, -1.0)
  k.box(PILLAR.w, CEIL, PILLAR.d, k.M(P.stone, { roughness: 0.78 }), PILLAR.x, CEIL / 2, PILLAR.z)
  const fenceTex = canvasTex(384, 128, (g, W, H) => {
    g.fillStyle = P.cream
    g.fillRect(0, 0, W, H)
    g.fillStyle = P.leafGreen
    g.fillRect(0, H * 0.55, W, H * 0.45)
    for (let x = 28; x < W; x += 64) {
      g.fillStyle = P.treeGreen
      g.beginPath(); g.arc(x, H * 0.48, 22, 0, Math.PI * 2); g.fill()
    }
  })
  k.plane(4.8, 1.2, new THREE.MeshBasicMaterial({ map: fenceTex }), HALF_W - 0.06, 0.65, -2.5, -Math.PI / 2)

  // 입구(동쪽 벽 남단) + 칸막이 신발장('유치2부 7세' 연두 간판) + 대기 접이식 의자 2
  k.door(2.0, 2.45, HALF_W - 0.01, DOOR.at[1], -Math.PI / 2, 'door-b2-chungseong')
  k.plane(0.95, 0.26, new THREE.MeshBasicMaterial({ map: k.signTex('충성홀 → 복도') }), HALF_W - 0.05, 2.72, DOOR.at[1], -Math.PI / 2)
  k.shoeRack(SHOE_RACK.d, SHOE_RACK.h, SHOE_RACK.w, SHOE_RACK.x, SHOE_RACK.z, Math.PI / 2, 6, 5, {
    text: '유치2부 7세', bg: P.flyerGreen, fg: P.tvText,
  }).name = 'chungseong-shoe-rack'

  // 천장 다발 풍선 7군데 (요청사항 3: 천장에 풍선이 달려있음)
  const balloonColors = [P.drVerseRed, P.mapleOrange, P.flyerYellow, P.flyerGreen, P.flyerBlue, P.flyerPink]
  const bGeo = new THREE.SphereGeometry(0.19, 12, 10)
  const bOffsets: [number, number, number][] = [
    [0, 0, 0], [0.22, -0.1, 0.14], [-0.22, -0.08, -0.12], [0.12, 0.14, -0.2], [-0.15, 0.12, 0.2], [0.02, -0.22, 0.04],
  ]
  balloonColors.forEach((col, ci) => {
    const items: Item[] = BALLOON_CLUSTERS.map(([bx, by, bz], ki) => {
      const [ox, oy, oz] = bOffsets[(ki + ci) % bOffsets.length]
      return { p: [bx + ox, by + oy, bz + oz], s: [0.95, 1.15, 0.95] }
    })
    k.instanced(bGeo, k.M(col, { roughness: 0.3 }), items).name = `chungseong-balloons-${ci}`
  })

  // 바닥 파스텔 방석 6개 (테이블 없음) + 입구 신발장 옆 대기 의자 2
  const cushionGeo = new THREE.CylinderGeometry(0.35, 0.37, 0.055, 16)
  const cushionCols = [P.flyerPink, P.flyerYellow, P.flyerBlue, P.flyerGreen, P.carPeach, P.carLilac]
  CHUNGSEONG_CIRCLE.seats.forEach((s, i) => {
    k.mesh(cushionGeo, k.M(cushionCols[i % cushionCols.length], { roughness: 0.85 }), s[0], 0.028, s[1]).name = `chungseong-cushion-${i}`
  })
  const { seat, legs } = k.foldingChairGeos()
  const chairs: Item[] = [
    { p: [HALF_W - 0.45, 0, 4.2], ry: -Math.PI / 2 },
    { p: [HALF_W - 0.45, 0, 5.0], ry: -Math.PI / 2 },
  ]
  k.instanced(seat, k.M(P.swivelGrey, { roughness: 0.65 }), chairs)
  k.instanced(legs, steel, chairs)

  // 천장 조명 띠
  const stripMat = new THREE.MeshBasicMaterial({ color: hex(P.glowSoft) })
  for (const lz of [-6.0, -1.0, 4.5]) {
    for (const lx of [-3.5, 2.5]) {
      k.plane(2.0, 0.28, stripMat, lx, CEIL - 0.02, lz).rotation.x = Math.PI / 2
    }
  }

  // 충성홀 사람 4명 (무대 앞 선생님 1 · 파란 테이프 안쪽 바닥 방석에 둘러앉은 친구들 3)
  const c0 = CHUNGSEONG_CIRCLE.seats[0]
  const c2 = CHUNGSEONG_CIRCLE.seats[2]
  const c4 = CHUNGSEONG_CIRCLE.seats[4]
  k.people([
    { x: 0.8, z: -6.2, ry: faceCircleCenter([0.8, -6.2]), sit: false, long: true, top: P.flyerYellow, bottom: P.wearNavy },
    { x: c0[0], z: c0[1], ry: faceCircleCenter(c0), floorSit: true, long: true, top: P.flyerPink },
    { x: c2[0], z: c2[1], ry: faceCircleCenter(c2), floorSit: true, long: false, top: P.flyerBlue },
    { x: c4[0], z: c4[1], ry: faceCircleCenter(c4), floorSit: true, long: false, top: P.flyerGreen },
  ])

  return {
    root: k.S,
    dispose: () => { muralTex.dispose(); fenceTex.dispose(); wallTex.dispose(); t2.dispose(); k.dispose() },
  }
}

export default function ChungseongHall() {
  const scene = useMemo(buildChungseong, [])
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
