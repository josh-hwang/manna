/**
 * 교회 바깥 건축 — 지상주차장 · 넓은 돌계단 · 둥근 광장 · 사랑홀 로비 유리문 · 벽화 건물 · TORCH TRINITY 파란 유리 건물.
 * 배치는 layout.ts, 색은 palette.ts. 반복 물체는 InstancedMesh. 점광원 없음 (낮빛: 반구광 + 해).
 */
import * as THREE from 'three'
import { PALETTE as P, hex } from '../../palette'
import { PLAZA_FACADE as FACADE, PLAZA_DOORS, plazaFacadeX as facadeX } from '../lobby/layout'
import {
  ANNEX_T, BUILDING_JOIN, BARRIERS, BINS, BOOTH, BUSHES, MURAL_IMAGE, P_SIGN, ROAD, BUS, CAR, CAR_ROWS, CURTAIN, DURANNO_HALL, ENTRY, FRONT_CARS, LANDING_Y, ROPE_LINE, TENT, CONE_LINES, PLAZA_PASS_ANGLE, SUNKEN, SUNKEN_BAND, SUNKEN_WALL_T, MURAL, MURAL_BUILDING, PARKING, PLAZA, PLAZA_Y, STAIRS, STONE_BUILDING, PASSAGE, passagePoint,
} from './layout'
import { buildPlazaTree } from './plazaTree'

export interface OutsideScene {
  root: THREE.Group
  /** 광장 트리 반짝임 (Outside.tsx 가 사람이 다가가면 움직인다) */
  tree: { bulbs: THREE.InstancedMesh; star: THREE.Group; sparkles: THREE.Points; base: Float32Array }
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
  /** 지금 물체를 넣는 곳 (보통 S, ③ 별관처럼 돌려 놓는 덩어리는 그 그룹) */
  let target: THREE.Object3D = S
  const add = <O extends THREE.Object3D>(o: O) => (target.add(o), o)
  let treeBulbs!: THREE.InstancedMesh, treeStar!: THREE.Group, treeSparkles!: THREE.Points, sparkleBase!: Float32Array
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
  const CX = -20, CZ = 40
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
    const dome = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), basic({ map: skyTex, side: THREE.BackSide, fog: false }))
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
    const g = new THREE.PlaneGeometry(400, 400)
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
    for (const [r, h, color, seed, peaks] of [[138, 52, P.hillFar, 3, 9], [126, 36, P.hillMid, 11, 13], [114, 24, P.hillNear, 29, 17]] as const) {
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
    scatter(-110, 70, 111, 128, 90) // 길 건너 남쪽
    scatter(-122, -104, -30, 100, 60) // 서쪽 언덕
    scatter(-100, 20, -62, -36, 70) // 광장 북쪽 건물 너머 (숙소동 뒤)
    scatter(64, 82, -30, 100, 50) // 동쪽 (별관 너머)
    // 주차장 서쪽 가장자리 화단 나무 한 줄
    for (let z = 46; z <= 98; z += 4.5) spots.push([-101.5, z])
    for (let z = 60; z <= 98; z += 4.5) spots.push([61.5, z])
    const trunks: Item[] = [], crowns = new Map<string, Item[]>()
    const colors = [P.treeGreen, P.treeGreen, P.treeAutumn, P.treeGold, P.treeRed, P.leafGreen]
    for (const [x, z] of spots) {
      const passA = ((Math.atan2(z - PLAZA.cz, x - PLAZA.cx) * 180) / Math.PI + 360) % 360
      if (passA > PASSAGE.a0 - 8 && passA < PASSAGE.a1 + 8) continue // 두란노홀 통로 끝이 트여 보이게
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
    if (cars.length) {
      instanced(new THREE.BoxGeometry(CAR.w - 0.25, 0.55, CAR.l * 0.5).translate(0, 1.3, -0.1), M(P.curtainGlass, { metalness: 0.5, roughness: 0.2 }), cars)
      instanced(new THREE.CylinderGeometry(0.33, 0.33, CAR.w + 0.05, 12).rotateZ(Math.PI / 2).translate(0, 0.33, CAR.l * 0.32), M(P.coneBlack), cars)
      instanced(new THREE.CylinderGeometry(0.33, 0.33, CAR.w + 0.05, 12).rotateZ(Math.PI / 2).translate(0, 0.33, -CAR.l * 0.32), M(P.coneBlack), cars)
    }
    // 노란 승합차 (지금은 없음)
    if (BUS.show) {
      box(BUS.w, 2.1, BUS.l, M(P.busYellow, { roughness: 0.5 }), BUS.x, 1.35, BUS.z)
      box(BUS.w + 0.02, 0.7, BUS.l * 0.8, M(P.curtainGlass, { metalness: 0.4, roughness: 0.2 }), BUS.x, 1.9, BUS.z - 0.3)
    }
  }

  // ===== 광장: 돌 바닥 원 (높이 PLAZA_Y) + 빨간 곡선 띠 + 남쪽 옹벽 =====
  {
    // 베이지 큰 돌판 (판마다 살짝 다른 톤, 반 장씩 어긋난 줄눈)
    const stone = tex(256, 256, (g, W, H) => {
      const n = 4, cw = W / n, ch = H / n
      for (let r = 0; r < n; r++) for (let c = 0; c <= n; c++) {
        const x = c * cw - (r % 2 ? cw / 2 : 0)
        g.fillStyle = (r * 7 + c * 3) % 5 < 2 ? P.plazaPavingAlt : P.plazaPaving
        g.fillRect(x, r * ch, cw, ch)
        g.strokeStyle = P.plazaPavingLine
        g.lineWidth = 2
        g.strokeRect(x + 1, r * ch + 1, cw - 2, ch - 2)
      }
    })
    stone.wrapS = stone.wrapT = THREE.RepeatWrapping
    stone.repeat.set(16, 16)
    const disc = new THREE.Mesh(new THREE.CircleGeometry(PLAZA.r, 96), new THREE.MeshStandardMaterial({ map: stone, roughness: 0.7 }))
    disc.rotation.x = -Math.PI / 2
    disc.position.set(PLAZA.cx, PLAZA_Y, PLAZA.cz)
    add(disc)
    const red = M(P.redGranite, { roughness: 0.6, metalness: 0 })
    for (const r of [PLAZA.r - 3.2, PLAZA.r - 9, 3.5]) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.9, r, 128), red)
      ring.rotation.x = -Math.PI / 2
      ring.position.set(PLAZA.cx, PLAZA_Y + 0.01, PLAZA.cz)
      add(ring)
    }
    // 광장 아래 (주차장에서 보이는 남쪽 옹벽)
    arcWall(PLAZA.r, 40, 60, 0, PLAZA_Y, M(P.facadeStone, { roughness: 0.8, side: THREE.DoubleSide }), 2)
    arcWall(PLAZA.r, 120, 140, 0, PLAZA_Y, M(P.facadeStone, { roughness: 0.8, side: THREE.DoubleSide }), 2)
  }

  // ===== 넓은 두 단 돌계단 (광장 ↔ 쉼 단 ↔ 주차장): 가운데 파란 유리 지붕길(원형커피숍 가는 길)을 사이에 둔 좌우 두 갈래 + 스테인리스 난간 =====
  {
    const { x0, x1, z0, zl0, zl1, z1, upper, lower } = STAIRS
    // 사용자 요청: 단단한 돌 느낌 — 화강암 잡티 · 옅은 돌 결 · 1.2m 돌판 이음매, 살짝 울퉁불퉁(bump)
    const granite = tex(256, 256, (g, W, H) => {
      g.fillStyle = P.graniteLight
      g.fillRect(0, 0, W, H)
      for (let i = 0; i < 5200; i++) {
        const v = Math.random(), r = v < 0.05 ? 2 : 1
        g.fillStyle = v < 0.6 ? `rgba(50,44,38,${0.06 + v * 0.14})` : `rgba(255,255,255,${(v - 0.6) * 0.4})`
        g.fillRect(Math.random() * W, Math.random() * H, r, r)
      }
      g.strokeStyle = 'rgba(70,60,50,0.07)'
      g.lineWidth = 1.5
      for (let i = 0; i < 5; i++) {
        g.beginPath(); g.moveTo(0, Math.random() * H)
        for (let x = 0; x <= W; x += 32) g.lineTo(x, H * (0.15 + 0.7 * Math.random()))
        g.stroke()
      }
      g.fillStyle = 'rgba(50,44,38,0.32)' // 돌판 이음매 (왼쪽·위)
      g.fillRect(0, 0, 2, H)
      g.fillRect(0, 0, W, 2)
    })
    const stoneM = (rx: number, ry: number) => {
      const t = granite.clone()
      t.repeat.set(rx, ry)
      t.needsUpdate = true
      own.push(t)
      return new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 0.7, roughness: 0.62 })
    }
    const halfW = (SUNKEN_BAND.x0 - x0)
    const stone = stoneM(halfW / 1.2, 1) // 디딤판·챌면: 폭 방향으로 1.2m 돌판
    const grooves = tex(64, 16, (g, W, H) => { // 미끄럼 방지 홈 (짙은 화강암)
      g.fillStyle = P.granite
      g.fillRect(0, 0, W, H)
      g.fillStyle = 'rgba(0,0,0,0.35)'
      for (let y = 2; y < H; y += 4) g.fillRect(0, y, W, 1)
      g.fillStyle = 'rgba(255,255,255,0.08)'
      for (let i = 0; i < 60; i++) g.fillRect(Math.random() * W, Math.random() * H, 1, 1)
    })
    grooves.repeat.set(halfW / 0.15, 1)
    const nose = new THREE.MeshStandardMaterial({ map: grooves, roughness: 0.5 })
    const lip = M(P.granite, { roughness: 0.8 }) // 단 끝 밑 그늘 줄
    const halves: [number, number][] = [[x0, SUNKEN_BAND.x0], [SUNKEN_BAND.x1, x1]]
    for (const [ha, hb] of halves) {
      const items: Item[] = [], noses: Item[] = [], lips: Item[] = []
      const flight = (za: number, zb: number, ya: number, yb: number, n: number) => {
        const run = (zb - za) / n
        for (let i = 0; i < n; i++) {
          const top = ya - ((ya - yb) * i) / n
          items.push({ p: [(ha + hb) / 2, top / 2, za + run * (i + 0.5)], s: [1, top, run + 0.01] })
          noses.push({ p: [(ha + hb) / 2, top + 0.005, za + run * i + 0.045] })
          lips.push({ p: [(ha + hb) / 2, top - 0.03, za + run * i - 0.006] })
        }
      }
      flight(z0, zl0, PLAZA_Y, LANDING_Y, upper)
      flight(zl1, z1, LANDING_Y, 0, lower)
      instanced(new THREE.BoxGeometry(hb - ha, 1, 1), stone, items)
      instanced(new THREE.BoxGeometry(hb - ha, 0.035, 0.09), nose, noses)
      instanced(new THREE.BoxGeometry(hb - ha, 0.03, 0.012), lip, lips)
      box(hb - ha, LANDING_Y, zl1 - zl0, stoneM((hb - ha) / 1.2, (zl1 - zl0) / 1.2), (ha + hb) / 2, LANDING_Y / 2, (zl0 + zl1) / 2) // 쉼 단
    }
    box(x1 - x0, PLAZA_Y, z0 - 24, stoneM((x1 - x0) / 1.2, (z0 - 24) / 1.2), (x0 + x1) / 2, PLAZA_Y / 2, (z0 + 24) / 2) // 위 광장 쪽 단 (유리 지붕길 문은 이 남쪽 면 가운데)
    // 스테인리스 난간 (위 계단·아래 계단 따로, 여러 줄)
    const steel = M(P.steel, { metalness: 0.8, roughness: 0.25 })
    const rail = (x: number, za: number, ya: number, zb: number, yb: number) => {
      const a = new THREE.Vector3(x, ya + 0.95, za), b2 = new THREE.Vector3(x, yb + 0.95, zb)
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, a.distanceTo(b2), 8), steel)
      m.position.copy(a).add(b2).multiplyScalar(0.5)
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b2.clone().sub(a).normalize())
      add(m)
      for (let k = 0; k <= 3; k++) box(0.05, 0.95, 0.05, steel, x, ya + ((yb - ya) * k) / 3 + 0.475, za + ((zb - za) * k) / 3)
    }
    // 양 끝 · 각 갈래 가운데 (가운데 유리 지붕길 쪽은 돌 난간벽이 난간을 대신한다)
    const mid = (x0 + x1) / 2
    for (const x of [x0 + 0.3, mid - 9, mid + 9, x1 - 0.3]) {
      rail(x, z0 - 0.3, PLAZA_Y, zl0, LANDING_Y)
      rail(x, zl1, LANDING_Y, z1 + 0.2, 0)
    }
  }

  // ===== 하얀 천막 · 빨간 줄 차단선 =====
  {
    const t = TENT
    const white = M(P.white, { roughness: 0.7, side: THREE.DoubleSide })
    const roof = new THREE.ConeGeometry(Math.hypot(t.w, t.d) / 2, 1.2, 4, 1, true)
    roof.rotateY(Math.PI / 4)
    mesh(roof, white, t.x, 3.0, t.z)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.06, 2.4, 0.06, M(P.steel), t.x + (sx * t.w) / 2, 1.2, t.z + (sz * t.d) / 2)
    const [[ax, az], [bx, bz]] = ROPE_LINE
    const n = 9
    for (let i = 0; i <= n; i++) mesh(new THREE.ConeGeometry(0.22, 0.75, 12).translate(0, 0.375, 0), M(P.treeAutumn, { roughness: 0.6 }), ax + ((bx - ax) * i) / n, 0, az + ((bz - az) * i) / n)
    box(Math.hypot(bx - ax, bz - az), 0.04, 0.04, M(P.carRed), (ax + bx) / 2, 0.7, (az + bz) / 2)
  }

  // ===== 큰 돌 건물 디테일: 자주색 띠 두 줄 · 세로로 파인 창 홈 · 꼭대기 작은 창 줄 =====
  const facadeDetails = (along: 'x' | 'z', c0: number, c1: number, fixed: number, normal: 1 | -1, h: number) => {
    const ry = along === 'x' ? (normal > 0 ? 0 : Math.PI) : normal > 0 ? Math.PI / 2 : -Math.PI / 2
    const pos = (c: number, off: number): [number, number] => (along === 'x' ? [c, fixed + normal * off] : [fixed + normal * off, c])
    const len = c1 - c0, mid = (c0 + c1) / 2
    for (const y of [4.2, h - 4.5]) {
      const [x, z] = pos(mid, 0.06)
      box(along === 'x' ? len : 0.12, 0.7, along === 'x' ? 0.12 : len, M(P.facadeBand), x, y, z)
    }
    const slot = M(P.graniteLight, { roughness: 0.7 })
    const win = M(P.curtainGlass, { metalness: 0.4, roughness: 0.25 })
    for (let c = c0 + 2.5; c <= c1 - 2.5; c += 3.4) {
      const [x, z] = pos(c, 0.03)
      plane(0.9, h - 10, slot, x, 5 + (h - 10) / 2, z, ry)
      const [wx, wz] = pos(c, 0.05)
      plane(0.7, 1.1, win, wx, h - 2.2, wz, ry)
    }
  }

  // ===== 돌 외벽 질감 (큰 사각 돌판 + 갈색 띠) =====
  const stoneFacade = (w: number, h: number) => {
    const t = tex(256, 256, (g, W, H) => {
      g.fillStyle = P.facadeStone
      g.fillRect(0, 0, W, H)
      g.strokeStyle = P.facadeBand
      g.globalAlpha = 0.18
      g.lineWidth = 3
      for (let i = 0; i <= 2; i++) {
        g.beginPath(); g.moveTo(0, (i * H) / 2); g.lineTo(W, (i * H) / 2); g.stroke()
        g.beginPath(); g.moveTo((i * W) / 2, 0); g.lineTo((i * W) / 2, H); g.stroke()
      }
    })
    t.repeat.set(w / 2.4, h / 2.4)
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, side: THREE.DoubleSide })
  }

  // ===== ② 본당 (계단 오른쪽에 붙음) + 남쪽 면(주차장 정면) 큰 벽화 (예수님과 양) =====
  {
    const b = MURAL_BUILDING
    const w = b.x1 - b.x0, d = b.z1 - b.z0
    box(w, b.h, d, [stoneFacade(d, b.h), stoneFacade(d, b.h), M(P.graniteLight), M(P.graniteLight), stoneFacade(w, b.h), stoneFacade(w, b.h)], (b.x0 + b.x1) / 2, b.h / 2, (b.z0 + b.z1) / 2)
    // 본당과 별관 사이 틈을 같은 돌벽으로 메운다 (사용자 요청: 두 건물이 틈 없이 이어져 보이게)
    {
      const j = BUILDING_JOIN, jw = j.x1 - j.x0, jd = j.z1 - j.z0
      box(jw, j.h, jd, [stoneFacade(jd, j.h), stoneFacade(jd, j.h), M(P.graniteLight), M(P.graniteLight), stoneFacade(jw, j.h), stoneFacade(jw, j.h)], (j.x0 + j.x1) / 2, j.h / 2, (j.z0 + j.z1) / 2)
    }
    // 자주색 띠 · 세로 창 홈 · 꼭대기 작은 창: 서쪽 면(계단 쪽) 전체, 남쪽 면은 벽화 양옆 (띠는 벽화에서 끊긴다)
    facadeDetails('z', b.z0 + 6, b.z1, b.x0, -1, b.h)
    facadeDetails('x', b.x0, MURAL.x0 - 1, b.z1, 1, b.h)
    facadeDetails('x', MURAL.x1 + 1, b.x1, b.z1, 1, b.h)
    // 벽화: 실제 벽화 사진 (public/textures) — 불러오는 동안은 하늘·풀빛 바탕
    // 원본 해상도·선명도 그대로, 파스텔 톤으로 (채도·대비 낮추고 밝게 + 크림빛을 옅게 덮기) — 나머지 그래픽과 같은 결
    const muralCanvas = document.createElement('canvas')
    muralCanvas.width = 638
    muralCanvas.height = 768
    const mural = new THREE.CanvasTexture(muralCanvas)
    mural.colorSpace = THREE.SRGBColorSpace
    own.push(mural)
    {
      const img = new Image()
      img.onload = () => {
        // 파스텔: 채도·대비 낮추고 밝게, 크림빛 옅게
        const g2 = muralCanvas.getContext('2d')!
        g2.filter = 'saturate(0.9) contrast(0.88) brightness(1.08)'
        g2.drawImage(img, 0, 0, muralCanvas.width, muralCanvas.height)
        g2.filter = 'none'
        g2.globalAlpha = 0.2
        g2.fillStyle = P.cream
        g2.fillRect(0, 0, muralCanvas.width, muralCanvas.height)
        g2.globalAlpha = 1
        mural.needsUpdate = true
      }
      img.src = MURAL_IMAGE
    }
    mural.anisotropy = 8
    const mw = MURAL.x1 - MURAL.x0, mh = MURAL.y1 - MURAL.y0
    // 사진 자체에 빛이 들어 있으니 조명을 다시 받지 않게(Basic) 하고, 둘레 돌벽 톤에 맞게 옅은 따뜻한 틴트
    plane(mw, mh, new THREE.MeshBasicMaterial({ map: mural, color: hex(P.muralTint) }), (MURAL.x0 + MURAL.x1) / 2, MURAL.y0 + mh / 2, b.z1 + 0.06, 0)
    // 벽화 둘레 들어간 틀 (짙은 돌)
    box(0.3, mh + 0.6, 0.2, M(P.facadeBand), MURAL.x0 - 0.15, MURAL.y0 + mh / 2, b.z1 + 0.1)
    box(0.3, mh + 0.6, 0.2, M(P.facadeBand), MURAL.x1 + 0.15, MURAL.y0 + mh / 2, b.z1 + 0.1)
  }

  // ===== ③ 별관 (서점·러빙핸드·경찬홀, 사진 IMG_7056): 로컬(앞면 -x)로 짓고 돌려서 본당 오른쪽, 앞면이 남(주차장) =====
  {
    const annex = new THREE.Group()
    annex.rotation.y = Math.PI / 2
    annex.position.set(ANNEX_T.x, 0, ANNEX_T.z)
    S.add(annex)
    target = annex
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
    // 출입문 (사용자 요청: 세련된 유리문): 가는 짙은 금속 틀 + 위 유리 채광창 + 맑은 유리 양문(긴 스테인리스 손잡이 · 아래 발판)
    // 유리 너머로 따뜻한 로비 불빛이 비친다 · 차양은 얇은 짙은 금속판 + 아래 빛 줄
    {
      const DH = 2.5, TOP = 3.25, ez = ENTRY.z, ew = ENTRY.w
      const inner = tex(128, 256, (g, W, H) => { // 유리 너머 로비: 위는 따뜻한 빛, 아래로 갈수록 어둡게
        const gr = g.createLinearGradient(0, 0, 0, H)
        gr.addColorStop(0, P.glowSoft); gr.addColorStop(0.45, P.lamp); gr.addColorStop(1, P.steelDark)
        g.fillStyle = gr
        g.fillRect(0, 0, W, H)
        g.fillStyle = P.light
        for (const x of [0.25, 0.75]) g.fillRect(W * x - 6, 6, 12, 4) // 천장 매입등
      })
      plane(ew + 0.3, TOP, basic({ map: inner }), fx - 0.045, TOP / 2, ez, -Math.PI / 2)
      const sheen = tex(128, 256, (g, W, H) => { // 유리 위 비스듬한 반사 줄
        g.clearRect(0, 0, W, H)
        g.fillStyle = 'rgba(255,255,255,0.22)'
        for (const [o, w] of [[0.15, 18], [0.42, 6], [0.62, 26]] as const) {
          g.beginPath(); g.moveTo(W * o, H); g.lineTo(W * o + w, H); g.lineTo(W * o + w + W * 0.5, 0); g.lineTo(W * o + W * 0.5, 0); g.fill()
        }
      })
      const glassM = new THREE.MeshStandardMaterial({ color: hex(P.glassBlue), transparent: true, opacity: 0.28, metalness: 0.6, roughness: 0.05 })
      const sheenM = new THREE.MeshBasicMaterial({ map: sheen, transparent: true, depthWrite: false })
      const frameD = M(P.steelDark, { metalness: 0.6, roughness: 0.3 })
      const steelM = M(P.steel, { metalness: 0.85, roughness: 0.2 })
      const x = fx - 0.12
      // 바깥 틀 (양옆 · 위) + 문과 채광창 사이 가로대
      for (const s of [-1, 1]) box(0.12, TOP, 0.07, frameD, x, TOP / 2, ez + s * (ew / 2 + 0.035))
      box(0.12, 0.08, ew + 0.14, frameD, x, TOP - 0.04, ez)
      box(0.12, 0.09, ew + 0.14, frameD, x, DH + 0.045, ez)
      // 채광창 유리
      plane(ew, TOP - DH - 0.17, glassM, x, (DH + 0.09 + TOP - 0.08) / 2, ez, -Math.PI / 2)
      // 문짝 두 장: 얇은 테 + 유리 + 반사 + 긴 손잡이 + 아래 발판
      const lw = ew / 2
      for (const s of [-1, 1]) {
        const cz = ez + s * lw / 2
        box(0.05, DH, 0.04, frameD, x - 0.01, DH / 2, ez + s * (lw - 0.02)) // 바깥 세로 테
        box(0.05, DH, 0.025, frameD, x - 0.01, DH / 2, ez + s * 0.012) // 가운데 맞닿는 테
        box(0.05, 0.05, lw, frameD, x - 0.01, DH - 0.025, cz)
        box(0.05, 0.14, lw, steelM, x - 0.01, 0.07, cz) // 스테인리스 발판
        plane(lw - 0.06, DH - 0.2, glassM, x - 0.02, DH / 2 + 0.05, cz, -Math.PI / 2)
        plane(lw - 0.06, DH - 0.2, sheenM, x - 0.025, DH / 2 + 0.05, cz, -Math.PI / 2)
        // 긴 세로 손잡이 (문 가운데 쪽, 바깥으로 받침 두 개)
        const hz = ez + s * 0.16
        box(0.035, 1.25, 0.035, steelM, x - 0.11, 1.1, hz)
        for (const hy of [0.6, 1.6]) box(0.09, 0.025, 0.025, steelM, x - 0.065, hy, hz)
      }
      // 얇은 짙은 금속 차양 (문틀 바로 위, 벽에서 튀어나온 판) + 아래 빛 줄 — 위 '두란노홀' 간판을 가리지 않게 낮게
      box(1.1, 0.06, ew + 1.2, frameD, fx - 0.55, TOP + 0.05, ez)
      box(0.04, 0.015, ew + 0.9, basic({ color: hex(P.glowSoft) }), fx - 1.0, TOP + 0.015, ez)
    }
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
    plane(4.6, 6.8, basic({ map: banner }), fx - 0.16, 6.2, CURTAIN.z1 + 4.2, -Math.PI / 2)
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
    target = S
  }

  // ===== 사랑홀 앞 광장 큰 크리스마스트리 (plazaTree.ts — 로비 1F·2F 유리 너머에도 같은 트리) =====
  const plazaTree = buildPlazaTree(PLAZA_Y)
  add(plazaTree.root)
  treeBulbs = plazaTree.bulbs
  treeStar = plazaTree.star
  treeSparkles = plazaTree.sparkles
  sparkleBase = plazaTree.base

  // ===== 주차 관리 부스 · 차단기 · P 표지판 · 남쪽 큰 길 · 횡단보도 · 울타리 =====
  {
    const b = BOOTH
    box(b.w, b.h - 0.3, b.d, M(P.boothYellow, { roughness: 0.6 }), b.x, (b.h - 0.3) / 2, b.z)
    box(b.w + 0.5, 0.3, b.d + 0.5, M(P.facadeBand, { roughness: 0.6 }), b.x, b.h - 0.15, b.z)
    plane(b.w - 0.6, 0.9, new THREE.MeshStandardMaterial({ color: hex(P.curtainGlass), metalness: 0.4, roughness: 0.2 }), b.x, 1.6, b.z + b.d / 2 + 0.01)
    // 차단기 팔 (노랑·검정)
    box(0.25, 1.0, 0.25, M(P.steelDark), b.x + 2, 0.5, b.z + 1.6)
    box(6, 0.12, 0.12, M(P.safetyYellow), b.x + 5, 1.0, b.z + 1.6)
    // P 표지판
    const ps = tex(128, 128, (g, W, H) => {
      g.fillStyle = P.carNavy
      g.fillRect(0, 0, W, H)
      g.fillStyle = P.white
      g.font = `700 ${H * 0.75}px sans-serif`
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText('P', W / 2, H / 2 + 4)
    })
    const [sx, sz] = P_SIGN
    box(0.1, 2.6, 0.1, M(P.steel), sx, 1.3, sz)
    plane(0.9, 0.9, basic({ map: ps, side: THREE.DoubleSide }), sx, 2.7, sz + 0.06)
    // 큰 길 (아스팔트) + 흰 횡단보도 + 노란 중앙선
    const rg = new THREE.PlaneGeometry(PARKING.x1 - PARKING.x0 + 40, ROAD.z1 - ROAD.z0)
    rg.rotateX(-Math.PI / 2)
    mesh(rg, M(P.carGrey, { roughness: 0.95 }), (PARKING.x0 + PARKING.x1) / 2, 0.01, (ROAD.z0 + ROAD.z1) / 2)
    const stripes: Item[] = []
    for (let i = 0; i < 8; i++) stripes.push({ p: [8 + i * 1.2, 0.02, (ROAD.z0 + ROAD.z1) / 2] })
    const sg = new THREE.PlaneGeometry(0.6, ROAD.z1 - ROAD.z0 - 1)
    sg.rotateX(-Math.PI / 2)
    instanced(sg, M(P.white, { roughness: 0.8 }), stripes)
    const cl = new THREE.PlaneGeometry(PARKING.x1 - PARKING.x0 + 40, 0.18)
    cl.rotateX(-Math.PI / 2)
    mesh(cl, M(P.safetyYellow, { roughness: 0.8 }), (PARKING.x0 + PARKING.x1) / 2, 0.02, ROAD.z1 - 2)
    // 주차장과 길 사이 울타리 (출입구 자리만 비움)
    const fence = M(P.steel, { metalness: 0.6, roughness: 0.35 })
    for (const [x0, x1] of [[PARKING.x0, -8], [12, PARKING.x1]] as const) {
      box(x1 - x0, 0.06, 0.06, fence, (x0 + x1) / 2, 1.0, PARKING.z1 - 0.3)
      box(x1 - x0, 0.06, 0.06, fence, (x0 + x1) / 2, 0.5, PARKING.z1 - 0.3)
      for (let x = x0; x <= x1; x += 2.5) box(0.06, 1.05, 0.06, fence, x, 0.52, PARKING.z1 - 0.3)
    }
  }

  // ===== 계단 왼쪽 큰 돌 건물 (계단에 붙음): 큰 파란 세로 유리창 · 세로 현수막 · 자주색 띠 =====
  {
    const b = STONE_BUILDING
    const w = b.x1 - b.x0, d = b.z1 - b.z0
    box(w, b.h, d, stoneFacade(Math.max(w, d), b.h), (b.x0 + b.x1) / 2, b.h / 2, (b.z0 + b.z1) / 2)
    facadeDetails('x', b.x0, b.x1 - 12, b.z1, 1, b.h)
    facadeDetails('z', b.z0, b.z1, b.x1, 1, b.h)
    // 큰 파란 세로 유리창 (남쪽 면, 계단 가까이)
    const blue = M(P.glassBlue, { metalness: 0.55, roughness: 0.15 })
    for (const dx of [-1.3, 1.3]) box(2.2, 11, 0.12, blue, b.x1 - 6 + dx, 10, b.z1 + 0.06)
    box(5.6, 11.4, 0.08, M(P.facadeBand), b.x1 - 6, 10, b.z1 + 0.02)
    // 세로 현수막: 주황 '신입생 모집' · 빨강
    const banner = (bg: string, fg: string, lines: string[]) => tex(192, 512, (g, W, H) => {
      g.fillStyle = bg
      g.fillRect(0, 0, W, H)
      g.fillStyle = fg
      g.textAlign = 'center'
      lines.forEach((l, i) => {
        g.font = `700 ${i === 0 ? W * 0.2 : W * 0.11}px sans-serif`
        g.fillText(l, W / 2, H * (0.25 + i * 0.12))
      })
    })
    plane(2.4, 8, basic({ map: banner(P.treeAutumn, P.cream, ['신입생', '모집', '06.05', '06.14', '06.25']) }), b.x1 - 11, 11, b.z1 + 0.14)
    plane(2, 7, basic({ map: banner(P.carRed, P.white, ['입학', '설명회']) }), b.x0 + 18, 11.5, b.z1 + 0.14)
  }

  // ===== B1 원형커피숍 앞 통로 입구 두 곳 (영상 IMG_7580): 계단 쉼 단 서쪽 유리문 · 광장 TORCH TRINITY 옆 유리문 =====
  {
    const steel = M(P.steel, { metalness: 0.8, roughness: 0.25 })
    const dark = M(P.curtainGlass, { metalness: 0.5, roughness: 0.12 })
    const signTex = (text: string) => tex(768, 128, (g, W, H) => {
      g.fillStyle = P.dark
      g.fillRect(0, 0, W, H)
      g.fillStyle = P.goldLight
      g.font = `700 ${H * 0.44}px sans-serif`
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText(text, W / 2, H / 2 + 2)
    })
    /** 유리 양문 (그룹 +z 가 바깥을 본다): 짙은 유리 · 스테인리스 틀 · 가운데 세로살 · 손잡이 */
    const doors = (gp: THREE.Group, w: number, h: number) => {
      const glassM = new THREE.Mesh(new THREE.PlaneGeometry(w, h), dark)
      glassM.position.set(0, h / 2, 0.02)
      gp.add(glassM)
      const bar = (bw: number, bh: number, x: number, y: number) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.1), steel)
        b.position.set(x, y, 0.04)
        gp.add(b)
      }
      bar(w + 0.2, 0.12, 0, h + 0.06)
      for (const x of [-w / 2 - 0.05, 0, w / 2 + 0.05]) bar(0.1, h, x, h / 2)
      for (const x of [-0.14, 0.14]) {
        const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 8), steel)
        hd.position.set(x, 1.05, 0.12)
        gp.add(hd)
      }
    }
    // ① 계단 가운데 파란 유리 지붕길 (영상 IMG_7579, 사용자 요청으로 계단 가운데): 주차장 높이 돌바닥 · 점자 블록 · 양옆 돌 난간벽 ·
    //    비스듬히 내려오는 파란 유리 지붕 · 북쪽 끝 광장 아래 돌벽의 TORCH TRINITY 문장 유리문 · 난간벽 끝 '추락주의' 안내 + 차단봉
    {
      const { x0, x1, z0, z1 } = SUNKEN
      const cx = (x0 + x1) / 2, len = z1 - z0
      const paving = M(P.graniteLight, { roughness: 0.65 })
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, len + 1), paving)
      fl.rotation.x = -Math.PI / 2
      fl.position.set(cx, 0.01, (z0 + z1) / 2 + 0.5)
      add(fl)
      const tac = new THREE.Mesh(new THREE.PlaneGeometry(0.3, len + 1), M(P.tactile, { roughness: 0.6 }))
      tac.rotation.x = -Math.PI / 2
      tac.position.set(cx - 0.6, 0.02, (z0 + z1) / 2 + 0.5)
      add(tac)
      // 계단 경사를 따라 매끈하게 이어지는 높이선 (계단 위끝 광장 높이 → 쉼 단 → 주차장) + 1m = 난간벽 윗면
      const { zl0, zl1 } = STAIRS
      const prof: [number, number][] = [[z0, PLAZA_Y + 1], [zl0, LANDING_Y + 1], [zl1, LANDING_Y + 1], [z1, 1]]
      const wallTop = (z: number) => {
        for (let i = 0; i < prof.length - 1; i++) {
          const [za, ya] = prof[i], [zb, yb] = prof[i + 1]
          if (z <= zb) return ya + ((yb - ya) * Math.max(0, z - za)) / (zb - za)
        }
        return prof[prof.length - 1][1]
      }
      /** 유리 반원 지붕이 시작하는 높이: 사람 키 위 (2.6) 아래로는 내려오지 않는다 */
      const springY = (z: number) => Math.max(2.6, wallTop(z))
      // 양옆 돌 난간벽: 옆모양을 그대로 밀어낸 한 덩어리 (계단처럼 끊기지 않고 비스듬히)
      const wallM = M(P.facadeStone, { roughness: 0.75, side: THREE.DoubleSide })
      const side = new THREE.Shape()
      side.moveTo(z0, 0)
      for (const [pz, py] of prof) side.lineTo(pz, py)
      side.lineTo(z1, 0)
      side.closePath()
      for (const wx of [SUNKEN_BAND.x0 + SUNKEN_WALL_T, SUNKEN_BAND.x1]) {
        const wg = new THREE.ExtrudeGeometry(side, { depth: SUNKEN_WALL_T, bevelEnabled: false })
        wg.rotateY(-Math.PI / 2) // 모양의 가로(z) → 세계 z, 밀어낸 두께 → 세계 -x
        mesh(wg, wallM, wx, 0, 0)
      }
      // 파란 유리 지붕: 한 장으로 이어진 관 — 단면은 양옆 세운 유리(난간벽 윗면 → 반원 시작) + 위 반원, 길이 방향으로 매끈하게 비스듬히
      const blue = new THREE.MeshStandardMaterial({ color: hex(P.glassBlue), transparent: true, opacity: 0.5, metalness: 0.4, roughness: 0.12, side: THREE.DoubleSide, depthWrite: false })
      const R = (SUNKEN_BAND.x1 - SUNKEN_BAND.x0) / 2 - SUNKEN_WALL_T / 2
      const A = 16, NZ = 48
      /** 단면 한 바퀴 (오른쪽 아래 → 위 → 반원 → 왼쪽 아래): [x 오프셋, y] */
      const ring = (z: number): [number, number][] => {
        const wt = wallTop(z), sy = springY(z)
        const pts: [number, number][] = [[R, wt]]
        for (let k = 0; k <= A; k++) {
          const t = (Math.PI * k) / A
          pts.push([R * Math.cos(t), sy + R * Math.sin(t)])
        }
        pts.push([-R, wt])
        return pts
      }
      const pos: number[] = [], idx: number[] = []
      const per = A + 3
      for (let j = 0; j <= NZ; j++) {
        const z = z0 + (len * j) / NZ
        for (const [ox, oy] of ring(z)) pos.push(cx + ox, oy, z)
      }
      for (let j = 0; j < NZ; j++) for (let k = 0; k < per - 1; k++) {
        const a0 = j * per + k, b0 = a0 + per
        idx.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1)
      }
      const tg = new THREE.BufferGeometry()
      tg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      tg.setIndex(idx)
      tg.computeVertexNormals()
      add(new THREE.Mesh(tg, blue)).name = 'pass-glass-roof'
      // 남쪽 끝(주차장 쪽)은 사람이 드나드는 입구라 열어 둔다. 북쪽 끝(광장 쪽)은 광장 높이 위로 솟은 반원 단면을 돌벽으로 막는다 (사용자 요청)
      {
        const W = R + SUNKEN_WALL_T / 2, sy = springY(z0)
        const cap = new THREE.Shape()
        cap.moveTo(-W, PLAZA_Y)
        cap.lineTo(W, PLAZA_Y)
        cap.lineTo(W, sy)
        cap.absarc(0, sy, W, 0, Math.PI, false)
        cap.lineTo(-W, PLAZA_Y)
        const cg = new THREE.ExtrudeGeometry(cap, { depth: 0.4, bevelEnabled: false, curveSegments: 20 })
        mesh(cg, M(P.facadeStone, { roughness: 0.75 }), cx, 0, z0 - 0.38).name = 'pass-roof-end-wall'
      }
      // 스테인리스 갈비: 1.25m 마다 같은 단면을 따라 (반원 + 양옆 세운 기둥)
      const ribs = 9
      for (let i = 0; i <= ribs; i++) {
        const z = z0 + 0.15 + ((len - 0.3) * i) / ribs
        const sy = springY(z), wt = wallTop(z)
        const arc = new THREE.Mesh(new THREE.TorusGeometry(R, 0.04, 6, 20, Math.PI), steel)
        arc.position.set(cx, sy, z)
        add(arc)
        if (sy - wt > 0.05) for (const sx of [-R, R]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, sy - wt, 6), steel)
          post.position.set(cx + sx, (sy + wt) / 2, z)
          add(post)
        }
      }
      // 유리 아랫단 스테인리스 띠 (난간벽 윗면을 따라)
      for (const sx of [-R, R]) {
        for (let i = 0; i < prof.length - 1; i++) {
          const [za, ya] = prof[i], [zb, yb] = prof[i + 1]
          const a3 = new THREE.Vector3(cx + sx, ya, za), b3 = new THREE.Vector3(cx + sx, yb, zb)
          const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, a3.distanceTo(b3), 6), steel)
          m.position.copy(a3).add(b3).multiplyScalar(0.5)
          m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b3.clone().sub(a3).normalize())
          add(m)
        }
      }
      // 북쪽 끝 문: 광장 아래 돌벽 (높이 PLAZA_Y) 에 유리 양문 + TORCH TRINITY 문장 + 벽등
      const g = add(new THREE.Group())
      g.name = 'pass-door-parking'
      g.position.set(cx, 0, z0 + 0.02)
      doors(g, 2.2, 2.6)
      const emblem = tex(256, 256, (c, W, H) => {
        c.clearRect(0, 0, W, H)
        c.strokeStyle = P.passEmblem
        c.lineWidth = 14
        c.beginPath(); c.arc(W / 2, H / 2, W * 0.43, 0, Math.PI * 2); c.stroke()
        c.lineWidth = 5
        c.beginPath(); c.arc(W / 2, H / 2, W * 0.3, 0, Math.PI * 2); c.stroke()
        c.lineWidth = 8
        c.beginPath(); c.moveTo(W / 2, H * 0.3); c.lineTo(W * 0.68, H * 0.64); c.lineTo(W * 0.32, H * 0.64); c.closePath(); c.stroke()
        c.fillStyle = P.passEmblem
        c.font = `700 ${W * 0.07}px serif`
        c.textAlign = 'center'
        c.fillText('TORCH TRINITY', W / 2, H * 0.12)
      })
      const em = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), basic({ map: emblem, transparent: true }))
      em.position.set(0, 3.3, 0.03)
      g.add(em)
      for (const sx of [-1.7, 1.7]) {
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.3, 0.12), basic({ color: hex(P.white) }))
        lamp.position.set(sx, 2.9, 0.08)
        g.add(lamp)
      }
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.32), basic({ map: signTex('B1 원형커피숍 ↑') }))
      sg.position.set(0, 2.85, 0.06)
      g.add(sg)
      // 난간벽 남쪽 끝 '추락주의' 노란 안내 + 스테인리스 차단봉
      const warn = tex(192, 256, (c, W, H) => {
        c.fillStyle = P.tactile
        c.fillRect(0, 0, W, H)
        c.fillStyle = P.dark
        c.beginPath(); c.arc(W / 2, H * 0.38, W * 0.26, 0, Math.PI * 2); c.fill()
        c.font = `700 ${W * 0.17}px sans-serif`
        c.textAlign = 'center'
        c.fillText('추락주의', W / 2, H * 0.86)
      })
      // 양쪽 난간벽 남쪽 끝 바깥 면 (계단 쪽)에 '추락주의', 그 앞 차단봉
      for (const side of [-1, 1]) {
        const wx = side < 0 ? SUNKEN_BAND.x0 - 0.01 : SUNKEN_BAND.x1 + 0.01
        const wp = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.53), basic({ map: warn }))
        wp.position.set(wx, 0.55, z1 - 0.4)
        wp.rotation.y = side * Math.PI / 2
        add(wp)
        const px = wx + side * 0.5
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.95, 8), steel)
        post.position.set(px, 0.48, z1 + 0.3)
        add(post)
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 16), steel)
        foot.position.set(px, 0.015, z1 + 0.3)
        add(foot)
      }
    }
    // ② 광장 서북쪽 돌벽 (TORCH TRINITY 둥근 유리 바로 옆) 유리문 + 돌 차양 + '정숙' 안내판
    {
      const a = deg(PLAZA_PASS_ANGLE)
      const r = PLAZA.r + 0.42
      const g = add(new THREE.Group())
      g.name = 'pass-door-plaza'
      g.position.set(PLAZA.cx + r * Math.cos(a), PLAZA_Y, PLAZA.cz + r * Math.sin(a))
      g.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a))
      doors(g, 2.8, 2.8)
      const slab = new THREE.Mesh(new THREE.BoxGeometry(4, 0.25, 1.4), M(P.facadeStone, { roughness: 0.7 }))
      slab.position.set(0, 3.15, 0.7)
      g.add(slab)
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.42), basic({ map: signTex('B1 원형커피숍 · 지상주차장 ↓') }))
      sg.position.set(0, 3.55, 0.1)
      g.add(sg)
      // '정숙' 안내판 (하얀 판 · 흰 다리)
      const board = tex(256, 384, (c, W, H) => {
        c.fillStyle = P.white
        c.fillRect(0, 0, W, H)
        c.strokeStyle = P.steel
        c.lineWidth = 8
        c.strokeRect(6, 6, W - 12, H - 12)
        c.fillStyle = P.passSignBlue
        c.font = `700 ${W * 0.26}px sans-serif`
        c.textAlign = 'center'
        c.fillText('정숙', W / 2, H * 0.3)
        c.fillStyle = P.dark
        c.font = `500 ${W * 0.075}px sans-serif`
        ;['학교 관계자와', '일반인의 출입을', '삼가 주십시오'].forEach((l, i) => c.fillText(l, W / 2, H * (0.5 + i * 0.1)))
      })
      const bd = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.05), basic({ map: board, side: THREE.DoubleSide }))
      bd.position.set(2.1, 0.85, 0.35)
      g.add(bd)
      for (const x of [1.78, 2.42]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.3, 0.05), M(P.white))
        leg.position.set(x, 0.65, 0.33)
        g.add(leg)
      }
    }
  }

  // ===== 광장 둘레 건물 =====
  {
    // 동쪽: 사랑홀 정면 (사진) — 아래 청동틀 유리문 · 두꺼운 청동 처마(아래 작은 조명) · 위 짙은 파란 반사 유리벽 · 양끝 베이지 돌기둥
    const half = (Math.asin(18 / FACADE.r) * 180) / Math.PI
    const DOOR_H = 3.6, CAN_Y0 = 3.75, CAN_Y1 = 4.65, TOP = 11.6
    const glass = new THREE.MeshStandardMaterial({ color: hex(P.curtainGlass), transparent: true, opacity: 0.78, metalness: 0.4, roughness: 0.08, side: THREE.DoubleSide, depthWrite: false })
    arcWall(PLAZA.r, -half, half, PLAZA_Y, PLAZA_Y + DOOR_H, glass, 2.4)
    // 유리 너머 로비 안 (따뜻한 나무 판넬 빛)
    arcWall(PLAZA.r + 2.5, -half - 2, half + 2, PLAZA_Y, PLAZA_Y + CAN_Y1, M(P.woodDeep, { roughness: 0.7, side: THREE.DoubleSide }), 4)
    // 위쪽 파란 유리: TORCH TRINITY 유리와 같은 재질·색 (민무늬 파란 유리 + 스테인리스 세로·가로 살)
    arcWall(PLAZA.r - 0.02, -half, half, PLAZA_Y + CAN_Y1, PLAZA_Y + TOP, new THREE.MeshStandardMaterial({ color: hex(P.glassBlue), metalness: 0.6, roughness: 0.12, side: THREE.DoubleSide }), 3)
    const mullion = M(P.steel, { metalness: 0.6, roughness: 0.3 })
    for (let a = -half + 2; a <= half - 1.9; a += 4) {
      const x = PLAZA.cx + (PLAZA.r - 0.12) * Math.cos(deg(a)), z = PLAZA.cz + (PLAZA.r - 0.12) * Math.sin(deg(a))
      box(0.14, TOP - CAN_Y1, 0.14, mullion, x, PLAZA_Y + (CAN_Y1 + TOP) / 2, z)
    }
    for (const y of [CAN_Y1 + 0.05, CAN_Y1 + 2.4, CAN_Y1 + 4.7, TOP - 0.2]) arcWall(PLAZA.r - 0.16, -half, half, PLAZA_Y + y, PLAZA_Y + y + 0.18, M(P.steel, { side: THREE.DoubleSide }), 3)
    // 문 줄 청동 기둥(굵게) · 문 위 가로대 · 바닥 문턱
    const bronze = M(P.bronzeDark, { metalness: 0.3, roughness: 0.4 })
    const posts: Item[] = []
    for (let i = 0; i <= 15; i++) {
      const z = -18 + (36 * i) / 15
      posts.push({ p: [facadeX(z) - 0.08, PLAZA_Y + DOOR_H / 2, z], ry: Math.atan2(z, facadeX(z) - FACADE.cx) })
    }
    instanced(new THREE.BoxGeometry(0.3, DOOR_H, 0.22), bronze, posts)
    for (const [y, t] of [[PLAZA_Y + 2.7, 0.08], [PLAZA_Y + 0.06, 0.1], [PLAZA_Y + DOOR_H, 0.16]] as const) {
      const pts = Array.from({ length: 41 }, (_, i) => {
        const z = -18 + (36 * i) / 40
        return new THREE.Vector3(facadeX(z) - 0.08, y, z)
      })
      add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, t, 4), bronze))
    }
    // 들어갈 수 있는 문 5곳 (PLAZA_DOORS): 양쪽 문짝 틀 · 밝은 문 유리 · 세로 손잡이 한 쌍 · 문 앞 짙은 매트
    {
      const leafGlass = new THREE.MeshStandardMaterial({ color: hex(P.curtainGlassLight), transparent: true, opacity: 0.5, metalness: 0.3, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false })
      const handle = M(P.steel, { metalness: 0.7, roughness: 0.25 })
      const mat = M(P.dark, { roughness: 0.95 })
      for (const d of PLAZA_DOORS) {
        const fx = facadeX(d.z)
        const ry = Math.atan2(FACADE.cx - fx, -d.z) // 광장(원 중심) 쪽을 본다
        const nx = Math.sin(ry), nz = Math.cos(ry)
        const tx = Math.cos(ry), tz = -Math.sin(ry) // 문 줄 방향
        const at = (off: number, side: number): [number, number] => [fx + nx * off + tx * side, d.z + nz * off + tz * side]
        for (const side of [-0.56, 0.56]) {
          const [x, z] = at(0.2, side)
          plane(1.0, 2.55, leafGlass, x, PLAZA_Y + 1.3, z, ry)
          // 문짝 틀 (위·아래·바깥 세로)
          box(1.08, 0.08, 0.06, bronze, x, PLAZA_Y + 2.6, z, ry)
          box(1.08, 0.1, 0.06, bronze, x, PLAZA_Y + 0.07, z, ry)
          const [ox, oz] = at(0.2, side * 1.95)
          box(0.07, 2.6, 0.06, bronze, ox, PLAZA_Y + 1.3, oz, ry)
        }
        const [cx, cz] = at(0.2, 0)
        box(0.06, 2.6, 0.06, bronze, cx, PLAZA_Y + 1.3, cz, ry)
        for (const side of [-0.14, 0.14]) {
          const [hx, hz] = at(0.32, side)
          box(0.05, 1.0, 0.05, handle, hx, PLAZA_Y + 1.15, hz, ry)
        }
        const [mx, mz] = at(1.4, 0)
        const mg = new THREE.PlaneGeometry(2.4, 2.0)
        mg.rotateX(-Math.PI / 2)
        mesh(mg, mat, mx, PLAZA_Y + 0.015, mz, ry)
      }
    }
    // 처마: 윗면 · 아랫면(조명) · 두꺼운 앞 띠 (광장 쪽 3m)
    const DEPTH = 3
    const k = 1 - DEPTH / FACADE.r
    const canopySheet = (y: number) => {
      const can: number[] = [], ci: number[] = []
      for (let i = 0; i <= 40; i++) {
        const z = -18 + (36 * i) / 40
        const x = facadeX(z)
        can.push(x, y, z, FACADE.cx + (x - FACADE.cx) * k, y, z * k)
        if (i > 0) {
          const j = (i - 1) * 2
          ci.push(j, j + 1, j + 2, j + 1, j + 3, j + 2)
        }
      }
      const cg = new THREE.BufferGeometry()
      cg.setAttribute('position', new THREE.Float32BufferAttribute(can, 3))
      cg.setIndex(ci)
      cg.computeVertexNormals()
      return cg
    }
    const canopyMat = M(P.bronzeDark, { metalness: 0.25, roughness: 0.45, side: THREE.DoubleSide })
    add(new THREE.Mesh(canopySheet(PLAZA_Y + CAN_Y1), canopyMat))
    add(new THREE.Mesh(canopySheet(PLAZA_Y + CAN_Y0), M(P.bronzeDark, { metalness: 0.4, roughness: 0.5, side: THREE.DoubleSide })))
    arcWall(PLAZA.r - DEPTH, -half, half, PLAZA_Y + CAN_Y0, PLAZA_Y + CAN_Y1, canopyMat, 2)
    // 처마 위 얇은 밝은 테 (빛 받는 모서리)
    arcWall(PLAZA.r - DEPTH - 0.01, -half, half, PLAZA_Y + CAN_Y1 - 0.08, PLAZA_Y + CAN_Y1, M(P.cream, { roughness: 0.5, side: THREE.DoubleSide }), 2)
    // 처마 아래 작은 원형 조명 두 줄
    const lights: Item[] = []
    for (const t of [0.35, 0.7]) for (let i = 0; i < 18; i++) {
      const z = (-17 + (34 * (i + 0.5)) / 18) * (1 - (DEPTH * t) / FACADE.r)
      const x = FACADE.cx + (facadeX(z) - FACADE.cx) * (1 - (DEPTH * t) / FACADE.r)
      lights.push({ p: [x, PLAZA_Y + CAN_Y0 - 0.01, z] })
    }
    const lg = new THREE.CircleGeometry(0.12, 12)
    lg.rotateX(Math.PI / 2)
    instanced(lg, basic({ color: hex(P.canopyLight) }), lights)
    // 처마 앞 띠 글자: 기독교선교횃불재단 (곡선 처마 곡률을 따라 배치해 양 끝이 잘리지 않게)
    const signHalf = 9.5
    const signR = PLAZA.r - DEPTH - 0.04
    const signArcLen = signR * deg(signHalf * 2)
    const sign = tex(1280, 128, (g, W, H) => {
      g.clearRect(0, 0, W, H)
      let fs = Math.floor(H * 0.56)
      g.font = `700 ${fs}px 'Noto Sans KR', sans-serif`
      while (g.measureText('기독교선교횃불재단').width > W - 120 && fs > 20) {
        fs -= 2
        g.font = `700 ${fs}px 'Noto Sans KR', sans-serif`
      }
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillStyle = 'rgba(20, 14, 10, 0.55)'
      g.fillText('기독교선교횃불재단', W / 2 + 2, H / 2 + 3)
      g.fillStyle = P.goldLight
      g.fillText('기독교선교횃불재단', W / 2, H / 2)
    })
    sign.wrapS = sign.wrapT = THREE.ClampToEdgeWrapping
    arcWall(signR, -signHalf, signHalf, PLAZA_Y + CAN_Y0 + 0.1, PLAZA_Y + CAN_Y1 - 0.12, basic({ map: sign, transparent: true, depthWrite: false, side: THREE.DoubleSide }), signArcLen)
    // 양끝 베이지 돌기둥 (아래 붉은 화강석 굽) · 꼭대기 돌 갓
    for (const z of [-18.6, 18.6]) {
      const x = facadeX(z) - 0.4
      box(1.4, TOP, 1.4, stoneFacade(1.4, TOP), x, PLAZA_Y + TOP / 2, z)
      box(1.5, 0.5, 1.5, M(P.redGranite, { roughness: 0.4 }), x, PLAZA_Y + 0.25, z)
      // 사랑홀 분홍 안내판 · 회색 휴지통 (사진)
      if (z > 0) {
        box(0.12, 1.5, 0.7, M(P.sarangPink, { roughness: 0.5 }), x - 1.6, PLAZA_Y + 0.75, z - 2)
      }
      mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.8, 12), M(P.steel, { metalness: 0.6, roughness: 0.35 }), x - 1.4, PLAZA_Y + 0.4, z - Math.sign(z) * 3.5)
    }
    arcWall(PLAZA.r - 0.04, -half - 1.5, half + 1.5, PLAZA_Y + TOP, PLAZA_Y + TOP + 0.6, stoneFacade(10, 0.6), 4)
    // 로비 뒤 사랑홀 건물 덩어리
    box(46, 22, 52, stoneFacade(52, 22), 32, 11, 0)
    // 광장 둘레를 끊김 없이 둘러싼 건물 (계단 자리만 열림): 남동 돌 건물(벽화 건물과 이어짐) · 서쪽 돌 건물(계단 왼쪽 건물과 이어짐) ·
    // 북쪽 정면 TORCH TRINITY 둥근 파란 유리 · 북동 돌 건물(로비와 이어짐)
    const ringStone = (a0: number, a1: number, h: number) => {
      arcWall(PLAZA.r + 0.5, a0, a1, PLAZA_Y, PLAZA_Y + h, stoneFacade(20, h), 2.4)
      for (const y of [PLAZA_Y + 4.2, PLAZA_Y + h - 4.5]) arcWall(PLAZA.r + 0.42, a0, a1, y - 0.35, y + 0.35, M(P.facadeBand, { side: THREE.DoubleSide }), 2)
      const slot = M(P.graniteLight, { roughness: 0.7, side: THREE.DoubleSide })
      for (let a = a0 + 3; a <= a1 - 3; a += 7) {
        const x = PLAZA.cx + (PLAZA.r + 0.4) * Math.cos(deg(a)), z = PLAZA.cz + (PLAZA.r + 0.4) * Math.sin(deg(a))
        plane(0.9, h - 10, slot, x, PLAZA_Y + 5 + (h - 10) / 2, z, Math.atan2(-Math.cos(deg(a)), -Math.sin(deg(a))))
      }
      // 지붕 덮개 (위에서 볼 때 끊겨 보이지 않게)
      const sh = new THREE.Shape()
      const n = Math.ceil((a1 - a0) / 3)
      for (let i = 0; i <= n; i++) {
        const a = deg(a0 + ((a1 - a0) * i) / n)
        const fn = i === 0 ? 'moveTo' : 'lineTo'
        sh[fn](PLAZA.cx + (PLAZA.r + 0.5) * Math.cos(a), -(PLAZA.cz + (PLAZA.r + 0.5) * Math.sin(a)))
      }
      for (let i = n; i >= 0; i--) {
        const a = deg(a0 + ((a1 - a0) * i) / n)
        sh.lineTo(PLAZA.cx + (PLAZA.r + 16) * Math.cos(a), -(PLAZA.cz + (PLAZA.r + 16) * Math.sin(a)))
      }
      const roof = new THREE.ShapeGeometry(sh, 2)
      roof.rotateX(-Math.PI / 2)
      mesh(roof, M(P.graniteLight, { roughness: 0.9, side: THREE.DoubleSide }), 0, PLAZA_Y + h, 0)
      solidBehind(a0, a1, h, 16)
    }
    /** 광장 둘레 곡면 뒤를 채운 건물 덩어리: 뒤 곡면 벽 + 양 끝 옆벽 (얇은 판처럼 보이지 않게) */
    function solidBehind(a0: number, a1: number, h: number, depth: number) {
      const back = stoneFacade(24, h)
      arcWall(PLAZA.r + depth, a0, a1, 0, PLAZA_Y + h, back, 2.4)
      for (const a of [a0, a1]) {
        const c = Math.cos(deg(a)), sn = Math.sin(deg(a))
        const r0 = PLAZA.r + 0.5, r1 = PLAZA.r + depth
        const x = PLAZA.cx + ((r0 + r1) / 2) * c, z = PLAZA.cz + ((r0 + r1) / 2) * sn
        plane(r1 - r0, PLAZA_Y + h, back, x, (PLAZA_Y + h) / 2, z, Math.atan2(-sn, c))
      }
    }
    ringStone(half, 60, 18)
    ringStone(120, 238, 20)
    // 사랑홀 건물과 TRINITY 사이 통로 자리(PASSAGE.a0..a1)만 비운다
    ringStone(302, PASSAGE.a0, 18)
    ringStone(PASSAGE.a1, 360 - half, 18)
    {
      // 지붕 통로 (영상 5~7초): 흰 천장 · 매입등 · 왼쪽 띠 두른 돌기둥과 돌벽 · 오른쪽 짙은 유리 · 끝은 열려 안뜰과 4층 건물이 보인다
      const sector = (r0: number, r1: number, a0: number, a1: number) => {
        const sh = new THREE.Shape()
        const n = 8
        for (let i = 0; i <= n; i++) { const a = deg(a0 + ((a1 - a0) * i) / n); sh[i ? 'lineTo' : 'moveTo'](PLAZA.cx + r0 * Math.cos(a), -(PLAZA.cz + r0 * Math.sin(a))) }
        for (let i = n; i >= 0; i--) { const a = deg(a0 + ((a1 - a0) * i) / n); sh.lineTo(PLAZA.cx + r1 * Math.cos(a), -(PLAZA.cz + r1 * Math.sin(a))) }
        const g = new THREE.ShapeGeometry(sh, 2)
        g.rotateX(-Math.PI / 2)
        return g
      }
      const r0 = PLAZA.r - 0.5, r1 = PLAZA.r + PASSAGE.len + 2, far = r1 + 22
      mesh(sector(r0, r1, PASSAGE.a0, PASSAGE.a1), M(P.graniteLight, { roughness: 0.8 }), 0, PLAZA_Y + 0.02, 0)
      mesh(sector(r1, far, PASSAGE.a0 - 6, PASSAGE.a1 + 6), M(P.snCobble, { roughness: 0.95 }), 0, PLAZA_Y + 0.01, 0)
      const farWall = tex(512, 256, (g, W, H) => {
        g.fillStyle = P.snBeige
        g.fillRect(0, 0, W, H)
        g.fillStyle = P.snWindow
        for (let y = 20; y < H; y += 64) for (let x = 14; x < W; x += 64) g.fillRect(x, y, 34, 30)
        g.fillStyle = P.snLeaf
        g.fillRect(0, H - 34, W, 34)
      })
      arcWall(far, PASSAGE.a0 - 8, PASSAGE.a1 + 8, PLAZA_Y, PLAZA_Y + 13, basic({ side: THREE.DoubleSide, map: farWall }), 24)
      mesh(sector(r0, r1, PASSAGE.a0, PASSAGE.a1), M(P.white, { side: THREE.DoubleSide }), 0, PLAZA_Y + PASSAGE.h, 0)
      const lampGeo = new THREE.CircleGeometry(0.2, 14)
      lampGeo.rotateX(Math.PI / 2)
      const lampMat = basic({ color: hex(P.lamp) })
      for (let r = PLAZA.r + 1; r < r1; r += 3) for (const a of [PASSAGE.a - 3, PASSAGE.a, PASSAGE.a + 3]) { const [x, z] = passagePoint(r, a); mesh(lampGeo, lampMat, x, PLAZA_Y + PASSAGE.h - 0.03, z) }
      for (let r = PLAZA.r + 1.5; r < r1; r += 6) {
        const [x, z] = passagePoint(r, PASSAGE.a0 + 0.9)
        mesh(new THREE.CylinderGeometry(0.45, 0.45, PASSAGE.h, 18), M(P.graniteLight), x, PLAZA_Y + PASSAGE.h / 2, z)
        for (const y of [0.35, 0.65, 0.95]) mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.1, 18), M(P.snCarpet), x, PLAZA_Y + y, z)
      }
      const side = (a: number, mat: THREE.Material) => {
        const [p, q] = [passagePoint(PLAZA.r + 0.5, a), passagePoint(r1, a)]
        plane(Math.hypot(q[0] - p[0], q[1] - p[1]), PASSAGE.h, mat, (p[0] + q[0]) / 2, PLAZA_Y + PASSAGE.h / 2, (p[1] + q[1]) / 2, Math.atan2(-(q[1] - p[1]), q[0] - p[0]))
      }
      side(PASSAGE.a0 + 0.2, M(P.facadeStone, { side: THREE.DoubleSide, roughness: 0.8 }))
      side(PASSAGE.a1 - 0.6, M(P.snDarkGlass, { roughness: 0.15, metalness: 0.3, side: THREE.DoubleSide }))
      // 통로 위는 막힌 건물 (광장 쪽에서 양옆 건물과 이어져 보이게)
      arcWall(PLAZA.r + 0.5, PASSAGE.a0, PASSAGE.a1, PLAZA_Y + PASSAGE.h, PLAZA_Y + 18, stoneFacade(8, 13), 1)
      // 통로 입구 위 표지
      const label = tex(512, 96, (g, W, H) => {
        g.fillStyle = P.dark
        g.fillRect(0, 0, W, H)
        g.fillStyle = P.white
        g.font = `700 ${H * 0.34}px sans-serif`
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        g.fillText('→ 두란노홀 · 큐티나눔방 (선교동)', W / 2, H / 2)
      })
      const [sx, sz] = passagePoint(PLAZA.r - 0.3)
      const face = (PASSAGE.a * Math.PI) / 180
      plane(7, 1.3, basic({ map: label }), sx, PLAZA_Y + PASSAGE.h + 0.8, sz, Math.atan2(-Math.cos(face), -Math.sin(face)))
    }
    // 북쪽 정면: TORCH TRINITY 둥근 파란 유리 (계단을 오르면 정면)
    const blue = new THREE.MeshStandardMaterial({ color: hex(P.glassBlue), metalness: 0.6, roughness: 0.12, side: THREE.DoubleSide })
    arcWall(PLAZA.r + 0.5, 238, 302, PLAZA_Y, PLAZA_Y + 22, blue, 3)
    for (let a = 240; a <= 300; a += 4) {
      const x = PLAZA.cx + (PLAZA.r + 0.4) * Math.cos(deg(a)), z = PLAZA.cz + (PLAZA.r + 0.4) * Math.sin(deg(a))
      box(0.14, 22, 0.14, M(P.steel, { metalness: 0.6, roughness: 0.3 }), x, PLAZA_Y + 11, z)
    }
    for (const y of [PLAZA_Y + 3.6, PLAZA_Y + 8, PLAZA_Y + 12.4, PLAZA_Y + 16.8, PLAZA_Y + 21.6]) arcWall(PLAZA.r + 0.35, 238, 302, y, y + 0.18, M(P.steel, { side: THREE.DoubleSide }), 3)
    // 아래층 짙은 입구 + 둥근 차양 띠
    arcWall(PLAZA.r + 0.3, 255, 285, PLAZA_Y, PLAZA_Y + 3.4, M(P.curtainGlass, { metalness: 0.5, roughness: 0.2, side: THREE.DoubleSide }), 3)
    arcWall(PLAZA.r - 0.6, 252, 288, PLAZA_Y + 3.4, PLAZA_Y + 4, M(P.facadeStone, { side: THREE.DoubleSide }), 3)
    const torch = tex(1024, 160, (g, W, H) => {
      g.clearRect(0, 0, W, H)
      g.fillStyle = P.white
      g.font = `700 ${H * 0.6}px serif`
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText('TORCH TRINITY', W / 2, H / 2)
    })
    plane(12, 1.8, basic({ map: torch, transparent: true }), PLAZA.cx, PLAZA_Y + 18.5, PLAZA.cz - PLAZA.r + 0.1, 0)
    // 북쪽 건물 지붕
    const roofSh = new THREE.Shape()
    for (let i = 0; i <= 16; i++) {
      const a = deg(238 + (64 * i) / 16)
      const fn = i === 0 ? 'moveTo' : 'lineTo'
      roofSh[fn](PLAZA.cx + (PLAZA.r + 0.5) * Math.cos(a), -(PLAZA.cz + (PLAZA.r + 0.5) * Math.sin(a)))
    }
    for (let i = 16; i >= 0; i--) {
      const a = deg(238 + (64 * i) / 16)
      roofSh.lineTo(PLAZA.cx + (PLAZA.r + 14) * Math.cos(a), -(PLAZA.cz + (PLAZA.r + 14) * Math.sin(a)))
    }
    const rg = new THREE.ShapeGeometry(roofSh, 2)
    rg.rotateX(-Math.PI / 2)
    mesh(rg, M(P.graniteLight, { roughness: 0.9, side: THREE.DoubleSide }), 0, PLAZA_Y + 24, 0)
    // 유리 뒤 건물 덩어리 (유리판처럼 보이지 않게): 유리 너머 층 바닥판 · 안쪽 벽 · 뒤/옆 벽 · 유리 위 돌 처마
    solidBehind(238, 302, 24, 14)
    arcWall(PLAZA.r + 0.5, 238, 302, PLAZA_Y + 22, PLAZA_Y + 24, stoneFacade(20, 2), 2.4)
    arcWall(PLAZA.r + 3.5, 238, 302, PLAZA_Y, PLAZA_Y + 22, M(P.curtainGlass, { roughness: 0.6, side: THREE.DoubleSide }), 3)
    for (let k = 1; k <= 4; k++) {
      const y = PLAZA_Y + 4.4 * k
      const fl = new THREE.Shape()
      for (let i = 0; i <= 16; i++) {
        const a = deg(238 + (64 * i) / 16)
        const fn = i === 0 ? 'moveTo' : 'lineTo'
        fl[fn](PLAZA.cx + (PLAZA.r + 0.6) * Math.cos(a), -(PLAZA.cz + (PLAZA.r + 0.6) * Math.sin(a)))
      }
      for (let i = 16; i >= 0; i--) {
        const a = deg(238 + (64 * i) / 16)
        fl.lineTo(PLAZA.cx + (PLAZA.r + 3.4) * Math.cos(a), -(PLAZA.cz + (PLAZA.r + 3.4) * Math.sin(a)))
      }
      const fg = new THREE.ShapeGeometry(fl, 2)
      fg.rotateX(-Math.PI / 2)
      mesh(fg, M(P.facadeStone, { roughness: 0.8, side: THREE.DoubleSide }), 0, y, 0)
    }
  }

  return {
    root: S,
    tree: { bulbs: treeBulbs, star: treeStar, sparkles: treeSparkles, base: sparkleBase },
    dispose() {
      S.traverse((o) => {
        const m = o as THREE.Mesh
        if (m.geometry) m.geometry.dispose()
        if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose())
        if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose()
      })
      own.forEach((t) => t.dispose())
      plazaTree.dispose()
    },
  }
}
