/** 방에 서 있는 사람들 (npcs.ts) — 내 캐릭터와 같은 블록 모양, 바닥 높이(floorY)에 선다 */
import { useEffect, useMemo } from 'react'
import { Html } from '@react-three/drei'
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

/** 이름표: 아바타 이름표(Avatar.tsx bubble)와 같은 크기 — 색만 짙은 판에 흰 글씨 */
const TAG: React.CSSProperties = {
  background: PALETTE.dark, color: PALETTE.white, borderRadius: 999, padding: '3px 9px', fontSize: 12, fontWeight: 700,
  whiteSpace: 'nowrap', boxShadow: '0 2px 8px rgba(0,0,0,.25)', fontFamily: "'Noto Sans KR', sans-serif", pointerEvents: 'none', userSelect: 'none',
}

export default function StandingPeople({ room }: { room: RoomId }) {
  const crowd = useMemo(() => {
    const r = CHURCH.rooms[room]
    return buildCrowd(npcsIn(room).map((n) => ({
      m: new THREE.Matrix4().makeRotationY(n.facing).setPosition(n.x, r.floorY?.(n.x, n.z) ?? 0, n.z),
      top: n.top, bottom: n.bottom, sit: false, long: n.long, seed: n.id,
    })))
  }, [room])
  // 이름표 (tag 가 있는 사람만): 머리 위 — '나 손님' 이름표와 같은 크기(화면에서 늘 같은 크기, 사용자 요청)
  const tags = useMemo(() => {
    const r = CHURCH.rooms[room]
    return npcsIn(room).filter((n) => n.tag).map((n) => ({ key: n.id, text: n.tag!, at: [n.x, (r.floorY?.(n.x, n.z) ?? 0) + 2.2, n.z] as [number, number, number] }))
  }, [room])
  // 사랑홀: 목사님 앞 나무 강대상 (앞판에 금색 십자가)
  const pulpit = useMemo(() => (room === 'sanctuary' ? buildPulpit(CHURCH.rooms[room].floorY?.(PULPIT.x, PULPIT.z) ?? 0) : null), [room])
  useEffect(() => () => {
    crowd.dispose()
    pulpit?.dispose()
  }, [crowd, pulpit])
  return (
    <>
      <primitive object={crowd.group} />
      {tags.map((t) => (
        <Html key={t.key} position={t.at} center zIndexRange={[1, 0]} style={{ pointerEvents: 'none' }}>
          <div style={TAG}>{t.text}</div>
        </Html>
      ))}
      {pulpit && <primitive object={pulpit.root} />}
    </>
  )
}
