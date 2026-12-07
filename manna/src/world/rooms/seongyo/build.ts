/**
 * 1F 선교동 · 두란노홀 건축 — three 객체를 직접 만들어 SeongyoHall 이 <primitive>로 넣는다.
 * 배치는 layout.ts, 색은 palette.ts. 반복 물체(의자·나무·매입등)는 InstancedMesh. 그림자 없음.
 */
import * as THREE from 'three'
import { PALETTE as P, hex } from '../../palette'
import {
  AREAS, B1_CEIL, B1_Y, CEIL, HALL_ROWS, HALL_SECTIONS, PASS_CEIL, PILLAR, PILLAR_R, QT_TABLE, QT_TABLES, STAIR, TREES, TURN, WALLS, WHITE_BOX, YELLOW_BOX,
  FACADES, WINDOW, facadeWindows,
  type WallKind,
} from './layout'
import { addGlassReflection } from '../feat/sojeong/glassReflect'

export interface SeongyoScene {
  root: THREE.Group
  dispose(): void
}

type Item = { p: [number, number, number]; ry?: number; s?: [number, number, number] }

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void, repeat = true) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d')!, w, h)
  const t = new THREE.CanvasTexture(c)
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

export function buildSeongyo(): SeongyoScene {
  const S = new THREE.Group()
  S.name = 'seongyo'
  const own: THREE.Texture[] = []
  const tex = (t: THREE.Texture) => (own.push(t), t)
  const mc = new Map<string, THREE.MeshStandardMaterial>()
  const M = (c: string, o?: THREE.MeshStandardMaterialParameters) => {
    const k = c + (o ? JSON.stringify(Object.keys(o)) + (o.map ? o.map.uuid : '') : '')
    let m = mc.get(k)
    if (!m) mc.set(k, (m = new THREE.MeshStandardMaterial({ color: hex(c), roughness: 0.8, ...o })))
    return m
  }
  const extra: THREE.Material[] = []
  const basic = (o: THREE.MeshBasicMaterialParameters) => { const m = new THREE.MeshBasicMaterial(o); extra.push(m); return m }
  const add = <O extends THREE.Object3D>(o: O) => (S.add(o), o)
  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, ry = 0) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.rotation.y = ry
    return add(m)
  }
  const box = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z)
  const o3 = new THREE.Object3D()
  const instanced = (geo: THREE.BufferGeometry, mat: THREE.Material, items: Item[]) => {
    const im = new THREE.InstancedMesh(geo, mat, Math.max(1, items.length))
    items.forEach(({ p, ry = 0, s = [1, 1, 1] }, i) => {
      o3.position.set(...p)
      o3.rotation.set(0, ry, 0)
      o3.scale.set(...s)
      o3.updateMatrix()
      im.setMatrixAt(i, o3.matrix)
    })
    im.count = items.length
    im.frustumCulled = false
    return add(im)
  }
  /** 글자 판 (ry 0 이면 +z(남)을 본다) */
  const sign = (text: string, w: number, h: number, bg: string, fg: string, x: number, y: number, z: number, ry = 0, size = 64) => {
    const t = tex(canvasTex(512, Math.round((512 * h) / w), (g, W, H) => {
      g.fillStyle = bg
      g.fillRect(0, 0, W, H)
      g.fillStyle = fg
      g.font = `bold ${size}px 'Malgun Gothic', sans-serif`
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText(text, W / 2, H / 2, W - 20)
    }, false))
    return mesh(new THREE.PlaneGeometry(w, h), basic({ map: t }), x, y, z, ry)
  }

  // ---- 텍스처 (영상) ----
  // 안뜰: 부채꼴로 깐 잿빛 사각 돌
  const cobbleT = tex(canvasTex(512, 512, (g, W, H) => {
    g.fillStyle = P.snWindow
    g.fillRect(0, 0, W, H)
    const R = 128
    for (let row = -2; row <= 9; row++) for (let col = -1; col <= 3; col++) {
      const cx = col * 2 * R + (row % 2 ? R : 0), cy = (row * R) / 2
      g.fillStyle = P.snWindow
      g.beginPath(); g.arc(cx, cy + R, R, Math.PI, 0); g.fill()
      for (let r = 14; r < R; r += 18) {
        const n = Math.max(3, Math.round((Math.PI * r) / 20))
        for (let i = 0; i < n; i++) {
          g.strokeStyle = (i + r) % 3 ? P.snCobble : P.snCobbleLight
          g.lineWidth = 15
          g.beginPath(); g.arc(cx, cy + R, r, Math.PI + (i / n) * Math.PI + 0.03, Math.PI + ((i + 1) / n) * Math.PI - 0.03); g.stroke()
        }
      }
    }
  }))
  const grid = (c: string, line: string, dot?: string) => tex(canvasTex(128, 128, (g, W, H) => {
    g.fillStyle = c
    g.fillRect(0, 0, W, H)
    g.strokeStyle = line
    g.lineWidth = 2
    g.strokeRect(0, 0, W, H)
    if (dot) { g.fillStyle = dot; g.fillRect(0, 0, 14, 14) }
  }))
  const tileT = grid(P.graniteLight, P.stone, P.snCobble)
  const carpetT = grid(P.snCarpet, P.snWindow)
  const panelT = grid(P.white, P.stone)
  const woodT = tex(canvasTex(128, 128, (g, W, H) => {
    g.fillStyle = P.woodDeep
    g.fillRect(0, 0, W, H)
    g.fillStyle = P.dark
    for (let y = 0; y < H; y += 16) g.fillRect(0, y, W, 2)
  }))
  const slatT = tex(canvasTex(256, 32, (g, W, H) => {
    g.fillStyle = P.wood
    g.fillRect(0, 0, W, H)
    g.fillStyle = P.woodDeep
    for (let x = 0; x < W; x += 16) g.fillRect(x, 0, 5, H)
  }))
  const beigeT = tex(canvasTex(128, 128, (g, W, H) => {
    g.fillStyle = P.snBeige
    g.fillRect(0, 0, W, H)
    g.fillStyle = P.stone
    g.fillRect(0, 122, W, 6)
    g.fillRect(0, 0, 3, H)
  }))
  const texMat = (t: THREE.Texture, sx: number, sz: number) => {
    const c = t.clone()
    c.repeat.set(sx, sz)
    c.needsUpdate = true
    own.push(c)
    const m = new THREE.MeshStandardMaterial({ map: c, roughness: 0.85 })
    extra.push(m)
    return m
  }
  const flat = (x0: number, x1: number, z0: number, z1: number, y: number, mat: THREE.Material, up = true) => {
    const m = mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), mat, (x0 + x1) / 2, y, (z0 + z1) / 2)
    m.rotation.x = up ? -Math.PI / 2 : Math.PI / 2
  }
  const tiled = (x0: number, x1: number, z0: number, z1: number, y: number, t: THREE.Texture, s: number, up = true) =>
    flat(x0, x1, z0, z1, y, texMat(t, (x1 - x0) / s, (z1 - z0) / s), up)

  // ---- 바닥 ----
  flat(-40, 9, -40, 28, -0.02, M(P.snCobble))
  tiled(-9, 9, 0, 28, 0, cobbleT, 4)
  tiled(-3.6, 3.8, 28, 37, 0.01, tileT, 1.6)
  tiled(9, 23.1, -5, 9, 0.01, tileT, 1.6)
  tiled(31, 34.6, -0.4, 3.6, B1_Y + 0.01, woodT, 2)
  tiled(27.4, 41.3, 3.6, 13.3, B1_Y + 0.01, carpetT, 0.9)
  tiled(41.1, 55, 2, 15, B1_Y + 0.015, carpetT, 0.9)
  tiled(28, 41.3, 13.1, 24, B1_Y + 0.02, carpetT, 0.9)

  // ---- 벽 ----
  const wallMat: Record<WallKind, THREE.Material> = {
    white: M(P.white), cream: M(P.cream), yellow: M(P.snYellow), brown: M(P.woodLight),
    beige: texMat(beigeT, 1, 1),
    glass: M(P.snDarkGlass, { roughness: 0.15, metalness: 0.3 }),
  }
  for (const { b, y0, y1, kind } of WALLS) {
    const w = b.x1 - b.x0, d = b.z1 - b.z0, h = y1 - y0
    const m = box(w, h, d, wallMat[kind], (b.x0 + b.x1) / 2, (y0 + y1) / 2, (b.z0 + b.z1) / 2)
    if (kind === 'beige') {
      const uv = m.geometry.attributes.uv as THREE.BufferAttribute
      const L = Math.max(w, d)
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * L) / 3.4, (uv.getY(i) * h + y0) / 3.4)
    }
    // 노란 벽 검은 걸레받이
    if (kind === 'yellow' && y0 === B1_Y) box(w + 0.04, 0.16, d + 0.04, M(P.hpBase), (b.x0 + b.x1) / 2, y0 + 0.08, (b.z0 + b.z1) / 2)
  }

  // ---- 창문: 흰 틀 + 짙은 유리 두 짝 (자리는 layout facadeWindows) ----
  {
    const frames: Item[] = [], panes: Item[] = []
    for (const f of FACADES) {
      const ry = f.axis === 'x' ? Math.PI / 2 : 0
      const at = (u: number, y: number, off: number): [number, number, number] =>
        f.axis === 'x' ? [f.at + f.out * off, y, u] : [u, y, f.at + f.out * off]
      for (const { u, y } of facadeWindows(f)) {
        frames.push({ p: at(u, y, 0.02), ry })
        for (const du of [-0.345, 0.345]) panes.push({ p: at(u + du, y, 0.045), ry })
      }
    }
    instanced(new THREE.BoxGeometry(WINDOW, WINDOW, 0.04), M(P.white), frames)
    instanced(new THREE.BoxGeometry(0.61, 1.28, 0.02), M(P.snWindow), panes)
  }

  // ---- 연결 통로 끝: 흰 판 천장 · 띠 두른 돌기둥 · 주황 높이 제한 표지 ----
  tiled(-3.6, 3.8, 28, 37, PASS_CEIL, panelT, 1.5, false)
  for (const z of [29.2, 34]) {
    mesh(new THREE.CylinderGeometry(0.5, 0.5, PASS_CEIL, 20), M(P.graniteLight), -3, PASS_CEIL / 2, z)
    for (const y of [0.35, 0.65, 0.95]) mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.1, 20), M(P.snCarpet), -3, y, z)
  }
  box(1.6, 0.3, 0.08, M(P.kidsOrange), 0.4, PASS_CEIL - 0.25, 28.4)
  // 광장 쪽 끝은 밝은 바깥
  mesh(new THREE.PlaneGeometry(7.4, PASS_CEIL), basic({ color: hex(P.passSky) }), 0.1, PASS_CEIL / 2, 37, Math.PI)

  // ---- 안뜰: 북쪽 화단 · 나무 · 뒤 숲 ----
  box(16.4, 0.5, 0.35, M(P.graniteLight), -0.8, 0.25, 0.6)
  instanced(new THREE.CylinderGeometry(0.16, 0.22, 1.6), M(P.treeTrunk), TREES.map(([x, z]) => ({ p: [x, 0.8, z] as [number, number, number] })))
  instanced(new THREE.IcosahedronGeometry(1.5, 1), M(P.snLeaf), TREES.map(([x, z], i) => ({ p: [x, 2, z] as [number, number, number], s: [1, 0.8 + (i % 3) * 0.2, 1] as [number, number, number] })))
  instanced(new THREE.IcosahedronGeometry(4, 1), M(P.snLeaf), [[-13, -2], [-18, -8], [-22, 0], [-14, 3]].map(([x, z], i) => ({ p: [x, 4 + (i % 2) * 3, z] as [number, number, number], s: [1, 1.5, 1] as [number, number, number] })))

  // ---- 입구: 둥근 돌 단 · 나무 차양 · 유리문 · 노란 함 ----
  mesh(new THREE.CylinderGeometry(5, 5, 0.06, 40, 1, false, Math.PI, Math.PI), M(P.hpFloor), 9, 0.03, 3.5)
  box(5.4, 0.5, 9, M(P.snDarkCeil), 6.3, 3.5, 3)
  tiled(3.6, 9, -1.5, 7.5, 3.24, woodT, 2, false)
  box(0.3, 3.3, 0.3, M(P.dark), 4.2, 1.65, -1)
  const glassMat = new THREE.MeshStandardMaterial({ color: hex(P.glass), transparent: true, opacity: 0.3, roughness: 0.05, depthWrite: false })
  extra.push(glassMat)
  for (const z of [2.2, 4.8]) {
    // 입구 유리문: 안쪽(+x, 로비)을 보는 면에 앞 풍경이 비친다
    const g = new THREE.Group()
    g.rotation.y = Math.PI / 2
    box(0.06, 3.1, 1, glassMat, 9.15, 1.55, z).add(g)
    addGlassReflection(g, 1, 3.1, { front: 0.03, opacity: 0.3 })
  }
  for (const z of [1.7, 2.7, 4.3, 5.3]) box(0.12, 3.2, 0.1, M(P.dark), 9.15, 1.6, z)
  box(1, 0.6, 0.6, M(P.goldLight), YELLOW_BOX[0], 0.3, YELLOW_BOX[1])
  sign('두란노홀 · 큐티나눔방', 3.4, 0.5, P.dark, P.white, 3.56, 3.5, 3.5, -Math.PI / 2, 44)

  // ---- 로비: 나무 살 기둥 · 갈색 게시판 벽 · 천장 ----
  tiled(9, 23.3, -5, 9, CEIL, panelT, 1.5, false)
  mesh(new THREE.CylinderGeometry(PILLAR_R, PILLAR_R, CEIL, 40, 1, true), texMat(slatT, 4, 1), PILLAR[0], CEIL / 2, PILLAR[1])
  mesh(new THREE.CylinderGeometry(PILLAR_R + 0.08, PILLAR_R + 0.08, 0.35, 40), M(P.stone), PILLAR[0], 0.175, PILLAR[1])
  sign('1 층   안 내 게 시 판', 4, 0.4, P.goldLight, P.dark, 22.96, 3.1, 6, -Math.PI / 2, 30)
  box(0.06, 1.9, 4.2, M(P.white), 22.95, 1.75, 6)
  for (let i = 0; i < 6; i++) box(0.02, 0.6, 0.45, M(P.stone), 22.9, 2.1 - (i % 2) * 0.8, 4.5 + Math.floor(i / 2) * 1.4)
  sign('↓ B1 두란노홀', 1.8, 0.45, P.snPurple, P.white, 22.96, 3.5, 1.6, -Math.PI / 2, 60)

  // ---- 계단: 나무 단 · 금속 단끝 · 양옆 난간 ----
  const tread = (STAIR.x1 - STAIR.x0) / STAIR.n
  const steps = Array.from({ length: STAIR.n }, (_, i) => ({ x: STAIR.x0 + (i + 0.5) * tread, y: (B1_Y * (i + 1)) / STAIR.n }))
  const zm = (STAIR.z0 + STAIR.z1) / 2, sw = STAIR.z1 - STAIR.z0
  instanced(new THREE.BoxGeometry(tread, 0.3, sw), M(P.woodDeep), steps.map((s) => ({ p: [s.x, s.y - 0.15, zm] as [number, number, number] })))
  instanced(new THREE.BoxGeometry(0.06, 0.03, sw), M(P.steel), steps.map((s) => ({ p: [s.x + tread / 2 - 0.03, s.y + 0.015, zm] as [number, number, number] })))
  const slope = Math.atan2(B1_Y, STAIR.x1 - STAIR.x0), run = Math.hypot(B1_Y, STAIR.x1 - STAIR.x0)
  for (const z of [0.12, 3]) {
    const r = box(run, 0.06, 0.06, M(P.steel), (STAIR.x0 + STAIR.x1) / 2, B1_Y / 2 + 0.95, z)
    r.rotation.z = slope
  }
  instanced(new THREE.BoxGeometry(0.04, 0.95, 0.04), M(P.steel), steps.map((s) => ({ p: [s.x, s.y + 0.48, 3] as [number, number, number] })))
  flat(23, 35, -0.4, 3.6, CEIL, M(P.cream), false)
  // 둥근 벽 계단참: 흰 벽 · 검은 세로 줄 · 튀어나온 아래 턱 · 비상구등
  const curve = (r: number, y0: number, y1: number, mat: THREE.Material) =>
    mesh(new THREE.CylinderGeometry(r, r, y1 - y0, 28, 1, true, Math.PI / 2, Math.PI / 2), mat, TURN.x, (y0 + y1) / 2, TURN.z)
  const inside = new THREE.MeshStandardMaterial({ color: hex(P.cream), side: THREE.DoubleSide, roughness: 0.85 })
  const base = new THREE.MeshStandardMaterial({ color: hex(P.hpBase), side: THREE.DoubleSide })
  extra.push(inside, base)
  curve(TURN.r + 0.15, B1_Y, CEIL, inside)
  curve(TURN.r, B1_Y, B1_Y + 1.3, inside)
  curve(TURN.r - 0.02, B1_Y, B1_Y + 0.16, base)
  curve(TURN.r - 0.02, B1_Y + 1.28, B1_Y + 1.34, base)
  for (const a of [0.25, 0.65, 1.05, 1.45]) box(0.07, 3, 0.07, M(P.hpBase), TURN.x + Math.sin(a) * (TURN.r + 0.1), B1_Y + 2.8, TURN.z - Math.cos(a) * (TURN.r + 0.1))
  sign('비상구', 0.7, 0.3, P.snExit, P.white, TURN.x + Math.sin(0.85) * (TURN.r - 0.06), B1_Y + 0.9, TURN.z - Math.cos(0.85) * (TURN.r - 0.06), -0.85, 110)
  // 열린 흰 문
  const leaf = box(1.1, 2.3, 0.06, M(P.white), 34.3, B1_Y + 1.15, 3.95)
  leaf.rotation.y = -0.3

  // ---- B1 천장 · 방 문 ----
  for (const a of AREAS) if (a.ceil === B1_CEIL && !a.name.endsWith('문')) tiled(a.x0 - 0.7, a.x1 + 0.7, a.z0 - 0.4, a.z1 + 0.6, B1_CEIL, panelT, 1.5, false)
  // 큐티나눔방 흰 문(열림) · 보라 명패 · B1 안내도
  for (const x of [35, 37]) box(0.14, 2.4, 0.4, M(P.white), x, B1_Y + 1.2, 13.15)
  const qt = box(1.5, 2.3, 0.06, M(P.white), 34.7, B1_Y + 1.15, 14)
  qt.rotation.y = Math.PI / 2
  sign('큐티나눔방', 0.9, 0.4, P.snPurple, P.white, 37.7, B1_Y + 1.8, 12.96, Math.PI, 84)
  sign('B1  안내도', 1.5, 0.4, P.snPurple, P.white, 33.2, B1_Y + 2.3, 12.95, Math.PI, 70)
  box(1.5, 1.5, 0.04, M(P.white), 33.2, B1_Y + 1.35, 12.97)
  const plan = box(0.6, 0.45, 0.02, M(P.stone), 33.1, B1_Y + 1.5, 12.94)
  plan.rotation.z = 0.7
  // 두란노홀 유리문: 금속 틀 · 푸른 유리 · 손잡이 · 명패 · 흰 상자
  for (const z of [6.9, 10.1]) box(0.4, 2.6, 0.16, M(P.steel), 41.15, B1_Y + 1.3, z)
  box(0.42, 0.18, 3.2, M(P.steel), 41.15, B1_Y + 2.55, 8.5)
  const blue = new THREE.MeshStandardMaterial({ color: hex(P.carBaby), transparent: true, opacity: 0.45, roughness: 0.1, depthWrite: false })
  extra.push(blue)
  {
    // 두란노홀 유리문: 계단 쪽(-x)을 보는 면에 앞 풍경이 비친다
    const g = new THREE.Group()
    g.rotation.y = -Math.PI / 2
    box(0.05, 2.5, 3, blue, 41.15, B1_Y + 1.25, 8.5).add(g)
    addGlassReflection(g, 3, 2.5, { front: 0.025, opacity: 0.35 })
  }
  box(0.06, 0.05, 1, M(P.steel), 41, B1_Y + 1.05, 8.9)
  sign('두란노홀', 0.9, 0.4, P.snPurple, P.white, 40.96, B1_Y + 1.8, 6.2, -Math.PI / 2, 90)
  box(0.8, 0.6, 1.2, M(P.white), WHITE_BOX[0], B1_Y + 0.3, WHITE_BOX[1])

  // ---- 큐티나눔방 ----
  instanced(new THREE.BoxGeometry(QT_TABLE.w, 0.06, QT_TABLE.d), M(P.white), QT_TABLES.map(([x, z]) => ({ p: [x, B1_Y + QT_TABLE.h, z] as [number, number, number] })))
  instanced(new THREE.BoxGeometry(0.3, QT_TABLE.h, 0.8), M(P.tableLeg), QT_TABLES.map(([x, z]) => ({ p: [x, B1_Y + QT_TABLE.h / 2, z] as [number, number, number] })))
  instanced(new THREE.BoxGeometry(0.45, 0.45, 0.45), M(P.chair), QT_TABLES.flatMap(([x, z]) => [-0.7, 0.7].flatMap((dx) => [-1.1, 1.1].map((dz) => ({ p: [x + dx, B1_Y + 0.23, z + dz] as [number, number, number] })))))
  sign('오늘의 큐티를 나눠요', 4, 1.2, P.cream, P.dark, 34.5, B1_Y + 1.9, 23.96, Math.PI, 52)

  // ---- 두란노홀: 동쪽 화면 · 의자 줄 ----
  sign('만나 예배 · 곧 시작합니다', 5.6, 2.2, P.screen, P.white, 54.96, B1_Y + 1.8, 8.5, -Math.PI / 2, 40)
  const seats: Item[] = []
  for (const x of HALL_ROWS) for (const [z0, z1] of HALL_SECTIONS) for (let z = z0 + 0.3; z <= z1 - 0.2; z += 0.6) seats.push({ p: [x, B1_Y + 0.25, z] })
  instanced(new THREE.BoxGeometry(0.5, 0.5, 0.5), M(P.armchairWood), seats)
  instanced(new THREE.BoxGeometry(0.08, 0.5, 0.5), M(P.armchairWood), seats.map(({ p }) => ({ p: [p[0] - 0.22, p[1] + 0.5, p[2]] as [number, number, number] })))

  // ---- 둥근 매입등 ----
  const lamps: Item[] = []
  for (const a of AREAS) if (a.indoor && a.x1 - a.x0 > 5 && a.z1 - a.z0 > 5) for (let x = a.x0 + 1.5; x < a.x1; x += 3.2) for (let z = a.z0 + 1.5; z < a.z1; z += 3.2) lamps.push({ p: [x, a.ceil - 0.02, z] })
  const lampGeo = new THREE.CircleGeometry(0.2, 16)
  lampGeo.rotateX(Math.PI / 2)
  instanced(lampGeo, basic({ color: hex(P.lamp) }), lamps)

  return {
    root: S,
    dispose() {
      S.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.InstancedMesh) o.geometry.dispose()
        if (o instanceof THREE.InstancedMesh) o.dispose()
      })
      mc.forEach((m) => m.dispose())
      extra.forEach((m) => m.dispose())
      own.forEach((t) => t.dispose())
    },
  }
}
