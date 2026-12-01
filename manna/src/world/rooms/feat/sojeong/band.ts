/**
 * 사랑홀 강단 오른편 찬양팀 밴드 자리 (소정 작업, 사용자 사진 IMG_7591).
 * 유리 드럼 부스(나무 틀) 안 드럼 세트 + 앉은 드러머 · 전자피아노(빨간 윗판, X 스탠드) + 건반 연주자 ·
 * 일렉 기타 · 베이스 기타 연주자 · 보면대. 가운데 기존 기타 연주자(crowd.ts)에게도 기타를 들려 준다.
 * 좌표는 사랑홀(sarang/layout.ts)과 같다: x 좌(-)↔우(+), z 강단(-)↔뒤(+), 강단 윗면 y = STAGE_H. 사람은 모두 회중석(+z)을 본다.
 */
import * as THREE from 'three'
import { buildCrowd } from '../../../avatar/blockyCrowd'
import { PALETTE as P, hex } from '../../../palette'
import { STAGE_H } from '../../sarang/layout'

/** 유리 드럼 부스 (가운데 x,z · 폭 w · 깊이 d · 높이 h) */
export const DRUM_BOOTH = { x: 10.8, z: -7.2, w: 3.2, d: 2.6, h: 2.3 }
/** 드러머 (부스 안, 드럼 뒤에 앉음) */
export const DRUMMER: [number, number] = [DRUM_BOOTH.x, DRUM_BOOTH.z - 0.55]
/** 전자피아노 (건반 가운데) · 건반 연주자 (그 뒤에 섬) */
export const KEYBOARD = { x: 13.7, z: -4.3, w: 1.35 }
export const KEYBOARDIST: [number, number] = [KEYBOARD.x, KEYBOARD.z - 0.6]
/** 기타 연주자: 일렉 · 베이스 · (가운데 기존 연주자 crowd.ts 1.2, -3.6) */
export const GUITARISTS: { at: [number, number]; kind: 'electric' | 'bass' | 'acoustic'; new: boolean }[] = [
  { at: [8.4, -3.7], kind: 'electric', new: true },
  { at: [16.1, -3.9], kind: 'bass', new: true },
  { at: [1.2, -3.6], kind: 'acoustic', new: false },
]
/** 보면대 */
export const STANDS: [number, number][] = [[12.6, -3.5], [9.3, -3.0], [15.2, -3.2]]

export interface BandScene {
  root: THREE.Group
  dispose(): void
}

export function buildBand(): BandScene {
  const S = new THREE.Group()
  S.name = 'praise-band'
  const y0 = STAGE_H
  const mats: THREE.Material[] = []
  const M = (c: string, o?: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial({ color: hex(c), roughness: 0.6, ...o })
    mats.push(m)
    return m
  }
  const add = <O extends THREE.Object3D>(o: O, p: THREE.Object3D = S) => (p.add(o), o)
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D = S) => {
    const o = add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m), p)
    o.position.set(x, y, z)
    return o
  }
  const cyl = (r: number, h: number, m: THREE.Material, x: number, y: number, z: number, rx = 0) => {
    const o = add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20), m))
    o.position.set(x, y, z)
    o.rotation.x = rx
    return o
  }
  const black = M(P.bandBlack, { roughness: 0.45 })
  const steel = M(P.bandSteel, { metalness: 0.7, roughness: 0.3 })
  const cymbalM = M(P.bandCymbal, { metalness: 0.75, roughness: 0.3 })
  const shell = M(P.bandDrum, { roughness: 0.35 })
  const wood = M(P.woodLight, { roughness: 0.55 })
  const glass = new THREE.MeshStandardMaterial({ color: hex(P.skylight), transparent: true, opacity: 0.22, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide })
  mats.push(glass)

  // ===== 유리 드럼 부스: 앞·옆 유리, 아래 나무 받침, 위 나무 틀 (사진) =====
  {
    const { x, z, w, d, h } = DRUM_BOOTH
    box(w, 0.25, d, wood, x, y0 + 0.125, z) // 받침
    box(w, 0.28, 0.12, wood, x, y0 + h - 0.14, z + d / 2) // 위 틀 앞
    for (const s of [-1, 1]) box(0.12, 0.28, d, wood, x + (s * w) / 2, y0 + h - 0.14, z) // 위 틀 옆
    const gh = h - 0.25 - 0.28
    box(w, gh, 0.03, glass, x, y0 + 0.25 + gh / 2, z + d / 2) // 앞 유리
    for (const s of [-1, 1]) box(0.03, gh, d, glass, x + (s * w) / 2, y0 + 0.25 + gh / 2, z)
    for (const s of [-1, 1]) box(0.06, gh, 0.06, steel, x + (s * w) / 2, y0 + 0.25 + gh / 2, z + d / 2)
  }
  // ===== 드럼 세트 (회중석 쪽을 본다): 베이스 드럼 · 스네어 · 탐 둘 · 플로어 탐 · 하이햇 · 심벌 둘 · 드럼 의자 =====
  {
    const [dx, dz] = [DRUM_BOOTH.x, DRUM_BOOTH.z]
    const yb = y0 + 0.25
    cyl(0.3, 0.42, shell, dx, yb + 0.3, dz + 0.35, Math.PI / 2) // 베이스 드럼 (앞을 본다)
    cyl(0.26, 0.43, black, dx, yb + 0.3, dz + 0.35, Math.PI / 2).scale.set(1.0, 1, 1.0)
    cyl(0.17, 0.14, shell, dx - 0.45, yb + 0.68, dz + 0.1) // 스네어
    for (const sx of [-0.18, 0.2]) cyl(0.13, 0.16, shell, dx + sx, yb + 0.86, dz + 0.3) // 탐
    cyl(0.2, 0.36, shell, dx + 0.55, yb + 0.42, dz + 0.02) // 플로어 탐
    const hat = cyl(0.17, 0.02, cymbalM, dx - 0.78, yb + 0.95, dz + 0.15)
    hat.rotation.z = 0.05
    for (const [cx, cy, cz] of [[-0.55, 1.38, 0.42], [0.65, 1.32, 0.35]] as const) {
      const c = cyl(0.26, 0.015, cymbalM, dx + cx, yb + cy, dz + cz)
      c.rotation.z = cx < 0 ? 0.25 : -0.25
      cyl(0.015, cy, steel, dx + cx, yb + cy / 2, dz + cz)
    }
    cyl(0.015, 0.95, steel, dx - 0.78, yb + 0.47, dz + 0.15)
    cyl(0.17, 0.08, black, DRUMMER[0], yb + 0.45, DRUMMER[1]) // 의자
    cyl(0.03, 0.42, steel, DRUMMER[0], yb + 0.21, DRUMMER[1])
  }
  // ===== 전자피아노: X 스탠드 + 검은 몸통 · 빨간 윗판 · 흰 건반 줄 (사진) =====
  {
    const { x, z, w } = KEYBOARD
    for (const s of [-1, 1]) {
      const leg = box(0.04, 1.1, 0.04, steel, x + s * 0.35, y0 + 0.42, z)
      leg.rotation.z = s * 0.55
      const leg2 = box(0.04, 1.1, 0.04, steel, x + s * 0.35, y0 + 0.42, z)
      leg2.rotation.z = -s * 0.55
    }
    box(w, 0.1, 0.36, black, x, y0 + 0.86, z)
    box(w - 0.02, 0.02, 0.2, M(P.bandRed, { roughness: 0.4 }), x, y0 + 0.92, z - 0.07) // 빨간 윗판
    box(w - 0.14, 0.025, 0.13, M(P.white, { roughness: 0.3 }), x, y0 + 0.92, z + 0.1) // 건반
  }
  // ===== 보면대 =====
  for (const [x, z] of STANDS) {
    box(0.48, 0.34, 0.03, black, x, y0 + 1.25, z).rotation.x = -0.45
    cyl(0.012, 1.1, steel, x, y0 + 0.55, z - 0.06)
  }
  // ===== 기타 (연주자 가슴 앞, 비스듬히): 몸통 · 목 · 머리 =====
  for (const g of GUITARISTS) {
    const [x, z] = g.at
    const grp = add(new THREE.Group())
    // 허리 앞에 들고 목은 옆으로 비스듬히 (몸통은 납작한 8자: 큰 아래 · 작은 위)
    grp.position.set(x, y0 + 0.92, z + 0.2)
    grp.rotation.z = 1.15
    const bodyCol = g.kind === 'bass' ? P.bandBlack : g.kind === 'electric' ? P.bandRed : P.bandGuitar
    const bodyM = M(bodyCol, { roughness: 0.35 })
    const big = g.kind === 'acoustic' ? 0.26 : 0.22
    for (const [r, yy] of [[big, -0.08], [big * 0.78, 0.17]] as const) {
      const lobe = add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.08, 20), bodyM), grp)
      lobe.rotation.x = Math.PI / 2
      lobe.position.set(0, yy, 0)
    }
    const neck = g.kind === 'bass' ? 0.95 : 0.72
    box(0.06, neck, 0.04, M(P.woodDeep, { roughness: 0.5 }), 0, 0.3 + neck / 2, 0.01, grp)
    box(0.09, 0.15, 0.05, black, 0, 0.3 + neck + 0.07, 0.01, grp)
  }

  // ===== 연주자: 드러머(앉음) · 건반 · 일렉 · 베이스 (찬양팀 옷, 회중석을 본다) =====
  const person = (at: [number, number], sit: boolean, seed: string, yLift = 0) => ({
    m: new THREE.Matrix4().setPosition(at[0], y0 + yLift, at[1]),
    top: P.teamShirt, bottom: P.teamPants, sit, long: seed.endsWith('2'), seed,
  })
  const people = buildCrowd([
    person(DRUMMER, true, 'band-drummer', 0.25 + 0.2),
    person(KEYBOARDIST, false, 'band-keys-2'),
    ...GUITARISTS.filter((g) => g.new).map((g, i) => person(g.at, false, `band-guitar-${i}`)),
  ])
  S.add(people.group)

  return {
    root: S,
    dispose() {
      S.traverse((o) => {
        const m = o as THREE.Mesh
        if (m.geometry && !(o as THREE.InstancedMesh).isInstancedMesh) m.geometry.dispose()
      })
      mats.forEach((m) => m.dispose())
      people.dispose()
    },
  }
}
