/**
 * 1층 로비 건축 — 사랑홀 build.ts 와 같은 방식: three 객체를 직접 만들어 LobbyHall 이 <primitive>로 넣는다.
 * 배치는 layout.ts, 색은 palette.ts, 무늬는 textures.ts. 반복 물체는 InstancedMesh.
 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { PALETTE as P, hex } from '../../palette'
import {
  BALCONY_H, BALCONY_TOP, CABINET, CABINETS_X, CHAIRS_X, CHAIR_Z, COLUMNS, COLUMN_R, DOWN, HALF_D, HALF_W,
  HALL_DOORS_X, INFO_TABLE, INFO_TABLES, MEDALLION, RACK, RACKS_X, REVOLVING, REVOLVING_GAP, SPIRAL, STANCHION_LINES, WEST_H,
  balconyEdge, underBalcony,
} from './layout'
import { FLOOR_TILE_M, makeLobbyTextures } from './textures'

export interface LobbyScene {
  root: THREE.Group
  /** 회전문 묶음: 카메라가 남쪽 유리벽 밖이면 숨긴다 */
  revolving: THREE.Group
  dispose(): void
}

export function buildLobby(): LobbyScene {
  const S = new THREE.Group()
  S.name = 'lobby'
  const T = makeLobbyTextures()

  // ---------- 헬퍼 ----------
  const mc = new Map<string, THREE.MeshStandardMaterial>()
  const M = (c: string, o?: THREE.MeshStandardMaterialParameters) => {
    const k = c + (o ? JSON.stringify(o) : '')
    let m = mc.get(k)
    if (!m) mc.set(k, (m = new THREE.MeshStandardMaterial({ color: hex(c), roughness: 0.75, ...o })))
    return m
  }
  const add = <O extends THREE.Object3D>(o: O, p: THREE.Object3D = S) => (p.add(o), o)
  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0, ry = 0) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.rotation.y = ry
    return add(m)
  }
  const box = (w: number, h: number, d: number, mat: THREE.Material | THREE.Material[], x: number, y: number, z: number, ry = 0) =>
    mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, ry)
  /** 세운 평면 (ry 0 이면 +z 를 본다) */
  const plane = (w: number, h: number, mat: THREE.Material, x: number, y: number, z: number, ry = 0) =>
    mesh(new THREE.PlaneGeometry(w, h), mat, x, y, z, ry)
  const o3 = new THREE.Object3D()
  const instanced = (geo: THREE.BufferGeometry, mat: THREE.Material, items: { p: [number, number, number]; ry?: number; s?: [number, number, number] }[]) => {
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
  const tube = (pts: THREE.Vector3[], r: number, mat: THREE.Material, closed = false) =>
    add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), Math.max(8, pts.length * 3), r, 6, closed), mat))
  const basic = (o: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial(o)

  const wood = M(P.wood, { roughness: 0.55 })
  const woodLight = M(P.woodLight, { roughness: 0.55 })
  const woodDeep = M(P.woodDeep, { roughness: 0.6 })
  const gold = M(P.gold, { metalness: 0.6, roughness: 0.35 })
  const dark = M(P.dark, { roughness: 0.7 })
  const glass = new THREE.MeshStandardMaterial({
    color: hex(P.glass), transparent: true, opacity: 0.22, roughness: 0.1, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false,
  })

  // ===== 바닥: 베이지 돌 + 고동 마름모, 계단실 자리만 뚫는다 =====
  const fs = new THREE.Shape()
  fs.moveTo(-HALF_W, -HALF_D); fs.lineTo(HALF_W, -HALF_D); fs.lineTo(HALF_W, HALF_D); fs.lineTo(-HALF_W, HALF_D); fs.closePath()
  // 모양 좌표 (x, -z)
  const hole = new THREE.Path()
  hole.moveTo(DOWN.x0, -DOWN.z0); hole.lineTo(DOWN.x1, -DOWN.z0); hole.lineTo(DOWN.x1, -DOWN.z1); hole.lineTo(DOWN.x0, -DOWN.z1); hole.closePath()
  fs.holes.push(hole)
  T.floor.repeat.set(1 / FLOOR_TILE_M, 1 / FLOOR_TILE_M) // ShapeGeometry UV = 미터 좌표
  const floor = new THREE.Mesh(new THREE.ShapeGeometry(fs), new THREE.MeshStandardMaterial({ map: T.floor, roughness: 0.32, metalness: 0.05 }))
  floor.rotation.x = -Math.PI / 2
  add(floor)
  // 가운데 고동 둥근 무늬
  const med = new THREE.Mesh(
    new THREE.PlaneGeometry(MEDALLION.r * 2, MEDALLION.r * 2),
    new THREE.MeshStandardMaterial({ map: T.medallion, transparent: true, roughness: 0.32, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
  )
  med.rotation.x = -Math.PI / 2
  med.position.set(MEDALLION.x, 0.004, MEDALLION.z)
  add(med)

  // ===== 벽: 나무 판넬 (북·서·동), 남쪽은 유리 커튼월 =====
  const disposables: THREE.Texture[] = []
  const panelMat = (len: number) => {
    const t = T.panel.clone()
    t.needsUpdate = true
    t.repeat.set(len / 1.2, WEST_H / 3)
    disposables.push(t)
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })
  }
  plane(HALF_W * 2, WEST_H, panelMat(HALF_W * 2), 0, WEST_H / 2, -HALF_D) // 북
  plane(HALF_D * 2, WEST_H, panelMat(HALF_D * 2), -HALF_W, WEST_H / 2, 0, Math.PI / 2) // 서
  plane(HALF_D * 2, WEST_H, panelMat(HALF_D * 2), HALF_W, WEST_H / 2, 0, -Math.PI / 2) // 동
  // 걸레받이 + 발코니 높이 몰딩
  box(HALF_W * 2, 0.16, 0.04, woodDeep, 0, 0.08, -HALF_D + 0.02)
  box(0.04, 0.16, HALF_D * 2, woodDeep, -HALF_W + 0.02, 0.08, 0)
  box(0.04, 0.16, HALF_D * 2, woodDeep, HALF_W - 0.02, 0.08, 0)
  box(HALF_W * 2, 0.14, 0.08, gold, 0, BALCONY_H + 0.9, -HALF_D + 0.04)
  box(0.08, 0.14, HALF_D * 2, gold, -HALF_W + 0.04, BALCONY_H + 0.9, 0)
  // 남쪽 유리 커튼월 (낮 하늘이 비친다) + 아래 나무 턱
  {
    // 회전문 자리만 뚫린 유리벽 (모양 좌표 = 벽 밖에서 본 x, 안에서는 거울) — UV 는 미터 좌표라 텍스처를 벽 전체에 맞춘다
    const { x0, x1, h } = REVOLVING_GAP
    const cs = new THREE.Shape()
    cs.moveTo(-HALF_W, 0); cs.lineTo(-x1, 0); cs.lineTo(-x1, h); cs.lineTo(-x0, h); cs.lineTo(-x0, 0)
    cs.lineTo(HALF_W, 0); cs.lineTo(HALF_W, WEST_H); cs.lineTo(-HALF_W, WEST_H); cs.closePath()
    T.curtain.repeat.set(1 / (HALF_W * 2), 1 / WEST_H)
    T.curtain.offset.set(0.5, 0)
    mesh(new THREE.ShapeGeometry(cs), basic({ map: T.curtain }), 0, 0, HALF_D, Math.PI)
    // 회전문 너머 바깥 풍경
    const out = T.curtain.clone()
    out.needsUpdate = true
    out.repeat.set(0.18, 0.4)
    out.offset.set(0.3, 0)
    disposables.push(out)
    plane(6, 3.6, basic({ map: out }), REVOLVING.x, 1.8, HALF_D + 3.4, Math.PI)
  }
  for (const [a, b] of [[-HALF_W, REVOLVING_GAP.x0], [REVOLVING_GAP.x1, HALF_W]]) box(b - a, 0.35, 0.3, woodDeep, (a + b) / 2, 0.175, HALF_D - 0.15)

  // ===== 천장: 복층 9m + 동그란 매입등 줄 =====
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(HALF_W * 2, HALF_D * 2), M(P.cream, { roughness: 0.95 }))
  ceil.rotation.x = Math.PI / 2
  ceil.position.y = WEST_H
  add(ceil)

  // ===== 2층 발코니 (곡선 띠) =====
  const edge = balconyEdge()
  const bs = new THREE.Shape()
  bs.moveTo(edge[0][0], -edge[0][1])
  for (const [x, z] of edge.slice(1)) bs.lineTo(x, -z)
  bs.lineTo(HALF_W, HALF_D) // (18,-14) 모양 좌표
  bs.closePath()
  const slab = new THREE.Mesh(
    new THREE.ExtrudeGeometry(bs, { depth: BALCONY_TOP - BALCONY_H, bevelEnabled: false, curveSegments: 24 }),
    [M(P.cream, { roughness: 0.95, side: THREE.DoubleSide }), M(P.woodLight, { roughness: 0.6 })],
  )
  slab.rotation.x = -Math.PI / 2
  slab.position.y = BALCONY_H
  add(slab)
  // 띠 위아래 금색 줄
  const edgeAt = (y: number) => edge.map(([x, z]) => new THREE.Vector3(x, y, z))
  tube(edgeAt(BALCONY_H + 0.04), 0.06, gold)
  tube(edgeAt(BALCONY_TOP - 0.04), 0.04, gold)
  // 2층 유리 난간 + 금색 손잡이
  {
    const pts = edge
    const pos: number[] = []
    const idx: number[] = []
    pts.forEach(([x, z], i) => {
      pos.push(x, BALCONY_TOP, z, x, BALCONY_TOP + 1.05, z)
      if (i > 0) {
        const a = (i - 1) * 2
        idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
      }
    })
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    add(new THREE.Mesh(g, glass))
    tube(pts.map(([x, z]) => new THREE.Vector3(x, BALCONY_TOP + 1.05, z)), 0.045, gold)
  }

  // 매입등: 복층 천장(9m)과 발코니 밑(4.6m)
  {
    const high: { p: [number, number, number] }[] = []
    const low: { p: [number, number, number] }[] = []
    for (let x = -16; x <= 16; x += 2.6)
      for (let z = -12.4; z <= 12.4; z += 2.6) {
        if (underBalcony(x, z)) low.push({ p: [x, BALCONY_H - 0.005, z] })
        else high.push({ p: [x, WEST_H - 0.005, z] })
      }
    const dl = new THREE.CircleGeometry(0.16, 14)
    dl.rotateX(Math.PI / 2)
    const lamp = basic({ color: hex(P.light) })
    instanced(dl, lamp, high)
    instanced(dl, lamp, low)
  }

  // ===== 사랑홀 나무 양문 3개 (가운데 정문 강조) + 금색 장식 판넬 =====
  const doorMat = new THREE.MeshStandardMaterial({ map: T.door, roughness: 0.55 })
  const goldMat = new THREE.MeshStandardMaterial({ map: T.goldPanel, roughness: 0.4, metalness: 0.35 })
  for (const x of HALL_DOORS_X) {
    const main = x === 0
    const w = main ? 2.8 : 2.4, h = main ? 3.4 : 3.1
    const z = -HALF_D
    box(w + 0.4, h + 0.2, 0.16, woodDeep, x, (h + 0.2) / 2, z + 0.08) // 문틀
    plane(w, h, doorMat, x, h / 2, z + 0.17)
    // 금색 장식 판넬 (정문은 크게, 발코니 밑 동쪽 문은 낮게)
    const gh = main ? 1.9 : 1.0
    box(w + 0.4, gh + 0.2, 0.12, main ? gold : woodDeep, x, h + 0.3 + gh / 2, z + 0.06)
    plane(w, gh, goldMat, x, h + 0.3 + gh / 2, z + 0.13)
    // 문 앞 짙은 돌 문턱
    const th = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.4, 1.1), dark)
    th.rotation.x = -Math.PI / 2
    th.position.set(x, 0.006, z + 0.6)
    add(th)
  }
  // 정문 위 '사랑홀'
  plane(3.4, 0.85, basic({ map: T.sign('사랑홀', { bg: P.dark, fg: P.goldLight, w: 512, h: 128 }) }), 0, 6.3, -HALF_D + 0.08)

  // ===== 문 사이 나무 장 + TV =====
  {
    const { w, d, h } = CABINET
    const z = -HALF_D + d / 2
    instanced(new THREE.BoxGeometry(w, h, d), wood, CABINETS_X.map((x) => ({ p: [x, h / 2, z] })))
    instanced(new THREE.BoxGeometry(w + 0.1, 0.06, d + 0.08), woodLight, CABINETS_X.map((x) => ({ p: [x, h + 0.03, z] })))
    instanced(new THREE.PlaneGeometry(w - 0.2, h - 0.25), doorMat, CABINETS_X.map((x) => ({ p: [x, h / 2 + 0.03, z + d / 2 + 0.005] })))
    // TV: 받침 + 검은 테두리 + 화면 (화면마다 다른 안내 글씨)
    instanced(new THREE.BoxGeometry(0.3, 0.06, 0.22), dark, CABINETS_X.map((x) => ({ p: [x, h + 0.09, z] })))
    instanced(new THREE.BoxGeometry(1.46, 0.86, 0.06), M('#1c1a18', { roughness: 0.4 }), CABINETS_X.map((x) => ({ p: [x, h + 0.56, z] })))
    CABINETS_X.forEach((x, i) => plane(1.36, 0.765, basic({ map: T.tv[i % T.tv.length] }), x, h + 0.56, z + 0.035))
  }
  // 서쪽 벽 걸이 TV
  box(0.06, 1.0, 1.7, M('#1c1a18', { roughness: 0.4 }), -HALF_W + 0.04, 2.7, -6)
  plane(1.6, 0.9, basic({ map: T.tv[3] }), -HALF_W + 0.08, 2.7, -6, Math.PI / 2)

  // ===== 빨간 줄 차단봉 (장식) =====
  {
    const post = mergeGeometries([
      new THREE.CylinderGeometry(0.17, 0.19, 0.04, 16).translate(0, 0.02, 0),
      new THREE.CylinderGeometry(0.03, 0.03, 0.92, 8).translate(0, 0.48, 0),
      new THREE.SphereGeometry(0.05, 10, 8).translate(0, 0.96, 0),
    ])!
    const posts = STANCHION_LINES.flatMap(([x0, x1, z]) => [{ p: [x0, 0, z] as [number, number, number] }, { p: [x1, 0, z] as [number, number, number] }])
    instanced(post, M('#b8b2a6', { metalness: 0.8, roughness: 0.25 }), posts)
    const rope = M(P.rope, { roughness: 0.6 })
    for (const [x0, x1, z] of STANCHION_LINES) {
      const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x0, 0.9, z), new THREE.Vector3((x0 + x1) / 2, 0.62, z), new THREE.Vector3(x1, 0.9, z))
      add(new THREE.Mesh(new THREE.TubeGeometry(c, 12, 0.025, 6), rope))
    }
  }

  // ===== 주보·전단 꽂이 =====
  {
    const { w, d, h } = RACK
    const z = -HALF_D + d / 2
    instanced(new THREE.BoxGeometry(w, h, d), woodDeep, RACKS_X.map((x) => ({ p: [x, h / 2, z] })))
    const front = new THREE.PlaneGeometry(w - 0.06, h - 0.1)
    front.rotateX(-0.12)
    instanced(front, new THREE.MeshStandardMaterial({ map: T.brochures, roughness: 0.7 }), RACKS_X.map((x) => ({ p: [x, h / 2, z + d / 2 + 0.06] })))
  }

  // ===== 정문 양옆 하얀 안내 테이블 =====
  {
    const { w, d, h } = INFO_TABLE
    const white = M(P.white, { roughness: 0.5 })
    instanced(new THREE.BoxGeometry(w, 0.05, d), white, INFO_TABLES.map(([x, z]) => ({ p: [x, h, z] })))
    instanced(new THREE.BoxGeometry(w - 0.1, 0.4, 0.03), white, INFO_TABLES.map(([x, z]) => ({ p: [x, h - 0.25, z - d / 2 + 0.05] })))
    const legs = INFO_TABLES.flatMap(([x, z]) => [-1, 1].flatMap((sx) => [-1, 1].map((sz) => ({ p: [x + sx * (w / 2 - 0.08), h / 2, z + sz * (d / 2 - 0.08)] as [number, number, number] }))))
    instanced(new THREE.CylinderGeometry(0.02, 0.02, h, 6), M('#8d8780', { metalness: 0.6, roughness: 0.4 }), legs)
    // 주보 더미
    const stacks = INFO_TABLES.flatMap(([x, z]) => [-0.6, -0.1, 0.45].map((dx, i) => ({ p: [x + dx, h + 0.04 + i * 0.005, z] as [number, number, number], ry: (i - 1) * 0.08 })))
    instanced(new THREE.BoxGeometry(0.32, 0.04, 0.45), M('#e8eef6', { roughness: 0.8 }), stacks)
  }

  // ===== 세로 홈 나무 원기둥 =====
  {
    const shaft = new THREE.CylinderGeometry(COLUMN_R, COLUMN_R, 1, 48, 1, true)
    shaft.translate(0, 0.5, 0)
    T.column.repeat.set(1, 1)
    const items = COLUMNS.map(([x, z]) => ({ p: [x, 0, z] as [number, number, number], s: [1, underBalcony(x, z) ? BALCONY_H : WEST_H, 1] as [number, number, number] }))
    instanced(shaft, new THREE.MeshStandardMaterial({ map: T.column, roughness: 0.5 }), items)
    instanced(new THREE.CylinderGeometry(COLUMN_R + 0.1, COLUMN_R + 0.12, 0.45, 32), M(P.granite, { roughness: 0.35 }), COLUMNS.map(([x, z]) => ({ p: [x, 0.225, z] })))
    instanced(new THREE.CylinderGeometry(COLUMN_R + 0.06, COLUMN_R + 0.06, 0.12, 32), gold, COLUMNS.map(([x, z]) => ({ p: [x, 0.5, z] })))
  }

  // ===== 창가 크림 1인 의자 =====
  {
    const chair = mergeGeometries([
      new THREE.BoxGeometry(0.78, 0.26, 0.72).translate(0, 0.3, 0),
      new THREE.BoxGeometry(0.78, 0.62, 0.16).translate(0, 0.62, 0.3),
      new THREE.BoxGeometry(0.1, 0.22, 0.66).translate(-0.36, 0.52, 0.02),
      new THREE.BoxGeometry(0.1, 0.22, 0.66).translate(0.36, 0.52, 0.02),
      new THREE.BoxGeometry(0.66, 0.17, 0.6).translate(0, 0.085, 0),
    ])!
    instanced(chair, M(P.chair, { roughness: 0.8 }), CHAIRS_X.map((x) => ({ p: [x, 0, CHAIR_Z] })))
  }

  // ===== 회전문 (유리벽 밖에서 카메라가 들여다볼 땐 LobbyHall 이 숨긴다) =====
  const revolving = add(new THREE.Group())
  revolving.name = 'revolving-door'
  {
    const { x, z, r } = REVOLVING
    const bronze = M('#6d5638', { metalness: 0.5, roughness: 0.4 })
    const R = revolving
    add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 2.4, 40, 1, true), glass), R).position.set(x, 1.2, z)
    add(new THREE.Mesh(new THREE.CylinderGeometry(r + 0.12, r + 0.12, 0.3, 40), bronze), R).position.set(x, 2.55, z)
    add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.4, 0.1), bronze), R).position.set(x, 1.2, z)
    for (let i = 0; i < 4; i++) {
      const g = add(new THREE.Group(), R)
      g.position.set(x, 0, z)
      g.rotation.y = Math.PI / 4 + (i * Math.PI) / 2
      add(new THREE.Mesh(new THREE.BoxGeometry(r - 0.08, 2.2, 0.03), glass), g).position.set((r - 0.08) / 2, 1.15, 0)
      add(new THREE.Mesh(new THREE.BoxGeometry(r - 0.08, 0.06, 0.06), bronze), g).position.set((r - 0.08) / 2, 0.12, 0)
      add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.2, 0.05), bronze), g).position.set(r - 0.1, 1.15, 0)
    }
    const base = new THREE.Mesh(new THREE.CircleGeometry(r, 40), M(P.dark, { roughness: 0.6 }))
    base.rotation.x = -Math.PI / 2
    base.position.set(x, 0.005, z)
    add(base, R)
  }

  // ===== 올라가는 큰 곡선 계단 (유리 난간 + 금색 손잡이, 둥근 밑면) — 2층은 준비 중 =====
  {
    const { cx, cz, rIn, rOut, a0, a1, steps } = SPIRAL
    const ang = (t: number) => a0 + (a1 - a0) * t
    const at = (r: number, t: number, y: number) => new THREE.Vector3(cx + Math.cos(ang(t)) * r, y, cz + Math.sin(ang(t)) * r)
    const top = (t: number) => t * BALCONY_TOP
    const rm = (rIn + rOut) / 2
    const run = (Math.abs(a1 - a0) * rm) / steps
    instanced(
      new THREE.BoxGeometry(rOut - rIn, 0.2, run + 0.06),
      M(P.stone, { roughness: 0.4 }),
      Array.from({ length: steps }, (_, i) => {
        const t = (i + 0.5) / steps
        const p = at(rm, t, top((i + 1) / steps) - 0.1)
        return { p: [p.x, p.y, p.z] as [number, number, number], ry: -ang(t) }
      }),
    )
    // 리본 면: (r0, y0(t)) → (r1, y1(t))
    const ribbon = (r0: number, y0: (t: number) => number, r1: number, y1: (t: number) => number, mat: THREE.Material, n = 72) => {
      const pos: number[] = []
      const idx: number[] = []
      for (let i = 0; i <= n; i++) {
        const t = i / n
        const p = at(r0, t, y0(t)), q = at(r1, t, y1(t))
        pos.push(p.x, p.y, p.z, q.x, q.y, q.z)
        if (i > 0) {
          const a = (i - 1) * 2
          idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
        }
      }
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      g.setIndex(idx)
      g.computeVertexNormals()
      return add(new THREE.Mesh(g, mat))
    }
    const under = (t: number) => Math.max(0.02, top(t) - 0.55)
    const side = M(P.cream, { roughness: 0.85, side: THREE.DoubleSide })
    ribbon(rIn, under, rOut, under, side) // 둥근 밑면
    ribbon(rOut, under, rOut, (t) => top(t) + 0.05, M(P.woodLight, { roughness: 0.55, side: THREE.DoubleSide })) // 바깥 옆판
    ribbon(rIn, under, rIn, (t) => top(t) + 0.05, M(P.woodLight, { roughness: 0.55, side: THREE.DoubleSide })) // 안쪽 옆판
    for (const r of [rOut - 0.05, rIn + 0.05]) {
      ribbon(r, (t) => top(t) + 0.05, r, (t) => top(t) + 1.0, glass)
      tube(Array.from({ length: 40 }, (_, i) => at(r, i / 39, top(i / 39) + 1.0)), 0.045, gold)
    }
    // 계단 발치: 빨간 줄 + '2층은 준비 중' 작은 표지
    const tf = -0.03
    const p1 = at(rIn - 0.1, tf, 0), p2 = at(rOut + 0.1, tf, 0)
    const post = new THREE.CylinderGeometry(0.03, 0.03, 0.95, 8)
    const steel = M('#b8b2a6', { metalness: 0.8, roughness: 0.25 })
    for (const p of [p1, p2]) mesh(post, steel, p.x, 0.475, p.z)
    const mid = p1.clone().add(p2).multiplyScalar(0.5)
    add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p1.clone().setY(0.9), mid.clone().setY(0.66), p2.clone().setY(0.9)), 12, 0.025, 6), M(P.rope)))
    const sp = at(rm, -0.06, 0)
    const stand = mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 8), steel, sp.x, 0.55, sp.z)
    stand.name = 'upstairs-closed'
    const face = Math.atan2(sp.x - cx, sp.z - cz) // 바깥(계단 발치 쪽)을 본다
    plane(1.1, 0.42, basic({ map: T.sign('2층은 준비 중', { bg: P.cream, fg: P.dark, w: 512, h: 196, serif: false }), side: THREE.DoubleSide }), sp.x, 1.25, sp.z, face)
  }

  // ===== 내려가는 계단실 (B1 원형커피숍) =====
  {
    const { x0, x1, z0, z1, steps, rise } = DOWN
    const run = (x1 - x0) / steps
    const depth = 3
    const stone = M(P.stone, { roughness: 0.4 })
    for (let i = 0; i < steps; i++) {
      const yTop = -(i + 1) * rise
      const h = depth + yTop
      box(run, h, z1 - z0, stone, x0 + run * (i + 0.5), -depth + h / 2, (z0 + z1) / 2)
      box(0.04, 0.03, z1 - z0, gold, x0 + run * i + 0.02, yTop + 0.015, (z0 + z1) / 2) // 디딤판 금색 줄
    }
    const pm = panelMat(x1 - x0)
    plane(x1 - x0, depth, pm, (x0 + x1) / 2, -depth / 2, z0) // 북쪽 벽(남을 본다)
    plane(x1 - x0, depth, pm, (x0 + x1) / 2, -depth / 2, z1, Math.PI)
    plane(z1 - z0, depth, pm, x1, -depth / 2, (z0 + z1) / 2, -Math.PI / 2)
    // 입구 금색 턱
    box(0.08, 0.03, z1 - z0, gold, x0 + 0.04, 0.015, (z0 + z1) / 2)
    // 양옆 유리 난간 + 금색 손잡이 (북쪽은 바닥 위, 남쪽은 올라가는 계단과 맞닿음)
    for (const z of [z0 - 0.05, z1 + 0.05]) {
      plane(x1 - x0, 1.0, glass, (x0 + x1) / 2, 0.5, z)
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, x1 - x0, 8), gold)
      rail.rotation.z = Math.PI / 2
      rail.position.set((x0 + x1) / 2, 1.0, z)
      add(rail)
    }
    // 입구 위 표지 '↓ B1 원형커피숍' (서쪽을 본다)
    const sign = T.sign('↓ B1 원형커피숍', { bg: P.dark, fg: P.light, w: 768, h: 160, serif: false })
    box(0.05, 0.8, 0.05, gold, x0 - 0.05, 3.85, (z0 + z1) / 2 - 1.1)
    box(0.05, 0.8, 0.05, gold, x0 - 0.05, 3.85, (z0 + z1) / 2 + 1.1)
    plane(2.6, 0.54, basic({ map: sign, side: THREE.DoubleSide }), x0 - 0.05, 3.2, (z0 + z1) / 2, -Math.PI / 2)
  }

  return {
    root: S,
    revolving,
    dispose() {
      S.traverse((o) => {
        const m = o as THREE.Mesh
        if (m.geometry) m.geometry.dispose()
        if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose())
      })
      disposables.forEach((t) => t.dispose())
      T.dispose()
    },
  }
}
