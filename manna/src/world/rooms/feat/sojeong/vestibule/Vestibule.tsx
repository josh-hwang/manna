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
    const bronze = M(P.bronze, { metalness: 0.5, roughness: 0.4, side: THREE.DoubleSide })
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
    // 곡선을 따라 끊김 없이 이어지는 띠 (사용자 요청: 바깥 유리문 줄처럼 부드럽게) — 0.2m 마다 점을 찍어 한 장으로
    const yaw = (z: number) => Math.atan2(innerGlassX(z + 0.05) - innerGlassX(z - 0.05), 0.1)
    const STEP = 0.2
    const samples = (z0: number, z1: number) => {
      const n = Math.max(1, Math.ceil((z1 - z0) / STEP))
      return Array.from({ length: n + 1 }, (_, i) => z0 + ((z1 - z0) * i) / n)
    }
    /** 곡선(x = fx(z)) 위 세운 띠: z0..z1, 높이 y0..y1 */
    const vRibbon = (fx: (z: number) => number, z0: number, z1: number, y0: number, y1: number, mat: THREE.Material) => {
      const zs = samples(z0, z1), pos: number[] = [], idx: number[] = []
      zs.forEach((z, i) => {
        pos.push(fx(z), y0, z, fx(z), y1, z)
        if (i) idx.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i)
      })
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      g.setIndex(idx)
      g.computeVertexNormals()
      S.add(new THREE.Mesh(g, mat))
    }
    /** 두 곡선 사이 바닥 띠 (y 높이) */
    const hRibbon = (fa: (z: number) => number, fb: (z: number) => number, z0: number, z1: number, y: number, mat: THREE.Material) => {
      const zs = samples(z0, z1), pos: number[] = [], idx: number[] = []
      zs.forEach((z, i) => {
        pos.push(fa(z), y, z, fb(z), y, z)
        if (i) idx.push(2 * i - 2, 2 * i, 2 * i - 1, 2 * i - 1, 2 * i, 2 * i + 1)
      })
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      g.setIndex(idx)
      g.computeVertexNormals()
      S.add(new THREE.Mesh(g, mat))
    }
    const t = VESTIBULE.t / 2
    const inner = innerGlassX, innerA = (z: number) => innerGlassX(z) - t, innerB = (z: number) => innerGlassX(z) + t
    // 문 위 크림 벽 (남북 끝까지 한 장)
    vRibbon(inner, -END_Z, END_Z, TRANSOM_Y, BALCONY_H, cream)
    // 청동 가로대 (문 위) · 바닥 문턱 띠: 앞뒤 면 + 윗면
    for (const [y0, y1] of [[TRANSOM_Y - 0.06, TRANSOM_Y + 0.06], [0, 0.06]] as const) {
      vRibbon(innerA, -END_Z, END_Z, y0, y1, bronze)
      vRibbon(innerB, -END_Z, END_Z, y0, y1, bronze)
      hRibbon(innerA, innerB, -END_Z, END_Z, y1, bronze)
    }
    // 유리 · 반투명 띠: 열린 문 자리만 빼고
    const doorsZ = PLAZA_DOORS.map((d) => d.z).sort((p, q) => p - q)
    const runs: [number, number][] = []
    let from = -END_Z
    for (const dz of doorsZ) {
      runs.push([from, dz - VESTIBULE.doorW / 2])
      from = dz + VESTIBULE.doorW / 2
    }
    runs.push([from, END_Z])
    for (const [z0, z1] of runs) {
      if (z1 - z0 < 0.05) continue
      vRibbon(inner, z0, z1, 0.06, TRANSOM_Y - 0.06, glass)
      vRibbon(inner, z0, z1, FROST.y0, FROST.y1, frost)
    }
    void inInnerDoor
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
    // 두 줄 사이 화강암 바닥 (바깥 유리문 줄 ~ 안쪽 유리문 줄, 한 장)
    hRibbon(facadeX, inner, -END_Z, END_Z, 0.006, M(P.graniteLight, { roughness: 0.35, side: THREE.DoubleSide }))
    // 주보·주일신문 비치대
    const wood = M(P.hallWood, { roughness: 0.55 })
    const top = M(P.hallFrame, { roughness: 0.4, metalness: 0.2 })
    const paper = M(P.white, { roughness: 0.9 })
    const ink = M(P.carGrey, { roughness: 0.9 })
    const sign = new THREE.MeshBasicMaterial({ map: signTexture(['주보 · 주일신문', '비치대']) })
    for (const n of NEWS_STANDS) {
      // 유리문 줄과 나란히 (예전엔 기울기를 거꾸로 돌려 한쪽 끝이 유리를 뚫고 나왔다 — 사용자 요청으로 고침): 긴 쪽(z)이 유리 줄 방향을 따른다
      const x = newsStandX(n.z), ry = yaw(n.z)
      /** 비치대 긴 축을 따라 u 만큼 간 자리 (x, z) */
      const along = (u: number): [number, number] => [x + Math.sin(ry) * u, n.z + Math.cos(ry) * u]
      at(new THREE.Mesh(new THREE.BoxGeometry(NEWS_STAND.d, NEWS_STAND.h, n.len), wood), x, NEWS_STAND.h / 2, n.z, ry)
      at(new THREE.Mesh(new THREE.BoxGeometry(NEWS_STAND.d + 0.04, 0.04, n.len + 0.04), top), x, NEWS_STAND.h + 0.02, n.z, ry)
      const piles = Math.max(2, Math.round(n.len / 0.6))
      for (let i = 0; i < piles; i++) {
        const [px, pz] = along(-n.len / 2 + (n.len / piles) * (i + 0.5)), big = i === piles - 1
        const h = big ? 0.09 : 0.04
        at(new THREE.Mesh(new THREE.BoxGeometry(big ? 0.42 : 0.3, h, big ? 0.55 : 0.4), paper), px, NEWS_STAND.h + 0.04 + h / 2, pz, ry + 0.08 * (i % 2 ? 1 : -1))
        at(new THREE.Mesh(new THREE.BoxGeometry(big ? 0.3 : 0.2, 0.003, big ? 0.36 : 0.22), ink), px, NEWS_STAND.h + 0.04 + h + 0.002, pz, ry + 0.08 * (i % 2 ? 1 : -1))
      }
      // 파란 안내판 (세워 둔 아크릴 — 예전처럼 로비 쪽(동)을 보고, 기울기만 유리 줄에 맞춘다)
      at(new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.18), sign), x - 0.05 * Math.cos(ry), NEWS_STAND.h + 0.14, n.z + 0.05 * Math.sin(ry), Math.PI / 2 + ry)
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
