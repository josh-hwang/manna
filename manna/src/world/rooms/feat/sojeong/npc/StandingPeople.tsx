/** 방에 서 있는 사람들 (npcs.ts) — 내 캐릭터와 같은 블록 모양, 바닥 높이(floorY)에 선다 */
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { CHURCH, type RoomId } from '../../../../../config/church'
import { buildCrowd } from '../../../../avatar/blockyCrowd'
import { PALETTE, hex } from '../../../../palette'
import { PULPIT, npcsIn } from './npcs'

/** 강대상: 나무 몸통 + 기울어진 윗판 + 앞판 금색 십자가. y0 = 강단 바닥 높이 */
function buildPulpit(y0: number) {
  const root = new THREE.Group()
  const wood = new THREE.MeshStandardMaterial({ color: hex(PALETTE.woodDeep), roughness: 0.6 })
  const top = new THREE.MeshStandardMaterial({ color: hex(PALETTE.wood), roughness: 0.5 })
  const gold = new THREE.MeshStandardMaterial({ color: hex(PALETTE.gold), roughness: 0.35, metalness: 0.6 })
  const geos: THREE.BufferGeometry[] = []
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, rx = 0) => {
    const g = new THREE.BoxGeometry(w, h, d)
    geos.push(g)
    const mesh = new THREE.Mesh(g, m)
    mesh.position.set(x, y, z)
    mesh.rotation.x = rx
    root.add(mesh)
  }
  const { x, z, w, d, h } = PULPIT
  box(w, h, d, wood, x, y0 + h / 2, z)
  // 윗판은 목사님 쪽(-z)으로 살짝 기울어진 원고대
  box(w + 0.1, 0.05, d + 0.12, top, x, y0 + h + 0.03, z, -0.18)
  // 회중석(+z) 쪽 앞판 십자가
  box(0.07, 0.42, 0.02, gold, x, y0 + h * 0.58, z + d / 2 + 0.011)
  box(0.26, 0.07, 0.02, gold, x, y0 + h * 0.66, z + d / 2 + 0.011)
  return {
    root,
    dispose() {
      for (const g of geos) g.dispose()
      wood.dispose()
      top.dispose()
      gold.dispose()
    },
  }
}

export default function StandingPeople({ room }: { room: RoomId }) {
  const crowd = useMemo(() => {
    const r = CHURCH.rooms[room]
    return buildCrowd(npcsIn(room).map((n) => ({
      m: new THREE.Matrix4().makeRotationY(n.facing).setPosition(n.x, r.floorY?.(n.x, n.z) ?? 0, n.z),
      top: n.top, bottom: n.bottom, sit: false, long: n.long, seed: n.id,
    })))
  }, [room])
  // 이름표 (tag 가 있는 사람만): 머리 위 작은 판 — 늘 카메라를 본다
  const tags = useMemo(() => {
    const r = CHURCH.rooms[room]
    return npcsIn(room).filter((n) => n.tag).map((n) => {
      const c = document.createElement('canvas')
      c.width = 512
      c.height = 112
      const g = c.getContext('2d')!
      g.fillStyle = PALETTE.dark
      g.beginPath()
      g.roundRect(4, 8, 504, 96, 48)
      g.fill()
      g.fillStyle = PALETTE.white
      g.font = '700 52px sans-serif'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText(n.tag!, 256, 58)
      const t = new THREE.CanvasTexture(c)
      t.colorSpace = THREE.SRGBColorSpace
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }))
      // 회중석 멀리서도 읽히게 크게 (사용자 요청: 강단 위 목사님이 성가대 사이에 묻히지 않게)
      sp.scale.set(2.2, 0.48, 1)
      sp.position.set(n.x, (r.floorY?.(n.x, n.z) ?? 0) + 2.55, n.z)
      sp.renderOrder = 10
      return sp
    })
  }, [room])
  // 사랑홀: 목사님 앞 나무 강대상 (앞판에 금색 십자가)
  const pulpit = useMemo(() => (room === 'sanctuary' ? buildPulpit(CHURCH.rooms[room].floorY?.(PULPIT.x, PULPIT.z) ?? 0) : null), [room])
  useEffect(() => () => {
    crowd.dispose()
    for (const sp of tags) {
      sp.material.map?.dispose()
      sp.material.dispose()
    }
    pulpit?.dispose()
  }, [crowd, tags, pulpit])
  return (
    <>
      <primitive object={crowd.group} />
      {tags.map((sp) => <primitive key={sp.uuid} object={sp} />)}
      {pulpit && <primitive object={pulpit.root} />}
    </>
  )
}
