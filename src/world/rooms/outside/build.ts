/**
 * 교회 바깥 건축 — 지상주차장 · 넓은 돌계단 · 둥근 광장 · 사랑홀 로비 유리문 · 벽화 건물 · TORCH TRINITY 파란 유리 건물.
 * 배치는 layout.ts, 색은 palette.ts. 반복 물체는 InstancedMesh. 점광원 없음 (낮빛: 반구광 + 해).
 */
import * as THREE from 'three'
import { PALETTE as P, hex } from '../../palette'
import { FACADE, facadeX } from '../lobby/layout'
import {
  BARRIERS, BINS, BUSHES, BUS, CAR, CAR_ROWS, CURTAIN, DURANNO_HALL, ENTRY, FRONT_CARS, CONE_LINES, GLASS_TUNNEL, MURAL, MURAL_BUILDING, PARKING, PLAZA, PLAZA_Y, STAIRS, STONE_BUILDING,
} from './layout'

export interface OutsideScene {
  root: THREE.Group
  dispose(): void
}

type Item = { p: [number, number, number]; ry?: number; s?: [number, number, number] }
const deg = (d: number) => (d * Math.PI) / 180

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d')!, w, h)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

export function buildOutside(): OutsideScene {
  const S = new THREE.Group()
  S.name = 'outside'
  const own: THREE.Texture[] = []
  const tex = (w: number, h: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void) => {
    const t = canvasTex(w, h, draw)
    own.push(t)
    return t
  }

  const mc = new Map<string, THREE.MeshStandardMaterial>()
  const M = (c: string, o?: THREE.MeshStandardMaterialParameters) => {
    const k = c + (o ? JSON.stringify(o) : '')
    let m = mc.get(k)
    if (!m) mc.set(k, (m = new THREE.MeshStandardMaterial({ color: hex(c), roughness: 0.75, ...o })))
    return m
  }
  const basic = (o: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial(o)
  const add = <O extends THREE.Object3D>(o: O) => (S.add(o), o)
  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0, ry = 0) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.rotation.y = ry
    return add(m)
  }
  const box = (w: number, h: number, d: number, mat: THREE.Material | THREE.Material[], x: number, y: number, z: number, ry = 0) =>
    mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, ry)
  const plane = (w: number, h: number, mat: THREE.Material, x: number, y: number, z: number, ry = 0) =>
    mesh(new THREE.PlaneGeometry(w, h), mat, x, y, z, ry)
  const o3 = new THREE.Object3D()
  const instanced = (geo: THREE.BufferGeometry, mat: THREE.Material, items: Item[]) => {
    const im = new THREE.InstancedMesh(geo, mat, items.length)
    items.forEach(({ p, ry = 0, s = [1, 1, 1] }, i) => {
      o3.position.set(...p)
      o3.rotation.set(0, ry, 0)
      o3.scale.set(...s)
      o3.updateMatrix()
      im.setMatrixAt(i, o3.matrix)
    })
    im.frustumCulled = false
    return add(im)
  }
  /** 광장 원 둘레 세운 곡면 (각도 a0→a1 도, 높이 y0..y1), 광장 안쪽을 본다. u 반복 uLen m */
  const arcWall = (r: number, a0: number, a1: number, y0: number, y1: number, mat: THREE.Material, uLen = 4) => {
    const n = Math.max(6, Math.ceil(Math.abs(a1 - a0) / 3))
    const pos: number[] = [], uv: number[] = [], idx: number[] = []
    for (let i = 0; i <= n; i++) {
      const a = deg(a0 + ((a1 - a0) * i) / n)
      const x = PLAZA.cx + r * Math.cos(a), z = PLAZA.cz + r * Math.sin(a)
      const u = (r * deg(Math.abs(a1 - a0)) * i) / n / uLen
      pos.push(x, y0, z, x, y1, z)
      uv.push(u, 0, u, 1)
      if (i > 0) {
        const k = (i - 1) * 2
        idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.setIndex(idx)
    g.computeVertexNormals()
    return add(new THREE.Mesh(g, mat))
  }

  // ===== 배경: 하늘 그라데이션 돔 · 겹겹 산 · 숲 · 구름 · 먼 땅 (카메라 far 140 안쪽) =====
  const CX = -37, CZ = 28
  {
    const skyTex = tex(8, 256, (g, W, H) => {
      const gr = g.createLinearGradient(0, 0, 0, H)
      gr.addColorStop(0, P.skyZenith)
      gr.addColorStop(0.55, P.daySky)
      gr.addColorStop(1, P.skyHorizon)
      g.fillStyle = gr
      g.fillRect(0, 0, W, H)
    })
    skyTex.wrapS = skyTex.wrapT = THREE.ClampToEdgeWrapping
    const dome = new THREE.Mesh(new THREE.SphereGeometry(128, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), basic({ map: skyTex, side: THREE.BackSide, fog: false }))
    dome.position.set(CX, -6, CZ)
    add(dome)
    // 해 둘레 은은한 빛
    const sunTex = tex(128, 128, (g, W, H) => {
      const gr = g.createRadialGradient(W / 2, H / 2, 2, W / 2, H / 2, W / 2)
      gr.addColorStop(0, 'rgba(255,250,230,1)')
      gr.addColorStop(0.25, 'rgba(255,240,200,0.55)')
      gr.addColorStop(1, 'rgba(255,240,200,0)')
      g.fillStyle = gr
      g.fillRect(0, 0, W, H)
    })
    const sun = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), basic({ map: sunTex, transparent: true, depthWrite: false, fog: false }))
    sun.position.set(CX - 95, 70, CZ + 45)
    sun.lookAt(CX, 10, CZ)
    add(sun)
    // 구름: 납작한 흰 공 무리
    const puffs: Item[] = []
    const rnd = (() => { let t = 7; return () => ((t = (t * 9301 + 49297) % 233280) / 233280) })()
    for (let c = 0; c < 9; c++) {
      const a = (c / 9) * Math.PI * 2 + rnd() * 0.4
      const r = 70 + rnd() * 35
      const x = CX + Math.cos(a) * r, z = CZ + Math.sin(a) * r, y = 48 + rnd() * 22
      for (let k = 0; k < 5; k++) puffs.push({ p: [x + (k - 2) * 4.5 + rnd() * 2, y + rnd() * 2, z + (rnd() - 0.5) * 5], s: [5 + rnd() * 3, 2.2 + rnd(), 4 + rnd() * 2] })
    }
    instanced(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: hex(P.cloud), transparent: true, opacity: 0.85, fog: false }), puffs)
    // 먼 땅
    const g = new THREE.PlaneGeometry(320, 320)
    g.rotateX(-Math.PI / 2)
    mesh(g, M(P.hillMid, { roughness: 1 }), CX, -0.06, CZ)
    // 겹겹 산 (둘레 원통 띠, 위 가장자리가 능선)
    const ridge = (seed: number, peaks: number) => tex(1024, 256, (g2, W, H) => {
      g2.clearRect(0, 0, W, H)
      let t = seed
      const r2 = () => ((t = (t * 9301 + 49297) % 233280) / 233280)
      g2.fillStyle = P.white
      g2.beginPath()
      g2.moveTo(0, H)
      const n = 64
      const hs = Array.from({ length: peaks }, () => 0.25 + r2() * 0.6)
      for (let i = 0; i <= n; i++) {
        const u = i / n
        const f = u * peaks
        const i0 = Math.floor(f) % peaks, i1 = (i0 + 1) % peaks
        const k = f - Math.floor(f)
        const h = hs[i0] * (1 - (1 - Math.cos(k * Math.PI)) / 2) + hs[i1] * ((1 - Math.cos(k * Math.PI)) / 2)
        g2.lineTo(u * W, H - h * H)
      }
      g2.lineTo(W, H)
      g2.closePath()
      g2.fill()
    })
    for (const [r, h, color, seed, peaks] of [[118, 46, P.hillFar, 3, 9], [104, 32, P.hillMid, 11, 13], [92, 20, P.hillNear, 29, 17]] as const) {
      const t = ridge(seed, peaks)
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(r, r, h, 96, 1, true),
        new THREE.MeshBasicMaterial({ color: hex(color), alphaMap: t, transparent: true, side: THREE.BackSide, depthWrite: false, fog: false }),
      )
      band.position.set(CX, h / 2 - 1, CZ)
      band.renderOrder = -1
      add(band)
    }
  }

  // ===== 숲: 둘레 나무 (초록 · 가을 주황 · 금빛 · 붉은) =====
  {
    let t = 42
    const r = () => ((t = (t * 9301 + 49297) % 233280) / 233280)
    const spots: [number, number][] = []
    const scatter = (x0: number, x1: number, z0: number, z1: number, n: number) => {
      for (let i = 0; i < n; i++) spots.push([x0 + r() * (x1 - x0), z0 + r() * (z1 - z0)])
    }
    scatter(-90, 12, 96, 112, 70) // 주차장 남쪽 너머
    scatter(-110, -82, -30, 100, 60) // 서쪽 언덕
    scatter(-90, 10, -62, -36, 60) // 광장 북쪽 건물 너머
    scatter(42, 52, -40, 100, 40) // 동쪽 (사랑홀 건물 너머)
    scatter(-80, -60, 42, 92, 0)
    // 주차장 서쪽 가장자리 화단 나무 한 줄
    for (let z = 46; z <= 86; z += 5) spots.push([-80.5, z])
    const trunks: Item[] = [], crowns = new Map<string, Item[]>()
    const colors = [P.treeGreen, P.treeGreen, P.treeAutumn, P.treeGold, P.treeRed, P.leafGreen]
    for (const [x, z] of spots) {
      const s = 0.8 + r() * 0.9
      trunks.push({ p: [x, 0, z], s: [s, s, s] })
      const c = colors[Math.floor(r() * colors.length)]
      const list = crowns.get(c) ?? []
      list.push({ p: [x, 3.6 * s, z], s: [2.3 * s, 2.6 * s, 2.3 * s] })
      list.push({ p: [x + 0.9 * s, 2.9 * s, z + 0.4 * s], s: [1.6 * s, 1.7 * s, 1.6 * s] })
      crowns.set(c, list)
    }
    instanced(new THREE.CylinderGeometry(0.16, 0.24, 2.6, 6).translate(0, 1.3, 0), M(P.woodDeep, { roughness: 0.9 }), trunks)
    const crownGeo = new THREE.IcosahedronGeometry(1, 1)
    for (const [c, items] of crowns) instanced(crownGeo.clone(), M(c, { roughness: 0.85, flatShading: true }), items)
    crownGeo.dispose()
  }

  // ===== 지상주차장: 부채꼴 돌바닥 + 라바콘 + 차 + 노란 승합차 =====
  {
    const cobble = tex(256, 256, (g, W, H) => {
      g.fillStyle = P.cobble
      g.fillRect(0, 0, W, H)
      g.strokeStyle = P.cobbleLine
      g.lineWidth = 2
      // 부채꼴 (반원 비늘) 무늬
      const R = 64
      for (let row = -1; row < 5; row++)
        for (let col = -1; col < 5; col++) {
          const cx = col * R + (row % 2 ? R / 2 : 0), cy = row * (R / 2)
          for (let k = 1; k <= 4; k++) {
            g.beginPath()
            g.arc(cx, cy, (R / 2) * (k / 4), 0, Math.PI)
            g.stroke()
          }
        }
    })
    cobble.repeat.set((PARKING.x1 - PARKING.x0) / 4, (PARKING.z1 - PARKING.z0 + 10) / 4)
    const g = new THREE.PlaneGeometry(PARKING.x1 - PARKING.x0 + 6, PARKING.z1 - PARKING.z0 + 10)
    g.rotateX(-Math.PI / 2)
    mesh(g, new THREE.MeshStandardMaterial({ map: cobble, roughness: 0.9 }), (PARKING.x0 + PARKING.x1) / 2, 0, (PARKING.z0 + PARKING.z1) / 2 + 2)
    // 라바콘
    const cones: Item[] = []
    for (const [[ax, az], [bx, bz], n] of CONE_LINES)
      for (let i = 0; i < n; i++) cones.push({ p: [ax + ((bx - ax) * i) / (n - 1), 0, az + ((bz - az) * i) / (n - 1)] })
    instanced(new THREE.ConeGeometry(0.22, 0.75, 12).translate(0, 0.375, 0), M(P.coneBlack, { roughness: 0.6 }), cones)
    instanced(new THREE.CylinderGeometry(0.15, 0.17, 0.1, 12).translate(0, 0.42, 0), M(P.white, { roughness: 0.5 }), cones)
    // 차 (몸통 + 유리 지붕)
    const cars: Item[] = []
    // 흰·검정·은색이 많고 사이사이 빨강·남색·하늘·회색·베이지·초록·버건디·주황·민트
    const tint: string[] = [
      P.white, P.carSilver, P.steelDark, P.carRed, P.white, P.carNavy, P.carSky, P.carGrey, P.white, P.carBeige,
      P.steelDark, P.carGreen, P.carBurgundy, P.carSilver, P.carOrange, P.carMint,
    ]
    const byColor = new Map<string, Item[]>()
    CAR_ROWS.forEach((r, ri) => {
      for (let x = r.x0, k = 0; x <= r.x1 + 1e-6; x += CAR.gap, k++) {
        if ((k + ri) % 5 === 3) continue // 빈 자리
        const it: Item = { p: [x, 0, r.z] }
        cars.push(it)
        const c = tint[(k * 7 + ri * 5 + Math.floor(k / 3)) % tint.length]
        byColor.set(c, [...(byColor.get(c) ?? []), it])
      }
    })
    for (const [c, items] of byColor)
      instanced(new THREE.BoxGeometry(CAR.w, 0.8, CAR.l).translate(0, 0.65, 0), M(c, { metalness: 0.4, roughness: 0.35 }), items)
    instanced(new THREE.BoxGeometry(CAR.w - 0.25, 0.55, CAR.l * 0.5).translate(0, 1.3, -0.1), M(P.curtainGlass, { metalness: 0.5, roughness: 0.2 }), cars)
    instanced(new THREE.CylinderGeometry(0.33, 0.33, CAR.w + 0.05, 12).rotateZ(Math.PI / 2).translate(0, 0.33, CAR.l * 0.32), M(P.coneBlack), cars)
    instanced(new THREE.CylinderGeometry(0.33, 0.33, CAR.w + 0.05, 12).rotateZ(Math.PI / 2).translate(0, 0.33, -CAR.l * 0.32), M(P.coneBlack), cars)
    // 노란 승합차
    box(BUS.w, 2.1, BUS.l, M(P.busYellow, { roughness: 0.5 }), BUS.x, 1.35, BUS.z)
    box(BUS.w + 0.02, 0.7, BUS.l * 0.8, M(P.curtainGlass, { metalness: 0.4, roughness: 0.2 }), BUS.x, 1.9, BUS.z - 0.3)
  }

  // ===== 광장: 돌 바닥 원 (높이 PLAZA_Y) + 빨간 곡선 띠 + 남쪽 옹벽 =====
  {
    const stone = tex(256, 256, (g, W, H) => {
      g.fillStyle = P.graniteLight
      g.fillRect(0, 0, W, H)
      g.strokeStyle = P.cobbleLine
      g.lineWidth = 2
      for (let i = 0; i <= 4; i++) {
        g.beginPath(); g.moveTo(0, (i * H) / 4); g.lineTo(W, (i * H) / 4); g.stroke()
        g.beginPath(); g.moveTo((i * W) / 4, 0); g.lineTo((i * W) / 4, H); g.stroke()
      }
    })
    stone.repeat.set(16, 16)
    const disc = new THREE.Mesh(new THREE.CircleGeometry(PLAZA.r, 96), new THREE.MeshStandardMaterial({ map: stone, roughness: 0.7 }))
    disc.rotation.x = -Math.PI / 2
    disc.position.set(PLAZA.cx, PLAZA_Y, PLAZA.cz)
    add(disc)
    const red = M(P.rope, { roughness: 0.55 })
    for (const r of [PLAZA.r - 3.2, PLAZA.r - 9, 3.5]) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.35, r, 128), red)
      ring.rotation.x = -Math.PI / 2
      ring.position.set(PLAZA.cx, PLAZA_Y + 0.01, PLAZA.cz)
      add(ring)
    }
    // 광장 아래 (주차장에서 보이는 남쪽 옹벽)
    arcWall(PLAZA.r, 40, 140, 0, PLAZA_Y, M(P.facadeStone, { roughness: 0.8, side: THREE.DoubleSide }), 2)
  }

  // ===== 넓은 돌계단 (광장 ↔ 주차장) + 스테인리스 난간 3줄 + 옆 돌벽 =====
  {
    const { x0, x1, z0, z1, steps } = STAIRS
    const run = (z1 - z0) / steps, rise = PLAZA_Y / steps
    const items: Item[] = []
    for (let i = 0; i < steps; i++) {
      const top = PLAZA_Y - i * rise
      items.push({ p: [(x0 + x1) / 2, top / 2, z0 + run * (i + 0.5)], s: [1, top, 1] })
    }
    instanced(new THREE.BoxGeometry(x1 - x0, 1, run + 0.01), M(P.graniteLight, { roughness: 0.6 }), items)
    // 계단 위 광장 쪽 단 (원 가장자리와 계단 위끝 사이)
    box(x1 - x0, PLAZA_Y, 4, M(P.graniteLight, { roughness: 0.6 }), (x0 + x1) / 2, PLAZA_Y / 2, z0 - 2)
    const steel = M(P.steel, { metalness: 0.8, roughness: 0.25 })
    for (const x of [x0 + 0.3, (x0 + x1) / 2 - 4, (x0 + x1) / 2 + 4, x1 - 0.3]) {
      const a = new THREE.Vector3(x, PLAZA_Y + 0.95, z0 - 0.5), b = new THREE.Vector3(x, 0.95, z1 + 0.3)
      const len = a.distanceTo(b)
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, len, 8), steel)
      rail.position.copy(a).add(b).multiplyScalar(0.5)
      rail.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())
      add(rail)
      for (let k = 0; k <= 4; k++) {
        const z = z0 + ((z1 - z0) * k) / 4
        const y = PLAZA_Y * (1 - k / 4)
        box(0.05, 0.95, 0.05, steel, x, y + 0.475, z)
      }
    }
    // 옆 돌 옹벽 (동쪽)
    const wallM = M(P.facadeStone, { roughness: 0.8 })
    for (let i = 0; i < 8; i++) {
      const z = z0 + ((z1 - z0) * (i + 0.5)) / 8
      const h = PLAZA_Y * (1 - (i + 0.5) / 8) + 0.6
      box(0.5, h, (z1 - z0) / 8 + 0.01, wallM, x1 + 0.25, h / 2, z)
    }
  }

  // ===== 계단 왼쪽 파란 유리 지붕 (기울어진 반원통) =====
  {
    const { x, z0, z1, r } = GLASS_TUNNEL
    const len = Math.hypot(z1 - z0, PLAZA_Y)
    const g = new THREE.CylinderGeometry(r, r, len, 24, 1, true, 0, Math.PI)
    g.rotateZ(Math.PI / 2)
    g.rotateY(Math.PI / 2)
    const m = mesh(g, new THREE.MeshStandardMaterial({ color: hex(P.glassBlue), transparent: true, opacity: 0.55, metalness: 0.4, roughness: 0.15, side: THREE.DoubleSide }), x, PLAZA_Y / 2 + 0.6, (z0 + z1) / 2)
    m.rotation.x = Math.atan2(PLAZA_Y, z1 - z0)
    const steel = M(P.steel, { metalness: 0.7, roughness: 0.3 })
    for (let k = 0; k <= 6; k++) {
      const t = k / 6
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.04, 6, 24, Math.PI), steel)
      ring.rotation.y = Math.PI / 2
      ring.position.set(x, PLAZA_Y * (1 - t) + 0.6, z0 + (z1 - z0) * t)
      add(ring)
    }
    box(r * 2 + 0.4, 0.8, z1 - z0, M(P.graniteLight), x, 0.4, (z0 + z1) / 2)
  }

  // ===== 돌 외벽 질감 (큰 사각 돌판 + 갈색 띠) =====
  const stoneFacade = (w: number, h: number) => {
    const t = tex(256, 256, (g, W, H) => {
      g.fillStyle = P.facadeStone
      g.fillRect(0, 0, W, H)
      g.strokeStyle = P.graniteLight
      g.lineWidth = 3
      for (let i = 0; i <= 2; i++) {
        g.beginPath(); g.moveTo(0, (i * H) / 2); g.lineTo(W, (i * H) / 2); g.stroke()
        g.beginPath(); g.moveTo((i * W) / 2, 0); g.lineTo((i * W) / 2, H); g.stroke()
      }
    })
    t.repeat.set(w / 2.4, h / 2.4)
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, side: THREE.DoubleSide })
  }

  // ===== 주차장 동쪽 사랑홀 건물 + 큰 벽화 (예수님과 양) =====
  {
    const b = MURAL_BUILDING
    const w = b.x1 - b.x0, d = b.z1 - b.z0
    box(w, b.h, d, [stoneFacade(d, b.h), stoneFacade(d, b.h), M(P.graniteLight), M(P.graniteLight), stoneFacade(w, b.h), stoneFacade(w, b.h)], (b.x0 + b.x1) / 2, b.h / 2, (b.z0 + b.z1) / 2)
    // 갈색 띠 두 줄
    for (const y of [4.2, b.h - 2]) box(0.1, 0.6, d, M(P.facadeBand), b.x0 - 0.04, y, (b.z0 + b.z1) / 2)
    // 벽화
    const mural = tex(512, 512, (g, W, H) => {
      g.fillStyle = P.muralSky
      g.fillRect(0, 0, W, H)
      g.fillStyle = P.muralHill
      g.beginPath(); g.moveTo(0, H * 0.45); g.quadraticCurveTo(W * 0.5, H * 0.3, W, H * 0.5); g.lineTo(W, H); g.lineTo(0, H); g.fill()
      g.fillStyle = P.leafGreen
      g.beginPath(); g.moveTo(0, H * 0.7); g.quadraticCurveTo(W * 0.4, H * 0.55, W, H * 0.75); g.lineTo(W, H); g.lineTo(0, H); g.fill()
      // 냇물
      g.fillStyle = P.glass
      g.beginPath(); g.moveTo(0, H * 0.62); g.quadraticCurveTo(W * 0.2, H * 0.58, W * 0.35, H * 0.66); g.lineTo(W * 0.3, H * 0.7); g.quadraticCurveTo(W * 0.15, H * 0.64, 0, H * 0.68); g.fill()
      // 예수님 (흰 옷 + 파란 겉옷 + 빛 둥근 테)
      const cx = W * 0.4
      g.fillStyle = P.light
      g.beginPath(); g.arc(cx, H * 0.17, W * 0.055, 0, Math.PI * 2); g.fill()
      g.fillStyle = P.muralWool
      g.fillRect(cx - W * 0.06, H * 0.22, W * 0.12, H * 0.5)
      g.fillStyle = P.muralRobe
      g.beginPath(); g.moveTo(cx - W * 0.1, H * 0.24); g.lineTo(cx - W * 0.02, H * 0.22); g.lineTo(cx - W * 0.04, H * 0.72); g.lineTo(cx - W * 0.13, H * 0.72); g.fill()
      g.fillStyle = P.rope
      g.fillRect(cx - W * 0.06, H * 0.36, W * 0.12, H * 0.012)
      g.fillStyle = P.cream
      g.beginPath(); g.arc(cx, H * 0.17, W * 0.035, 0, Math.PI * 2); g.fill()
      g.fillStyle = P.dark
      g.beginPath(); g.arc(cx, H * 0.15, W * 0.036, Math.PI, 0); g.fill()
      // 지팡이
      g.strokeStyle = P.woodDeep
      g.lineWidth = 5
      g.beginPath(); g.moveTo(cx + W * 0.11, H * 0.2); g.lineTo(cx + W * 0.11, H * 0.72); g.stroke()
      // 양 떼
      g.fillStyle = P.muralWool
      const sheep = [[0.6, 0.5], [0.68, 0.46], [0.76, 0.52], [0.62, 0.6], [0.72, 0.62], [0.82, 0.58], [0.55, 0.68], [0.9, 0.48]]
      for (const [sx, sy] of sheep) {
        g.beginPath(); g.ellipse(W * sx, H * sy, W * 0.045, H * 0.025, 0, 0, Math.PI * 2); g.fill()
        g.beginPath(); g.arc(W * sx - W * 0.045, H * sy - H * 0.01, W * 0.015, 0, Math.PI * 2); g.fill()
      }
      // 아래 글 판
      g.fillStyle = P.dark
      g.fillRect(W * 0.3, H * 0.8, W * 0.4, H * 0.06)
    })
    const mw = MURAL.z1 - MURAL.z0, mh = MURAL.y1 - MURAL.y0
    plane(mw, mh, new THREE.MeshStandardMaterial({ map: mural, roughness: 0.8 }), b.x0 - 0.06, MURAL.y0 + mh / 2, (MURAL.z0 + MURAL.z1) / 2, -Math.PI / 2)
  }

  // ===== 두란노홀 복도로 들어가는 2층 돌 건물 (사진 IMG_7056) =====
  {
    const b = DURANNO_HALL
    const w = b.x1 - b.x0, d = b.z1 - b.z0
    const fx = b.x0 - 0.02 // 서쪽 면 (주차장 쪽)
    box(w, b.h, d, stoneFacade(Math.max(w, d), b.h), (b.x0 + b.x1) / 2, b.h / 2, (b.z0 + b.z1) / 2)
    // 갈색 띠 (커튼월 양옆)
    for (const [z0, z1] of [[b.z0, CURTAIN.z0 - 0.3], [CURTAIN.z1 + 0.3, b.z1]]) box(0.1, 0.45, z1 - z0, M(P.facadeBand), fx - 0.03, 5.4, (z0 + z1) / 2)
    // 가운데 큰 파란 유리 커튼월 (격자) + 아래 짙은 유리 출입문 줄
    const grid = tex(256, 256, (g, W, H) => {
      g.fillStyle = P.glassBlue
      g.fillRect(0, 0, W, H)
      g.fillStyle = P.muralSky
      g.globalAlpha = 0.35
      g.fillRect(0, 0, W, H * 0.45)
      g.globalAlpha = 1
      g.strokeStyle = P.curtainGlass
      g.lineWidth = 6
      for (let i = 0; i <= 4; i++) {
        g.beginPath(); g.moveTo((i * W) / 4, 0); g.lineTo((i * W) / 4, H); g.stroke()
        g.beginPath(); g.moveTo(0, (i * H) / 4); g.lineTo(W, (i * H) / 4); g.stroke()
      }
    })
    const cw = CURTAIN.z1 - CURTAIN.z0, ch = CURTAIN.y1 - CURTAIN.y0
    grid.repeat.set(cw / 4, ch / 4)
    plane(cw, ch - 3.2, new THREE.MeshStandardMaterial({ map: grid, metalness: 0.5, roughness: 0.15 }), fx - 0.04, CURTAIN.y0 + 3.2 + (ch - 3.2) / 2, (CURTAIN.z0 + CURTAIN.z1) / 2, -Math.PI / 2)
    // 아래층: 짙은 유리 출입문 줄 (커튼월보다 왼쪽으로 조금 더)
    const lowZ0 = CURTAIN.z0 - 3.5
    const dark = new THREE.MeshStandardMaterial({ color: hex(P.curtainGlass), metalness: 0.5, roughness: 0.15 })
    plane(CURTAIN.z1 - lowZ0, 3.4, dark, fx - 0.04, 1.7, (lowZ0 + CURTAIN.z1) / 2, -Math.PI / 2)
    const frame = M(P.steelDark, { roughness: 0.5 })
    for (let z = lowZ0; z <= CURTAIN.z1 + 1e-6; z += 1.6) box(0.08, 3.4, 0.08, frame, fx - 0.06, 1.7, z)
    box(0.1, 0.1, CURTAIN.z1 - lowZ0, frame, fx - 0.06, 3.4, (lowZ0 + CURTAIN.z1) / 2)
    // 출입문: 유리 양문 + 노란빛 차양 + 파란 간판
    const glassDoor = new THREE.MeshStandardMaterial({ color: hex(P.glass), transparent: true, opacity: 0.5, metalness: 0.3, roughness: 0.1 })
    plane(ENTRY.w, 2.6, glassDoor, fx - 0.1, 1.3, ENTRY.z, -Math.PI / 2)
    for (const dz of [-0.12, 0.12]) box(0.06, 0.9, 0.06, M(P.steel, { metalness: 0.7, roughness: 0.3 }), fx - 0.2, 1.1, ENTRY.z + dz)
    box(1.6, 0.18, 3.6, M(P.flyerYellow, { roughness: 0.6 }), fx - 0.8, 3.15, ENTRY.z - 0.4)
    box(1.6, 0.35, 0.06, M(P.flyerYellow, { roughness: 0.6 }), fx - 0.8, 3.0, ENTRY.z - 0.4 + 1.8)
    const blueSign = tex(512, 96, (g, W, H) => {
      g.fillStyle = P.carNavy
      g.fillRect(0, 0, W, H)
      g.fillStyle = P.white
      g.font = `600 ${H * 0.55}px sans-serif`
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText('두란노홀', W / 2, H / 2)
    })
    plane(3.2, 0.55, basic({ map: blueSign }), fx - 0.08, 3.65, ENTRY.z + 2.4, -Math.PI / 2)
    // 둥근 안내판 (기둥 위 동그라미)
    box(0.06, 2.2, 0.06, frame, fx - 1.2, 1.1, ENTRY.z + 4.6)
    const disc = mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.06, 24), M(P.dark, { roughness: 0.5 }), fx - 1.2, 2.4, ENTRY.z + 4.6)
    disc.rotation.z = Math.PI / 2
    // 위층 왼쪽 작은 창
    plane(2.2, 1.6, new THREE.MeshStandardMaterial({ color: hex(P.glassBlue), metalness: 0.5, roughness: 0.15 }), fx - 0.04, 7.2, b.z0 + 4, -Math.PI / 2)
    // 오른쪽 큰 현수막 (글자 위주)
    const banner = tex(256, 384, (g, W, H) => {
      const gr = g.createLinearGradient(0, 0, 0, H)
      gr.addColorStop(0, P.carNavy)
      gr.addColorStop(1, P.dark)
      g.fillStyle = gr
      g.fillRect(0, 0, W, H)
      g.fillStyle = P.cream
      g.font = `700 ${W * 0.2}px sans-serif`
      g.textAlign = 'center'
      g.fillText('힐링보이스', W / 2, H * 0.62)
      g.font = `400 ${W * 0.07}px sans-serif`
      g.fillText('찬양 콘서트', W / 2, H * 0.72)
      g.fillStyle = P.muralWool
      g.globalAlpha = 0.25
      for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(W * (0.18 + i * 0.13), H * 0.3, W * 0.07, 0, Math.PI * 2); g.fill() }
    })
    plane(4.6, 6.8, basic({ map: banner }), fx - 0.06, 6.2, CURTAIN.z1 + 4.2, -Math.PI / 2)
    // 분리수거함 · 노란 차단벽 · 관목 · CCTV
    instanced(new THREE.BoxGeometry(0.9, 1.2, 1.0).translate(0, 0.6, 0), M(P.flyerBlue, { roughness: 0.6 }), BINS.map(([x, z]) => ({ p: [x, 0, z] })))
    instanced(new THREE.BoxGeometry(0.6, 0.8, 1.5).translate(0, 0.4, 0), M(P.safetyYellow, { roughness: 0.6 }), BARRIERS.map(([x, z]) => ({ p: [x, 0, z] })))
    instanced(new THREE.IcosahedronGeometry(1, 1), M(P.treeGreen, { roughness: 0.85, flatShading: true }), BUSHES.map(([x, z]) => ({ p: [x, 1.0, z], s: [1.4, 1.2, 1.4] })))
    box(0.3, 0.2, 0.4, M(P.white), fx - 0.2, b.h - 0.6, b.z1 - 3)
    // 건물 앞에 세운 차 (건물을 본다)
    const tints = [P.white, P.white, P.steelDark, P.white]
    FRONT_CARS.forEach(([x, z], i) => {
      const g = new THREE.Group()
      g.position.set(x, 0, z)
      g.rotation.y = Math.PI / 2
      const body = new THREE.Mesh(new THREE.BoxGeometry(CAR.w, 0.8, CAR.l).translate(0, 0.65, 0), M(tints[i % tints.length], { metalness: 0.4, roughness: 0.35 }))
      const cab = new THREE.Mesh(new THREE.BoxGeometry(CAR.w - 0.25, 0.55, CAR.l * 0.5).translate(0, 1.3, -0.1), M(P.curtainGlass, { metalness: 0.5, roughness: 0.2 }))
      g.add(body, cab)
      add(g)
    })
  }

  // ===== 계단 위 왼쪽 돌 건물 (파란 세로창 + 노란 현수막) =====
  {
    const b = STONE_BUILDING
    const w = b.x1 - b.x0, d = b.z1 - b.z0
    box(w, b.h, d, stoneFacade(Math.max(w, d), b.h), (b.x0 + b.x1) / 2, b.h / 2, (b.z0 + b.z1) / 2)
    box(w + 0.1, 0.5, 0.1, M(P.facadeBand), (b.x0 + b.x1) / 2, 6, b.z1 + 0.04)
    for (const dx of [-3.2, -1.6, 0]) box(1.2, 8, 0.12, M(P.glassBlue, { metalness: 0.5, roughness: 0.2 }), b.x1 - 6 + dx, 8, b.z1 + 0.05)
    plane(2.6, 7, M(P.flyerYellow, { roughness: 0.7 }), b.x1 - 1.6, 9, b.z1 + 0.12)
  }

  // ===== 광장 둘레 건물 =====
  {
    // 동쪽: 사랑홀 로비 유리문 줄 (청동틀, 위 청동 캐노피) — 로비의 유리문과 같은 원 호
    const half = (Math.asin(18 / FACADE.r) * 180) / Math.PI
    const glass = new THREE.MeshStandardMaterial({ color: hex(P.glass), transparent: true, opacity: 0.35, metalness: 0.3, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false })
    arcWall(PLAZA.r, -half, half, PLAZA_Y, PLAZA_Y + 11.6, glass, 2.4)
    // 유리 너머 로비 안 (따뜻한 나무 판넬 빛)
    arcWall(PLAZA.r + 2.5, -half - 2, half + 2, PLAZA_Y, PLAZA_Y + 11.6, M(P.woodLight, { roughness: 0.7, side: THREE.DoubleSide }), 4)
    const bronze = M(P.bronze, { metalness: 0.55, roughness: 0.38 })
    const posts: Item[] = []
    for (let i = 0; i <= 15; i++) {
      const z = -18 + (36 * i) / 15
      posts.push({ p: [facadeX(z) - 0.05, PLAZA_Y + 5.8, z] })
    }
    instanced(new THREE.BoxGeometry(0.16, 11.6, 0.16), bronze, posts)
    for (const y of [PLAZA_Y + 3.2, PLAZA_Y + 0.06]) {
      const pts = Array.from({ length: 41 }, (_, i) => {
        const z = -18 + (36 * i) / 40
        return new THREE.Vector3(facadeX(z) - 0.05, y, z)
      })
      add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.1, 4), bronze))
    }
    // 캐노피 (광장 쪽 2.6m) + 기독교선교횃불재단 글자
    const k = 1 - 2.6 / FACADE.r
    const can: number[] = [], ci: number[] = []
    for (let i = 0; i <= 40; i++) {
      const z = -18 + (36 * i) / 40
      const x = facadeX(z)
      can.push(x, PLAZA_Y + 3.75, z, FACADE.cx + (x - FACADE.cx) * k, PLAZA_Y + 3.75, z * k)
      if (i > 0) {
        const j = (i - 1) * 2
        ci.push(j, j + 1, j + 2, j + 1, j + 3, j + 2)
      }
    }
    const cg = new THREE.BufferGeometry()
    cg.setAttribute('position', new THREE.Float32BufferAttribute(can, 3))
    cg.setIndex(ci)
    cg.computeVertexNormals()
    add(new THREE.Mesh(cg, M(P.bronze, { metalness: 0.5, roughness: 0.45, side: THREE.DoubleSide })))
    arcWall(PLAZA.r - 2.6, -half, half, PLAZA_Y + 3.75, PLAZA_Y + 4.45, M(P.bronze, { metalness: 0.5, roughness: 0.4, side: THREE.DoubleSide }), 2)
    const sign = tex(1024, 128, (g, W, H) => {
      g.fillStyle = P.bronze
      g.fillRect(0, 0, W, H)
      g.fillStyle = P.dark
      g.font = `600 ${H * 0.55}px sans-serif`
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText('기독교선교횃불재단', W / 2, H / 2)
    })
    plane(7, 0.6, basic({ map: sign }), facadeX(0) - 2.66, PLAZA_Y + 4.1, 0, -Math.PI / 2)
    // 로비 뒤 사랑홀 건물 덩어리
    box(46, 22, 52, stoneFacade(52, 22), 32, 11, 0)
    // 남동 (로비와 계단 사이): 돌벽
    arcWall(PLAZA.r, half, 64, PLAZA_Y, PLAZA_Y + 16, stoneFacade(10, 16), 2.4)
    // 서쪽: TORCH TRINITY 둥근 파란 유리 건물
    const blue = new THREE.MeshStandardMaterial({ color: hex(P.glassBlue), metalness: 0.6, roughness: 0.15, side: THREE.DoubleSide })
    arcWall(PLAZA.r + 0.5, 118, 245, PLAZA_Y, PLAZA_Y + 24, blue, 3)
    for (let a = 120; a <= 243; a += 6) {
      const x = PLAZA.cx + (PLAZA.r + 0.4) * Math.cos(deg(a)), z = PLAZA.cz + (PLAZA.r + 0.4) * Math.sin(deg(a))
      box(0.2, 24, 0.2, M(P.facadeStone), x, PLAZA_Y + 12, z)
    }
    for (const y of [PLAZA_Y + 4, PLAZA_Y + 10, PLAZA_Y + 16, PLAZA_Y + 22]) arcWall(PLAZA.r + 0.3, 118, 245, y, y + 0.3, M(P.facadeStone, { side: THREE.DoubleSide }), 3)
    const torch = tex(1024, 160, (g, W, H) => {
      g.clearRect(0, 0, W, H)
      g.fillStyle = P.white
      g.font = `700 ${H * 0.6}px serif`
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText('TORCH TRINITY', W / 2, H / 2)
    })
    plane(11, 1.7, basic({ map: torch, transparent: true }), PLAZA.cx - PLAZA.r + 0.2, PLAZA_Y + 20, 0, Math.PI / 2)
    // 북쪽: 돌 + 유리 곡면 건물
    arcWall(PLAZA.r + 0.5, 245, 360 - half, PLAZA_Y, PLAZA_Y + 20, stoneFacade(30, 20), 2.4)
    arcWall(PLAZA.r + 0.3, 265, 300, PLAZA_Y + 2, PLAZA_Y + 18, blue, 3)
    // 남쪽 계단 서쪽 (계단과 돌 건물 사이) 낮은 돌벽
    arcWall(PLAZA.r, 112, 118, PLAZA_Y - 0.5, PLAZA_Y + 1.2, M(P.facadeStone, { side: THREE.DoubleSide }), 2)
  }

  return {
    root: S,
    dispose() {
      S.traverse((o) => {
        const m = o as THREE.Mesh
        if (m.geometry) m.geometry.dispose()
        if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose())
        if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose()
      })
      own.forEach((t) => t.dispose())
    },
  }
}
