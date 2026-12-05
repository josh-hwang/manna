/**
 * B1 화평홀·기쁨홀 로비 북벽의 계단실 입구 (사용자 사진): 나무 틀 문 하나 · 양쪽으로 열린 방화문 · 위 초록 비상구 표시 ·
 * 문 왼쪽 벽 보라색 안내판 ('↗ 꿈아이홀 · 사랑홀' / '↘ JDS홀 · 충성홀 · 시온홀').
 * 문 안: 회색 쉼 바닥 → 오른쪽(동)은 1F 로 올라가는 계단(스테인리스 난간 · 검은 챌판 끝), 왼쪽(서)은 B2 로 내려가는 계단(벽 손잡이) ·
 * 흰 벽 · 앞 벽 게시판. 북벽을 뚫은 자리는 foyer/build.ts, 문 짝은 foyer/layout.ts (STAIRWELL). FoyerHall 안에 넣는다.
 */
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { PALETTE as P, hex } from '../../../../palette'
import { HALF_D, STAIRWELL } from '../../../foyer/layout'
import { RISE, RUN } from './layout'

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
/** 보라색 안내판 한 장에 두 칸 (사진처럼) */
function signPlate() {
  return canvasTex(400, 520, (g) => {
    g.fillStyle = P.white
    g.fillRect(0, 0, 400, 520)
    for (const [y, arrow, ko, en] of [[0, '↗', '꿈아이홀, 사랑홀', 'Dream Hall, Sarang Hall'], [260, '↘', 'JDS홀, 충성홀, 시온홀', 'JDS · Faithfulness · Zion']] as const) {
      g.fillStyle = P.posterPurple
      g.fillRect(0, y, 400, 170)
      g.fillStyle = P.white
      g.font = '700 54px sans-serif'
      g.fillText(arrow, 22, y + 66)
      let ks = 40
      g.font = `700 ${ks}px sans-serif`
      while (g.measureText(ko).width > 356 && ks > 16) g.font = `700 ${(ks -= 2)}px sans-serif`
      g.fillText(ko, 22, y + 140, 356)
      g.fillStyle = P.posterPurple
      let es = 28
      g.font = `italic 500 ${es}px serif`
      while (g.measureText(en).width > 356 && es > 14) g.font = `italic 500 ${(es -= 2)}px serif`
      g.fillText(en, 22, y + 218, 356)
    }
  })
}

export default function FoyerStairDoor() {
  const g = useMemo(() => {
    const root = new THREE.Group()
    root.name = 'foyer-stairwell'
    // 로컬: 벽 z=0, -z 가 벽 너머(북), +x 가 동(오른쪽)
    root.position.set(STAIRWELL.x, 0, -HALF_D)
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
    const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
    const W = STAIRWELL.w, hw = W / 2, land = 1.4, n = 8, len = land + n * RUN, H = 5.4, deep = -(n * RISE)
    const wall = M(P.hpWall, { roughness: 0.85, side: THREE.DoubleSide })
    const concrete = M(P.graniteLight, { roughness: 0.6 })
    const tread = M(P.hpTread, { roughness: 0.6 })
    const riserEdge = M(P.hpBase, { roughness: 0.5 })
    const steel = M(P.bandSteel, { metalness: 0.75, roughness: 0.28 })
    const frame = M(P.woodLight, { roughness: 0.55 })
    // 회색 쉼 바닥 + 문턱 (노랑·검정 미끄럼 막이 띠)
    const fl = new THREE.PlaneGeometry(W, land)
    fl.rotateX(-Math.PI / 2)
    add(fl, concrete, 0, 0.004, -land / 2)
    add(new THREE.BoxGeometry(W, 0.02, 0.16), M(P.tactile, { roughness: 0.6 }), 0, 0.01, -0.08)
    // 오른쪽 반: 위로 (북쪽으로 한 단씩 오른다)
    for (let i = 0; i < n; i++) {
      const h = (i + 1) * RISE, zc = -land - RUN * (i + 0.5)
      add(new THREE.BoxGeometry(hw, h, RUN + 0.01), wall, hw / 2, h / 2, zc)
      add(new THREE.BoxGeometry(hw, 0.02, RUN), tread, hw / 2, h + 0.01, zc)
      add(new THREE.BoxGeometry(hw, 0.05, 0.03), riserEdge, hw / 2, h - RISE + 0.03, zc + RUN / 2 - 0.015)
    }
    // 왼쪽 반: 아래로 (쉼 바닥 끝에서 북쪽으로 한 단씩 내려간다) — 구덩이 + 디딤판
    for (let i = 0; i < n; i++) {
      const top = -(i + 1) * RISE, zc = -land - RUN * (i + 0.5)
      add(new THREE.BoxGeometry(hw, 0.12, RUN + 0.01), tread, -hw / 2, top - 0.06, zc)
      add(new THREE.BoxGeometry(hw, 0.04, 0.03), riserEdge, -hw / 2, top + 0.02, zc + RUN / 2 - 0.015)
    }
    // 내려가는 쪽 벽 (구덩이 옆면 · 가운데 칸막이 아래)
    add(new THREE.PlaneGeometry(n * RUN, -deep), wall, 0, deep / 2, -land - (n * RUN) / 2, -Math.PI / 2)
    // 양옆 흰 벽 · 앞 벽 · 천장 (내려가는 쪽은 깊게)
    for (const s of [-1, 1]) add(new THREE.PlaneGeometry(len, H - deep), wall, s * hw, (H + deep) / 2, -len / 2, Math.PI / 2)
    add(new THREE.PlaneGeometry(W, H - deep), wall, 0, (H + deep) / 2, -len)
    const ceil = new THREE.PlaneGeometry(W, len)
    ceil.rotateX(Math.PI / 2)
    add(ceil, wall, 0, H, -len / 2)
    // 앞 벽 게시판
    const board = canvasTex(512, 300, (c) => {
      c.fillStyle = P.hpWall
      c.fillRect(0, 0, 512, 300)
      const cols = [P.posterGreen, P.posterPurple, P.bandRed, P.lockerYellow, P.passSignBlue, P.dark]
      for (let i = 0; i < 8; i++) {
        c.fillStyle = cols[i % cols.length]
        c.fillRect(14 + (i % 4) * 124, 14 + Math.floor(i / 4) * 142, 110, 130)
      }
    })
    add(new THREE.PlaneGeometry(1.4, 0.85), new THREE.MeshBasicMaterial({ map: board }), hw / 2, n * RISE + 1.5, -len + 0.02)
    // 스테인리스 난간: 가운데(올라가는 계단 왼쪽 가장자리) 기둥 + 비스듬한 손잡이 + 세로살, 내려가는 쪽 벽 손잡이
    rod(V(0.05, 0, -land), V(0.05, 1.05, -land), 0.04, steel)
    rod(V(0.05, 1.0, -land), V(0.05, n * RISE + 1.0, -len), 0.03, steel)
    rod(V(0.05, 0.5, -land), V(0.05, n * RISE + 0.5, -len), 0.015, steel)
    for (let k = 1; k <= n; k += 1) {
      const z = -land - RUN * k, y = k * RISE
      rod(V(0.05, y - RISE, z), V(0.05, y + 0.95, z), 0.011, steel)
    }
    rod(V(-hw + 0.06, 0.9, -0.2), V(-hw + 0.06, 0.9, -land), 0.022, steel)
    rod(V(-hw + 0.06, 0.9, -land), V(-hw + 0.06, deep + 0.9, -len), 0.022, steel)
    // 나무 문틀 + 양쪽으로 열린 방화문 (안쪽 벽에 붙음)
    const fh = STAIRWELL.h
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.12, fh, 0.16), frame, s * (hw + 0.02), fh / 2, 0.02)
    add(new THREE.BoxGeometry(W + 0.28, 0.14, 0.16), frame, 0, fh + 0.05, 0.02)
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.05, fh - 0.1, hw - 0.1), frame, s * (hw - 0.04), (fh - 0.1) / 2, -hw / 2 - 0.05)
    // 위 초록 비상구 표시
    const exit = canvasTex(200, 160, (c) => {
      c.fillStyle = P.kidsGreen
      c.fillRect(0, 0, 200, 160)
      c.fillStyle = P.white
      c.fillRect(20, 20, 160, 120)
      c.fillStyle = P.kidsGreen
      c.font = '700 96px sans-serif'
      c.textAlign = 'center'
      c.fillText('🏃', 100, 118)
    })
    add(new THREE.BoxGeometry(0.5, 0.4, 0.1), M(P.white), hw - 0.55, fh + 0.5, 0.08)
    add(new THREE.PlaneGeometry(0.44, 0.34), new THREE.MeshBasicMaterial({ map: exit }), hw - 0.55, fh + 0.5, 0.135)
    // 문 왼쪽 벽 보라색 안내판 (두 칸 한 장)
    add(new THREE.PlaneGeometry(0.8, 1.04), new THREE.MeshBasicMaterial({ map: signPlate() }), -hw - 0.62, 1.7, 0.03)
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
