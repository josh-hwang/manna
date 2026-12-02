/**
 * 1F 사랑홀 로비 이중 유리문 (소정 작업, 사용자 사진 IMG_7581): 안쪽 청동틀 유리문 줄 · 열린 유리 양문(빨간 벨벳 손잡이) ·
 * 위 크림 벽 · 두 줄 사이 화강암 바닥 · 주보·주일신문 비치대(짙은 나무 장 + 신문·주보 더미 + 파란 안내판). 좌표는 lobby/layout.ts.
 */
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { PALETTE as P, hex } from '../../../../palette'
import { BALCONY_H, END_Z, NEWS_STAND, NEWS_STANDS, PLAZA_DOORS, TRANSOM_Y, FROST, VESTIBULE, facadeX, inInnerDoor, innerGlassX, newsStandX } from '../../../lobby/layout'

function signTexture(lines: string[]) {
  const c = document.createElement('canvas')
  c.width = 360
  c.height = 150
  const g = c.getContext('2d')!
  g.fillStyle = P.passSignBlue
  g.fillRect(0, 0, 360, 150)
  g.fillStyle = P.white
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = '700 46px sans-serif'
  lines.forEach((l, i) => g.fillText(l, 180, 150 / (lines.length + 1) * (i + 1)))
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

export default function Vestibule() {
  const root = useMemo(() => {
    const S = new THREE.Group()
    S.name = 'lobby-vestibule'
    const M = (c: string, o?: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ color: hex(c), roughness: 0.6, ...o })
    const bronze = M(P.bronze, { metalness: 0.5, roughness: 0.4 })
    const glass = M(P.hallGlass, { transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.3, depthWrite: false, side: THREE.DoubleSide })
    const frost = M(P.white, { transparent: true, opacity: 0.55, roughness: 0.4, side: THREE.DoubleSide })
    const cream = M(P.cream, { roughness: 0.9, side: THREE.DoubleSide })
    const red = M(P.clothRed, { roughness: 0.9 })
    const at = (o: THREE.Object3D, x: number, y: number, z: number, ry = 0) => {
      o.position.set(x, y, z)
      o.rotation.y = ry
      S.add(o)
      return o
    }
    // 곡선을 0.6m 조각으로: 각 조각의 기울기 (z 를 따라 x 가 변한다)
    const yaw = (z: number) => Math.atan2(innerGlassX(z + 0.05) - innerGlassX(z - 0.05), 0.1)
    const step = 0.6
    for (let z = -END_Z; z < END_Z - 1e-6; z += step) {
      const zm = z + step / 2, x = innerGlassX(zm), ry = Math.PI / 2 - yaw(zm)
      const len = Math.hypot(innerGlassX(z + step) - innerGlassX(z), step)
      // 문 위 크림 벽 (전체) · 청동 가로대
      at(new THREE.Mesh(new THREE.PlaneGeometry(len, BALCONY_H - TRANSOM_Y), cream), x, (BALCONY_H + TRANSOM_Y) / 2, zm, ry)
      at(new THREE.Mesh(new THREE.BoxGeometry(len, 0.12, VESTIBULE.t), bronze), x, TRANSOM_Y, zm, ry)
      at(new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, VESTIBULE.t), bronze), x, 0.03, zm, ry)
      if (!inInnerDoor(zm)) {
        at(new THREE.Mesh(new THREE.PlaneGeometry(len, TRANSOM_Y), glass), x, TRANSOM_Y / 2, zm, ry)
        at(new THREE.Mesh(new THREE.PlaneGeometry(len, FROST.y1 - FROST.y0), frost), x, (FROST.y0 + FROST.y1) / 2, zm, ry)
      }
    }
    // 청동 세로 기둥 (2.4m 마다 + 문 양옆)
    const posts = new Set<number>()
    for (let z = -END_Z; z <= END_Z; z += 2.4) if (!inInnerDoor(z)) posts.add(Math.round(z * 100) / 100)
    for (const d of PLAZA_DOORS) for (const s of [-1, 1]) posts.add(d.z + s * (VESTIBULE.doorW / 2 + 0.03))
    for (const z of posts) at(new THREE.Mesh(new THREE.BoxGeometry(0.1, TRANSOM_Y, 0.1), bronze), innerGlassX(z), TRANSOM_Y / 2, z)
    // 열린 유리 양문 (두 줄 사이 공간 쪽으로 젖힘) + 빨간 벨벳 손잡이 덮개
    for (const d of PLAZA_DOORS) for (const s of [-1, 1]) {
      const hz = d.z + s * (VESTIBULE.doorW / 2), hx = innerGlassX(hz)
      const leaf = new THREE.Group()
      at(leaf, hx, 0, hz, s > 0 ? Math.PI * 0.5 + 0.35 : -Math.PI * 0.5 - 0.35)
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 2.9), glass)
      pane.position.set(0, 1.5, -0.53 * 1)
      pane.rotation.y = Math.PI / 2
      leaf.add(pane)
      // 얇은 청동 테두리 (앞뒤 세로대 · 위아래 가로대) — 가운데는 유리
      for (const [h, d, y, z] of [[2.95, 0.05, 1.5, -0.03], [2.95, 0.05, 1.5, -1.04], [0.05, 1.06, 2.97, -0.53], [0.08, 1.06, 0.06, -0.53]] as const) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, h, d), bronze)
        b.position.set(0, y, z)
        leaf.add(b)
      }
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.06), red)
      h.position.set(0.06, 1.1, -0.95)
      leaf.add(h)
    }
    // 두 줄 사이 화강암 바닥 (조각)
    const floor = M(P.graniteLight, { roughness: 0.35 })
    for (let z = -END_Z; z < END_Z - 1e-6; z += step) {
      const zm = z + step / 2, x0 = facadeX(zm), w = VESTIBULE.d
      const g = new THREE.PlaneGeometry(w, step + 0.02)
      g.rotateX(-Math.PI / 2)
      at(new THREE.Mesh(g, floor), x0 + w / 2, 0.006, zm)
    }
    // 주보·주일신문 비치대
    const wood = M(P.hallWood, { roughness: 0.55 })
    const top = M(P.hallFrame, { roughness: 0.4, metalness: 0.2 })
    const paper = M(P.white, { roughness: 0.9 })
    const ink = M(P.carGrey, { roughness: 0.9 })
    const sign = new THREE.MeshBasicMaterial({ map: signTexture(['주보 · 주일신문', '비치대']) })
    for (const n of NEWS_STANDS) {
      const x = newsStandX(n.z), ry = -yaw(n.z)
      at(new THREE.Mesh(new THREE.BoxGeometry(NEWS_STAND.d, NEWS_STAND.h, n.len), wood), x, NEWS_STAND.h / 2, n.z, ry)
      at(new THREE.Mesh(new THREE.BoxGeometry(NEWS_STAND.d + 0.04, 0.04, n.len + 0.04), top), x, NEWS_STAND.h + 0.02, n.z, ry)
      const piles = Math.max(2, Math.round(n.len / 0.6))
      for (let i = 0; i < piles; i++) {
        const pz = n.z - n.len / 2 + (n.len / piles) * (i + 0.5), big = i === piles - 1
        const h = big ? 0.09 : 0.04
        at(new THREE.Mesh(new THREE.BoxGeometry(big ? 0.42 : 0.3, h, big ? 0.55 : 0.4), paper), x, NEWS_STAND.h + 0.04 + h / 2, pz, ry + 0.08 * (i % 2 ? 1 : -1))
        at(new THREE.Mesh(new THREE.BoxGeometry(big ? 0.3 : 0.2, 0.003, big ? 0.36 : 0.22), ink), x, NEWS_STAND.h + 0.04 + h + 0.002, pz, ry + 0.08 * (i % 2 ? 1 : -1))
      }
      // 파란 안내판 (세워 둔 아크릴)
      at(new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.18), sign), x - 0.05, NEWS_STAND.h + 0.14, n.z, -Math.PI / 2 - yaw(n.z) + Math.PI)
    }
    return S
  }, [])
  useEffect(() => () => root.traverse((o) => {
    const m = o as THREE.Mesh
    if (m.geometry) m.geometry.dispose()
    const mat = m.material as THREE.MeshBasicMaterial | undefined
    if (mat) {
      mat.map?.dispose()
      mat.dispose()
    }
  }), [root])
  return <primitive object={root} />
}
