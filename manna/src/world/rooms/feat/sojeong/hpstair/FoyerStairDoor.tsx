/**
 * B1 화평홀·기쁨홀 로비 북벽의 화평홀 옆 계단실 입구 (영상 '화평홀에서 사랑홀 가는길', 사용자 요청: 문 없이 계단이 바로 보이게).
 * 북벽을 뚫은 자리(foyer/build.ts) 너머로 계단실 첫 계단이 북쪽으로 올라간다: 흰 벽 · 검은 걸레받이 · 베이지 디딤판 · 초록 단 끝 ·
 * 스테인리스 난간 · 위 게시판. 입구 오른쪽 벽에 같은 크기 보라색 안내판 두 개 (위 '↗ 꿈아이홀 · 사랑홀', 아래 '↘ JDS홀 · 충성홀 · 시온홀'). FoyerHall 안에 넣는다.
 */
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { PALETTE as P, hex } from '../../../../palette'
import { HALF_D, HPSTAIR_OPEN, HPSTAIR_X } from '../../../foyer/layout'
import { RISE, RUN } from './layout'

function signTex(lines: string[], w = 512, h = 200) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')!
  g.fillStyle = P.posterPurple
  g.fillRect(0, 0, w, h)
  g.fillStyle = P.white
  g.textBaseline = 'middle'
  lines.forEach((l, i) => {
    g.font = `700 ${i === 0 ? h * 0.27 : h * 0.17}px sans-serif`
    g.fillText(l, w * 0.055, h * 0.31 + i * h * 0.35)
  })
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

export default function FoyerStairDoor() {
  const g = useMemo(() => {
    const root = new THREE.Group()
    root.name = 'foyer-hpstair-opening'
    // 로컬: 벽 z=0, -z 가 벽 너머(북, 올라가는 쪽), x 가 폭
    root.position.set(HPSTAIR_X, 0, -HALF_D)
    const M = (c: string, o?: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ color: hex(c), roughness: 0.7, ...o })
    const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, ry = 0) => {
      const m = new THREE.Mesh(geo, mat)
      m.position.set(x, y, z)
      m.rotation.y = ry
      root.add(m)
      return m
    }
    const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, mat: THREE.Material) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 8), mat)
      m.position.copy(a).add(b).multiplyScalar(0.5)
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())
      root.add(m)
    }
    const w = HPSTAIR_OPEN.w, n = 8, len = 0.9 + n * RUN, top = n * RISE
    const wall = M(P.hpWall, { roughness: 0.85, side: THREE.DoubleSide })
    const under = M(P.hpWall, { roughness: 0.9 })
    const tread = M(P.hpTread, { roughness: 0.6 })
    const nose = M(P.hpNose, { roughness: 0.4 })
    const base = M(P.hpBase, { roughness: 0.5 })
    const steel = M(P.bandSteel, { metalness: 0.75, roughness: 0.28 })
    const floor = M(P.hpFloor, { roughness: 0.35, metalness: 0.05 })
    // 입구 문턱 바닥 (벽 바로 너머 0.9m) + 문턱 철판
    const fl = new THREE.PlaneGeometry(w, 0.9)
    fl.rotateX(-Math.PI / 2)
    add(fl, floor, 0, 0.005, -0.45)
    add(new THREE.BoxGeometry(w, 0.015, 0.12), steel, 0, 0.008, -0.06)
    // 계단 (벽 0.9m 너머에서 북쪽으로 오른다)
    for (let i = 0; i < n; i++) {
      const h = (i + 1) * RISE, zc = -0.9 - RUN * (i + 0.5)
      add(new THREE.BoxGeometry(w, h, RUN + 0.01), under, 0, h / 2, zc)
      add(new THREE.BoxGeometry(w, 0.02, RUN), tread, 0, h + 0.01, zc)
      add(new THREE.BoxGeometry(w, 0.025, 0.06), nose, 0, h + 0.015, zc + RUN / 2 - 0.03)
    }
    // 양옆 흰 벽 + 검은 걸레받이 (계단을 따라), 안쪽 막음 벽(위 게시판), 위 천장
    const H = Math.max(top + 3, HPSTAIR_OPEN.h + 0.3) // 입구가 천장까지 트여 있어 안쪽 벽·천장도 그보다 높게
    for (const s of [-1, 1]) {
      add(new THREE.PlaneGeometry(len, H), wall, (s * w) / 2, H / 2, -len / 2, Math.PI / 2)
      add(new THREE.BoxGeometry(0.03, 0.12, 0.9), base, s * (w / 2 - 0.015), 0.06, -0.45)
    }
    add(new THREE.PlaneGeometry(w, H), wall, 0, H / 2, -len)
    const ceil = new THREE.PlaneGeometry(w, len)
    ceil.rotateX(Math.PI / 2)
    add(ceil, under, 0, H - 0.01, -len / 2)
    const board = document.createElement('canvas')
    board.width = 512
    board.height = 300
    const bg = board.getContext('2d')!
    bg.fillStyle = P.hpWall
    bg.fillRect(0, 0, 512, 300)
    const cols = [P.posterGreen, P.posterPurple, P.bandRed, P.lockerYellow, P.passSignBlue, P.dark]
    for (let i = 0; i < 8; i++) {
      bg.fillStyle = cols[i % cols.length]
      bg.fillRect(14 + (i % 4) * 124, 14 + Math.floor(i / 4) * 142, 110, 130)
    }
    const bt = new THREE.CanvasTexture(board)
    bt.colorSpace = THREE.SRGBColorSpace
    add(new THREE.PlaneGeometry(1.8, 1.05), new THREE.MeshBasicMaterial({ map: bt }), 0, top + 1.6, -len + 0.02)
    // 스테인리스 난간 (오른쪽, 계단 따라) + 왼쪽 벽 손잡이
    const rx = w / 2 - 0.2
    rod(new THREE.Vector3(rx, 0.95, -0.9), new THREE.Vector3(rx, top + 0.95, -0.9 - n * RUN), 0.03, steel)
    for (let k = 0; k <= n; k += 2) {
      const z = -0.9 - RUN * k, y = k * RISE
      rod(new THREE.Vector3(rx, y, z), new THREE.Vector3(rx, y + 0.95, z), 0.014, steel)
    }
    rod(new THREE.Vector3(-w / 2 + 0.06, 0.9, -0.9), new THREE.Vector3(-w / 2 + 0.06, top + 0.9, -0.9 - n * RUN), 0.024, steel)
    // 입구 위·옆 보라색 안내판 (복도 쪽을 본다)
    // 사용자 요청: '↗ 꿈아이홀 · 사랑홀' 도 '↘ JDS홀' 과 같은 크기로, 바로 그 위에
    const s1 = new THREE.MeshBasicMaterial({ map: signTex(['↗ 꿈아이홀 · 사랑홀', '1F 사랑홀 로비 (계단)']) })
    add(new THREE.PlaneGeometry(1.0, 0.4), s1, w / 2 + 0.75, 2.2, 0.03)
    const s2 = new THREE.MeshBasicMaterial({ map: signTex(['↘ JDS홀 · 충성홀', '시온홀 (B2)']) })
    add(new THREE.PlaneGeometry(1.0, 0.4), s2, w / 2 + 0.75, 1.7, 0.03)
    return root
  }, [])
  useEffect(() => () => g.traverse((o) => {
    const m = o as THREE.Mesh
    if (m.geometry) m.geometry.dispose()
    if (m.material) {
      const mat = m.material as THREE.MeshBasicMaterial
      mat.map?.dispose()
      mat.dispose()
    }
  }), [g])
  return <primitive object={g} />
}

