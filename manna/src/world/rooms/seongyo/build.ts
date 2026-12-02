/**
 * 1F 선교동 · 두란노홀 건축 — three 객체를 직접 만들어 SeongyoHall 이 <primitive>로 넣는다.
 * 배치는 layout.ts, 색은 palette.ts. 반복 물체(의자·나무·매입등)는 InstancedMesh. 그림자 없음.
 */
import * as THREE from 'three'
import { PALETTE as P, hex } from '../../palette'
import {
  AREAS, CEIL, GLASS_DOORS, HALL_ROWS, HALL_SCREEN, HALL_SECTIONS, PILLAR, PILLAR_R, QT_TABLE, QT_TABLES, TREES, WALLS, YELLOW_BOX,
  type WallKind,
} from './layout'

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

  // ---- 텍스처 ----
  const cobbleT = tex(canvasTex(256, 256, (g, W, H) => {
    g.fillStyle = P.snCobble
    g.fillRect(0, 0, W, H)
    g.fillStyle = P.snCobbleLight
    for (let y = 0; y < H; y += 22) for (let x = (y / 22) % 2 ? 11 : 0; x < W; x += 22) { g.beginPath(); g.ellipse(x + 10, y + 10, 9, 8, 0, 0, Math.PI * 2); g.fill() }
  }))
  const woodT = tex(canvasTex(128, 128, (g, W, H) => {
    g.fillStyle = P.wood
    g.fillRect(0, 0, W, H)
    g.fillStyle = P.woodDeep
    for (let y = 0; y < H; y += 16) g.fillRect(0, y, W, 1)
  }))
  const marbleT = tex(canvasTex(128, 128, (g, W, H) => {
    g.fillStyle = P.cream
    g.fillRect(0, 0, W, H)
    g.strokeStyle = P.stone
    g.lineWidth = 2
    g.strokeRect(0, 0, W, H)
    g.fillStyle = P.dark
    g.beginPath(); g.moveTo(0, -10); g.lineTo(10, 0); g.lineTo(0, 10); g.lineTo(-10, 0); g.fill()
  }))
  const beigeT = tex(canvasTex(128, 128, (g, W, H) => {
    g.fillStyle = P.snBeige
    g.fillRect(0, 0, W, H)
    g.fillStyle = P.snWindow
    g.fillRect(24, 30, 30, 52)
    g.fillRect(74, 30, 30, 52)
    g.fillStyle = P.stone
    g.fillRect(0, 118, W, 10)
  }))
  const floorMat = (t: THREE.Texture, sx: number, sz: number) => {
    const c = t.clone()
    c.repeat.set(sx, sz)
    c.needsUpdate = true
    own.push(c)
    return new THREE.MeshStandardMaterial({ map: c, roughness: 0.85 })
  }

  // ---- 바닥 (칸마다) ----
  const floorKind = (name: string) => {
    if (name === '연결 통로' || name === '두란노 건물 입구' || name === '로비') return marbleT
    if (name === '안뜰') return cobbleT
    if (name === '복도') return woodT
    return null
  }
  for (const a of AREAS) {
    const w = a.x1 - a.x0, d = a.z1 - a.z0
    const t = floorKind(a.name)
    const mat = t ? floorMat(t, w / 2.5, d / 2.5) : M(P.snCarpet)
    if (t) extra.push(mat)
    const f = mesh(new THREE.PlaneGeometry(w, d), mat, (a.x0 + a.x1) / 2, 0.01, (a.z0 + a.z1) / 2)
    f.rotation.x = -Math.PI / 2
  }
  // 둘레 땅
  const ground = mesh(new THREE.PlaneGeometry(80, 100), M(P.snCobble), 0, -0.01, 10)
  ground.rotation.x = -Math.PI / 2

  // ---- 벽 ----
  const wallMat: Record<WallKind, THREE.Material> = {
    white: M(P.white),
    stone: M(P.stone),
    yellow: M(P.snYellow),
    beige: (() => { const m = floorMat(beigeT, 1, 1); extra.push(m); return m })(),
    glass: M(P.snDarkGlass, { roughness: 0.15, metalness: 0.3 }),
  }
  for (const { b, h, kind } of WALLS) {
    const w = b.x1 - b.x0, d = b.z1 - b.z0
    const m = box(w, h, d, wallMat[kind], (b.x0 + b.x1) / 2, h / 2, (b.z0 + b.z1) / 2)
    if (kind === 'beige') {
      // 외벽 창 무늬를 4m 칸으로
      const g = m.geometry as THREE.BoxGeometry
      const uv = g.attributes.uv as THREE.BufferAttribute
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(w, d) / 4, uv.getY(i) * h / 4)
    }
  }
  // 노란 벽 아래 짙은 띠
  for (const { b, kind } of WALLS) if (kind === 'yellow') box(b.x1 - b.x0 + 0.02, 0.15, b.z1 - b.z0 + 0.02, M(P.snYellowDeep), (b.x0 + b.x1) / 2, 0.075, (b.z0 + b.z1) / 2)
  // 복도 손스침 (양옆)
  for (const x of [-2.45, 2.45]) box(0.06, 0.08, 14, M(P.woodDeep), x, 0.95, -7)
  // 유리문 (반투명) + 문 위 띠
  const glassMat = new THREE.MeshStandardMaterial({ color: hex(P.glass), transparent: true, opacity: 0.35, roughness: 0.05 })
  extra.push(glassMat)
  for (const [x, z, w] of GLASS_DOORS) {
    box(w, 2.6, 0.06, glassMat, x, 1.3, z)
    box(w, CEIL - 2.6, 0.3, z > 0 ? M(P.snBeige) : M(P.snYellow), x, (CEIL + 2.6) / 2, z)
  }

  // ---- 천장 (실내) · 연결 통로 어두운 천장 ----
  const ceil = (x0: number, x1: number, z0: number, z1: number, y: number, mat: THREE.Material) => {
    const c = mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), mat, (x0 + x1) / 2, y, (z0 + z1) / 2)
    c.rotation.x = Math.PI / 2
  }
  ceil(-3.1, 3.1, 28, 41, 4.5, M(P.snDarkCeil))
  for (const a of AREAS) if (a.indoor) ceil(a.x0 - 0.4, a.x1 + 0.4, a.z0 - 0.4, a.z1 + 0.4, CEIL, M(P.white))
  // 매입등 (둥근 빛)
  const lamps: Item[] = []
  for (let z = 30; z < 41; z += 3.5) lamps.push({ p: [0, 4.48, z] })
  for (const a of AREAS) if (a.indoor && a.name.length > 3) for (let x = a.x0 + 1.5; x < a.x1; x += 3.5) for (let z = a.z0 + 1.5; z < a.z1; z += 3.5) lamps.push({ p: [x, CEIL - 0.02, z] })
  const lampGeo = new THREE.CircleGeometry(0.18, 16)
  lampGeo.rotateX(Math.PI / 2)
  instanced(lampGeo, basic({ color: hex(P.lamp) }), lamps)
  // 연결 통로 흰 원기둥
  instanced(new THREE.CylinderGeometry(0.45, 0.45, 4.5, 20), M(P.white), [31, 35, 39].map((z) => ({ p: [-2.4, 2.25, z] as [number, number, number] })))

  // ---- 두란노 건물 입구: 나무 차양 · 둥근 계단 · 노란 함 · 간판 ----
  box(8, 0.35, 4, M(P.wood), 0, 3.7, 10)
  const step = mesh(new THREE.CylinderGeometry(5, 5, 0.12, 40, 1, false, -Math.PI / 2, Math.PI), M(P.woodLight), 0, 0.06, 8.3)
  step.rotation.y = 0
  box(1, 1, 1, M(P.goldLight), YELLOW_BOX[0], 0.5, YELLOW_BOX[1])
  sign('두란노 건물 (선교동)', 5, 0.9, P.dark, P.white, 0, 4.4, 8.35)

  // ---- 안뜰 나무 ----
  instanced(new THREE.CylinderGeometry(0.2, 0.3, 2.2), M(P.treeTrunk), TREES.map(([x, z]) => ({ p: [x, 1.1, z] as [number, number, number] })))
  instanced(new THREE.IcosahedronGeometry(1.7, 0), M(P.snLeaf), TREES.map(([x, z]) => ({ p: [x, 3.2, z] as [number, number, number] })))

  // ---- 로비: 나무 기둥 · 게시판 ----
  mesh(new THREE.CylinderGeometry(PILLAR_R, PILLAR_R, CEIL, 24), M(P.wood), PILLAR[0], CEIL / 2, PILLAR[1])
  sign('게시판', 3, 1.6, P.white, P.dark, -11.65, 1.9, 4, Math.PI / 2, 54)
  // 복도 비상구 표지
  sign('비상구', 1, 0.4, P.snExit, P.white, 2.45, 2.4, -9, -Math.PI / 2, 90)

  // ---- 방 간판 (노란 벽 위, 남쪽을 본다) ----
  sign('큐티나눔방', 3.4, 0.7, P.snPurple, P.white, -5, 3.6, -21.95, 0, 80)
  sign('두란노홀', 3.4, 0.7, P.snPurple, P.white, 5, 3.6, -21.95, 0, 80)

  // ---- 큐티나눔방: 테이블 · 둘레 의자 ----
  instanced(new THREE.BoxGeometry(QT_TABLE.w, 0.06, QT_TABLE.d), M(P.white), QT_TABLES.map(([x, z]) => ({ p: [x, QT_TABLE.h, z] as [number, number, number] })))
  instanced(new THREE.BoxGeometry(0.08, QT_TABLE.h, 0.08), M(P.tableLeg), QT_TABLES.flatMap(([x, z]) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => ({ p: [x + sx * (QT_TABLE.w / 2 - 0.1), QT_TABLE.h / 2, z + sz * (QT_TABLE.d / 2 - 0.1)] as [number, number, number] }))))
  instanced(new THREE.BoxGeometry(0.45, 0.45, 0.45), M(P.chair), QT_TABLES.flatMap(([x, z]) => [-0.7, 0.7].flatMap((dx) => [-1.1, 1.1].map((dz) => ({ p: [x + dx, 0.23, z + dz] as [number, number, number] })))))
  sign('오늘의 큐티를 나눠요', 4, 1.2, P.cream, P.dark, -6, 2.2, -33.8, 0, 52)

  // ---- 두란노홀: 화면 · 의자 줄 ----
  sign('만나 예배 · 곧 시작합니다', HALL_SCREEN.w, HALL_SCREEN.h, P.screen, P.white, HALL_SCREEN.x, HALL_SCREEN.y, HALL_SCREEN.z, 0, 40)
  const seats: Item[] = []
  for (const z of HALL_ROWS) for (const [x0, x1] of HALL_SECTIONS) for (let x = x0 + 0.3; x <= x1 - 0.2; x += 0.6) seats.push({ p: [x, 0.25, z] })
  instanced(new THREE.BoxGeometry(0.5, 0.5, 0.5), M(P.armchairWood), seats)
  instanced(new THREE.BoxGeometry(0.5, 0.5, 0.08), M(P.armchairWood), seats.map(({ p }) => ({ p: [p[0], 0.75, p[2] + 0.22] as [number, number, number] })))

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
