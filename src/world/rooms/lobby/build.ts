/**
 * 1층 둥근 로비 건축 (2F 링 포함) — three 객체를 직접 만들어 LobbyHall / Lobby2F 가 <primitive>로 넣는다.
 * 2F 로비는 이 건물을 통째로 BALCONY_TOP 만큼 내려 쓴다(같은 건물). 배치는 layout.ts, 색은 palette.ts, 무늬는 textures.ts.
 * 반복 물체는 InstancedMesh.
 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { PALETTE as P, hex } from '../../palette'
import {
  BALCONY_H, BALCONY_TOP, CABINET, CABINET_DEG, CHAIRS, CLOSED_DOORS, COLUMNS, COLUMN_R, CURTAIN_DEG, DOOR_R, FIRST_DEG, FRONT_STEPS,
  HALL_DOOR_DEG, INFO_TABLE, INFO_TABLES, FLOWERS, MAIN_DOOR_DEG, MEDALLION, PITS, R, RACK, RACKS, REVOLVING, RING_IN, SE_DEG, SPIRALS,
  WEST_H, deg, polar, underBalcony, type Pit, type Spiral,
} from './layout'
import { FLOOR_TILE_M, makeLobbyTextures } from './textures'

export interface LobbyScene {
  root: THREE.Group
  dispose(): void
}

/** 2F 링에서 계단이 올라오는 구멍 안쪽 난간 반지름 */
const WELL_IN = SPIRALS[0].rIn - 0.3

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
  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0, ry = 0, p: THREE.Object3D = S) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.rotation.y = ry
    return add(m, p)
  }
  const box = (w: number, h: number, d: number, mat: THREE.Material | THREE.Material[], x: number, y: number, z: number, ry = 0, p: THREE.Object3D = S) =>
    mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, ry, p)
  /** 세운 평면 (ry 0 이면 +z 를 본다) */
  const plane = (w: number, h: number, mat: THREE.Material, x: number, y: number, z: number, ry = 0, p: THREE.Object3D = S) =>
    mesh(new THREE.PlaneGeometry(w, h), mat, x, y, z, ry, p)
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
  /** 둥근 벽 위 각도 a 에서 가운데를 보는 회전 */
  const faceIn = (a: number) => Math.atan2(-Math.cos(a), -Math.sin(a))
  /** 반지름 r, 각도 a0→a1 (도), 높이 y0..y1 의 안쪽을 보는 곡면 (UV: u = 호 길이 / uLen, v = (y-y0)/vLen) */
  const arcWall = (r: number, d0: number, d1: number, y0: number, y1: number, mat: THREE.Material, uLen = 1, vLen = 1, inward = true) => {
    const n = Math.max(4, Math.ceil(Math.abs(d1 - d0) / 3))
    const pos: number[] = [], uv: number[] = [], idx: number[] = []
    for (let i = 0; i <= n; i++) {
      const a = deg(d0 + ((d1 - d0) * i) / n)
      const x = r * Math.cos(a), z = r * Math.sin(a)
      const u = (r * Math.abs(deg(d1 - d0)) * i) / n / uLen
      pos.push(x, y0, z, x, y1, z)
      uv.push(u, 0, u, (y1 - y0) / vLen)
      if (i > 0) {
        const k = (i - 1) * 2
        if (inward !== d1 > d0) idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
        else idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3)
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.setIndex(idx)
    g.computeVertexNormals()
    return add(new THREE.Mesh(g, mat))
  }
  /** 수평 고리 띠 (반지름 r0..r1, 각도 d0..d1, 높이 y) — 위/아래 면 */
  const sector = (r0: number, r1: number, d0: number, d1: number) => {
    const s = new THREE.Shape()
    const n = Math.max(4, Math.ceil(Math.abs(d1 - d0) / 3))
    // 모양 좌표 (x, -z): 회전 -π/2 로 눕히면 다시 (x, z)
    for (let i = 0; i <= n; i++) {
      const a = deg(d0 + ((d1 - d0) * i) / n)
      const fn = i === 0 ? 'moveTo' : 'lineTo'
      s[fn](r1 * Math.cos(a), -r1 * Math.sin(a))
    }
    for (let i = n; i >= 0; i--) {
      const a = deg(d0 + ((d1 - d0) * i) / n)
      s.lineTo(r0 * Math.cos(a), -r0 * Math.sin(a))
    }
    s.closePath()
    return s
  }

  const wood = M(P.wood, { roughness: 0.55 })
  const woodLight = M(P.woodLight, { roughness: 0.55 })
  const woodDeep = M(P.woodDeep, { roughness: 0.6 })
  const gold = M(P.gold, { metalness: 0.6, roughness: 0.35 })
  const dark = M(P.dark, { roughness: 0.7 })
  const steel = M(P.steel, { metalness: 0.8, roughness: 0.25 })
  const glass = new THREE.MeshStandardMaterial({
    color: hex(P.glass), transparent: true, opacity: 0.22, roughness: 0.1, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false,
  })
  const disposables: THREE.Texture[] = []
  const cloneTex = (t: THREE.Texture, rx: number, ry: number) => {
    const c = t.clone()
    c.needsUpdate = true
    c.repeat.set(rx, ry)
    disposables.push(c)
    return c
  }

  // ===== 바닥: 베이지 돌 + 고동 마름모, 두 계단실 자리만 뚫는다 =====
  {
    const fs = new THREE.Shape()
    fs.absarc(0, 0, R, 0, Math.PI * 2, false)
    for (const p of PITS) {
      const c = Math.cos(p.phi), s = Math.sin(p.phi)
      const pt = (u: number, v: number) => [u * c - v * s, u * s + v * c]
      const h = new THREE.Path()
      const corners = [pt(p.u0, -p.w / 2), pt(p.u1, -p.w / 2), pt(p.u1, p.w / 2), pt(p.u0, p.w / 2)]
      corners.forEach(([x, z], i) => (i ? h.lineTo(x, -z) : h.moveTo(x, -z)))
      h.closePath()
      fs.holes.push(h)
    }
    T.floor.repeat.set(1 / FLOOR_TILE_M, 1 / FLOOR_TILE_M)
    const floor = new THREE.Mesh(new THREE.ShapeGeometry(fs, 64), new THREE.MeshStandardMaterial({ map: T.floor, roughness: 0.32, metalness: 0.05 }))
    floor.rotation.x = -Math.PI / 2
    add(floor)
    const med = new THREE.Mesh(
      new THREE.PlaneGeometry(MEDALLION.r * 2, MEDALLION.r * 2),
      new THREE.MeshStandardMaterial({ map: T.medallion, transparent: true, roughness: 0.32, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    )
    med.rotation.x = -Math.PI / 2
    med.position.set(MEDALLION.x, 0.004, MEDALLION.z)
    add(med)
  }

  // ===== 둥근 벽: 나무 판넬 (남쪽 정문만 유리 커튼월) =====
  const [cw0, cw1] = CURTAIN_DEG
  {
    const panel = new THREE.MeshStandardMaterial({ map: cloneTex(T.panel, 1, 1), roughness: 0.6 })
    panel.map!.wrapS = panel.map!.wrapT = THREE.RepeatWrapping
    arcWall(R, cw1, cw0 + 360, 0, WEST_H, panel, 1.2, 3)
    // 걸레받이 + 1F 링 높이 금색 몰딩 + 2F 걸레받이
    arcWall(R - 0.02, cw1, cw0 + 360, 0, 0.16, woodDeep)
    arcWall(R - 0.04, cw1, cw0 + 360, BALCONY_H + 0.86, BALCONY_H + 0.94, gold)
    arcWall(R - 0.02, -180, 180, BALCONY_TOP, BALCONY_TOP + 0.14, woodDeep)
    // 남쪽 유리 커튼월 (낮 하늘이 비친다) — 회전문 자리는 커튼월 안쪽에 원통으로
    const curtain = basic({ map: cloneTex(T.curtain, 1, 1), side: THREE.DoubleSide })
    curtain.map!.wrapS = THREE.RepeatWrapping
    arcWall(R, cw0, cw1, 0, WEST_H, curtain, R * deg(cw1 - cw0), WEST_H)
    arcWall(R - 0.15, cw0, cw1, 0, 0.35, woodDeep)
  }

  // ===== 바깥 부채꼴 넓은 계단 (정문 앞, 보이기만) =====
  {
    const { r0, n, run, rise, deg0, deg1 } = FRONT_STEPS
    const stone = M(P.stone, { roughness: 0.45 })
    for (let i = 0; i < n; i++) {
      const g = new THREE.ExtrudeGeometry(sector(r0 + i * run, r0 + (i + 1) * run + 0.02, deg0, deg1), { depth: 0.01 + (n - i) * rise, bevelEnabled: false, curveSegments: 4 })
      const m = new THREE.Mesh(g, stone)
      m.rotation.x = -Math.PI / 2
      m.position.y = -(n - i) * rise - 0.02
      add(m)
    }
  }

  // ===== 천장 9m + 가운데 둥근 빛 =====
  {
    const ceil = new THREE.Mesh(new THREE.CircleGeometry(R, 64), M(P.cream, { roughness: 0.95 }))
    ceil.rotation.x = Math.PI / 2
    ceil.position.y = WEST_H
    add(ceil)
    const glow = new THREE.Mesh(new THREE.CircleGeometry(4, 48), basic({ color: hex(P.light) }))
    glow.rotation.x = Math.PI / 2
    glow.position.y = WEST_H - 0.02
    add(glow)
    tube(Array.from({ length: 64 }, (_, i) => new THREE.Vector3(4.1 * Math.cos((i / 64) * Math.PI * 2), WEST_H - 0.05, 4.1 * Math.sin((i / 64) * Math.PI * 2))), 0.07, gold, true)
  }

  // ===== 2층 발코니 링 (계단 구멍만 뚫는다) =====
  {
    const ringMats = [M(P.cream, { roughness: 0.95, side: THREE.DoubleSide }), M(P.woodLight, { roughness: 0.6 })]
    const shapes = [sector(RING_IN, WELL_IN, -180, 180)]
    // 바깥 띠: 두 계단(북서 -165..-115, 남서 115..165) 자리 빼고
    const [n, s] = SPIRALS
    const nd = [(n.a0 * 180) / Math.PI, (n.a1 * 180) / Math.PI]
    const sd = [(s.a1 * 180) / Math.PI, (s.a0 * 180) / Math.PI]
    shapes.push(sector(WELL_IN, R, nd[1], sd[0]), sector(WELL_IN, R, sd[1], 360 + nd[0]))
    for (const sh of shapes) {
      const slab = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: BALCONY_TOP - BALCONY_H, bevelEnabled: false, curveSegments: 4 }), ringMats)
      slab.rotation.x = -Math.PI / 2
      slab.position.y = BALCONY_H
      add(slab)
    }
    // 2F 바닥 (나무 위에 돌 타일)
    const top = new THREE.MeshStandardMaterial({ map: T.floor, roughness: 0.35 })
    for (const sh of shapes) {
      const g = new THREE.ShapeGeometry(sh, 4)
      const m = new THREE.Mesh(g, top)
      m.rotation.x = -Math.PI / 2
      m.position.y = BALCONY_TOP + 0.005
      add(m)
    }
    // 링 앞선 띠 + 위아래 금색 줄
    arcWall(RING_IN, -180, 180, BALCONY_H, BALCONY_TOP, woodLight, 1, 1, false)
    const ringAt = (r: number, y: number) => Array.from({ length: 96 }, (_, i) => new THREE.Vector3(r * Math.cos((i / 96) * Math.PI * 2), y, r * Math.sin((i / 96) * Math.PI * 2)))
    tube(ringAt(RING_IN + 0.02, BALCONY_H + 0.04), 0.06, gold, true)
    tube(ringAt(RING_IN + 0.02, BALCONY_TOP - 0.04), 0.04, gold, true)
    // 2F 유리 난간 + 금색 손잡이 (가운데 둘레, 계단 구멍 안쪽 호와 발치 쪽 끝)
    arcWall(RING_IN, -180, 180, BALCONY_TOP, BALCONY_TOP + 1.05, glass, 1, 1, false)
    tube(ringAt(RING_IN, BALCONY_TOP + 1.05), 0.045, gold, true)
    for (const [d0, d1] of [nd, [sd[1], sd[0]]]) {
      arcWall(WELL_IN, d0, d1, BALCONY_TOP, BALCONY_TOP + 1.05, glass)
      const pts = Array.from({ length: 24 }, (_, i) => {
        const a = deg(d0 + ((d1 - d0) * i) / 23)
        return new THREE.Vector3(WELL_IN * Math.cos(a), BALCONY_TOP + 1.05, WELL_IN * Math.sin(a))
      })
      tube(pts, 0.045, gold)
      // 발치 쪽 끝 (반지름 방향 난간)
      const a = deg(d0)
      const p0 = polar(WELL_IN, a), p1 = polar(R, a)
      const len = R - WELL_IN
      plane(len, 1.05, glass, (p0[0] + p1[0]) / 2, BALCONY_TOP + 0.525, (p0[1] + p1[1]) / 2, Math.atan2(-Math.sin(a), Math.cos(a)) + Math.PI / 2)
      tube([new THREE.Vector3(p0[0], BALCONY_TOP + 1.05, p0[1]), new THREE.Vector3(p1[0], BALCONY_TOP + 1.05, p1[1])], 0.045, gold)
    }
  }

  // 매입등: 가운데 9m 와 링 밑 4.6m, 2F 위 9m
  {
    const high: { p: [number, number, number] }[] = []
    const low: { p: [number, number, number] }[] = []
    for (let x = -14; x <= 14; x += 2.6)
      for (let z = -14; z <= 14; z += 2.6) {
        const r = Math.hypot(x, z)
        if (r > R - 0.8 || r < 4.6) continue
        high.push({ p: [x, WEST_H - 0.005, z] })
        if (underBalcony(x, z)) low.push({ p: [x, BALCONY_H - 0.005, z] })
      }
    const dl = new THREE.CircleGeometry(0.16, 14)
    dl.rotateX(Math.PI / 2)
    const lamp = basic({ color: hex(P.light) })
    instanced(dl, lamp, high)
    instanced(dl, lamp, low)
  }

  // ===== 사랑홀 나무 양문 6개 (동쪽 호, 가운데 두 개가 정문) + 금색 판넬 =====
  const doorMat = new THREE.MeshStandardMaterial({ map: T.door, roughness: 0.55 })
  const goldMat = new THREE.MeshStandardMaterial({ map: T.goldPanel, roughness: 0.4, metalness: 0.35 })
  const hallDoor = (dg: number, y0: number, main: boolean) => {
    const a = deg(dg)
    const w = main ? 2.8 : 2.4, h = main ? 3.3 : 3.0
    const ry = faceIn(a)
    const at = (r: number) => polar(r, a)
    const [fx, fz] = at(R - 0.08)
    box(w + 0.4, h + 0.2, 0.16, woodDeep, fx, y0 + (h + 0.2) / 2, fz, ry)
    const [dx, dz] = at(R - 0.17)
    plane(w, h, doorMat, dx, y0 + h / 2, dz, ry)
    const gh = 0.7
    const [gx, gz] = at(R - 0.06)
    box(w + 0.4, gh + 0.16, 0.12, main ? gold : woodDeep, gx, y0 + h + 0.25 + gh / 2, gz, ry)
    const [px, pz] = at(R - 0.13)
    plane(w, gh, goldMat, px, y0 + h + 0.25 + gh / 2, pz, ry)
    const th = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.4, 1.1), dark)
    th.rotation.order = 'YXZ'
    th.rotation.set(-Math.PI / 2, ry, 0)
    const [tx, tz] = at(R - 0.6)
    th.position.set(tx, y0 + 0.006, tz)
    add(th)
  }
  for (const dg of HALL_DOOR_DEG) hallDoor(dg, 0, MAIN_DOOR_DEG.includes(dg))
  // 2F 동쪽 양 끝 사랑홀 입구 (2층 사랑홀 회중석 쪽)
  for (const dg of [-45, 45]) hallDoor(dg, BALCONY_TOP, false)
  // 정문 위 '사랑홀' (링 밑, 동쪽 벽 가운데)
  {
    const [x, z] = polar(R - 0.1, 0)
    plane(2.4, 0.6, basic({ map: T.sign('사랑홀', { bg: P.dark, fg: P.goldLight, w: 512, h: 128 }) }), x, 4.05, z, faceIn(0))
    const [x2, z2] = polar(R - 0.1, 0)
    plane(2.4, 0.6, basic({ map: T.sign('사랑홀 2층', { bg: P.dark, fg: P.goldLight, w: 512, h: 128 }) }), x2, BALCONY_TOP + 2.7, z2, faceIn(0))
  }

  // ===== 문 사이 나무 장 + TV + 차단봉 =====
  {
    const { w, d, h, r } = CABINET
    const items = CABINET_DEG.map((dg) => {
      const [x, z] = polar(r, deg(dg))
      return { x, z, ry: faceIn(deg(dg)) }
    })
    instanced(new THREE.BoxGeometry(w, h, d), wood, items.map(({ x, z, ry }) => ({ p: [x, h / 2, z], ry })))
    instanced(new THREE.BoxGeometry(w + 0.1, 0.06, d + 0.08), woodLight, items.map(({ x, z, ry }) => ({ p: [x, h + 0.03, z], ry })))
    const bezel = M(P.tvBezel, { roughness: 0.4 })
    CABINET_DEG.forEach((dg, i) => {
      const a = deg(dg)
      const [x, z] = polar(r - 0.05, a)
      box(1.0, 0.6, 0.05, bezel, x, h + 0.42, z, faceIn(a))
      const [sx, sz] = polar(r - 0.085, a)
      plane(0.92, 0.52, basic({ map: T.tv[i % T.tv.length] }), sx, h + 0.42, sz, faceIn(a))
    })
    // 차단봉: 장 앞 양옆
    const post = mergeGeometries([
      new THREE.CylinderGeometry(0.17, 0.19, 0.04, 16).translate(0, 0.02, 0),
      new THREE.CylinderGeometry(0.03, 0.03, 0.92, 8).translate(0, 0.48, 0),
      new THREE.SphereGeometry(0.05, 10, 8).translate(0, 0.96, 0),
    ])!
    const posts: { p: [number, number, number] }[] = []
    const rope = M(P.rope, { roughness: 0.6 })
    for (const dg of CABINET_DEG) {
      const p0 = polar(13.75, deg(dg - 2.6)), p1 = polar(13.75, deg(dg + 2.6))
      posts.push({ p: [p0[0], 0, p0[1]] }, { p: [p1[0], 0, p1[1]] })
      const mid = polar(13.75, deg(dg))
      add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(p0[0], 0.9, p0[1]), new THREE.Vector3(mid[0], 0.62, mid[1]), new THREE.Vector3(p1[0], 0.9, p1[1])), 12, 0.025, 6), rope))
    }
    instanced(post, steel, posts)
  }

  // ===== 정문 앞 주보·안내 테이블 + 꽃 =====
  {
    const { w, d, h } = INFO_TABLE
    const white = M(P.white, { roughness: 0.5 })
    const ry = Math.PI / 2 // 긴 쪽이 z (동쪽 호 접선)
    instanced(new THREE.BoxGeometry(w, 0.05, d), white, INFO_TABLES.map(([x, z]) => ({ p: [x, h, z], ry })))
    instanced(new THREE.BoxGeometry(w - 0.1, 0.4, 0.03), white, INFO_TABLES.map(([x, z]) => ({ p: [x + d / 2 - 0.05, h - 0.25, z], ry })))
    const legs = INFO_TABLES.flatMap(([x, z]) => [-1, 1].flatMap((sx) => [-1, 1].map((sz) => ({ p: [x + sx * (d / 2 - 0.08), h / 2, z + sz * (w / 2 - 0.08)] as [number, number, number] }))))
    instanced(new THREE.CylinderGeometry(0.02, 0.02, h, 6), M(P.tableLeg, { metalness: 0.6, roughness: 0.4 }), legs)
    const stacks = INFO_TABLES.flatMap(([x, z]) => [-0.6, -0.1, 0.45].map((dz, i) => ({ p: [x, h + 0.04 + i * 0.005, z + dz] as [number, number, number], ry: ry + (i - 1) * 0.08 })))
    instanced(new THREE.BoxGeometry(0.32, 0.04, 0.45), M(P.paper, { roughness: 0.8 }), stacks)
    // 꽃 장식: 나무 화분 + 초록 덤불 + 흰 꽃
    instanced(new THREE.CylinderGeometry(0.26, 0.2, 0.55, 16), woodDeep, FLOWERS.map(([x, z]) => ({ p: [x, 0.275, z] })))
    instanced(new THREE.SphereGeometry(0.38, 12, 10), M(P.leafGreen, { roughness: 0.8 }), FLOWERS.map(([x, z]) => ({ p: [x, 0.85, z] })))
    const blooms = FLOWERS.flatMap(([x, z]) => Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * Math.PI * 2
      return { p: [x + Math.cos(a) * 0.26, 0.98 + (i % 2) * 0.12, z + Math.sin(a) * 0.26] as [number, number, number] }
    }))
    instanced(new THREE.SphereGeometry(0.09, 8, 6), M(P.white, { roughness: 0.6 }), blooms)
  }

  // ===== 주보 꽂이 (트리니티 문 양옆) =====
  {
    const { w, d, h } = RACK
    const items = RACKS.map(([x, z]) => ({ x, z, ry: faceIn(Math.atan2(z, x)) }))
    instanced(new THREE.BoxGeometry(w, h, d), woodDeep, items.map(({ x, z, ry }) => ({ p: [x, h / 2, z], ry })))
    const front = new THREE.PlaneGeometry(w - 0.06, h - 0.1)
    instanced(front, new THREE.MeshStandardMaterial({ map: T.brochures, roughness: 0.7 }), items.map(({ x, z, ry }) => {
      const a = Math.atan2(z, x)
      return { p: [x - Math.cos(a) * (d / 2 + 0.01), h / 2, z - Math.sin(a) * (d / 2 + 0.01)], ry }
    }))
  }

  // ===== 세로 홈 나무 원기둥 (링 앞선 밑) =====
  {
    const shaft = new THREE.CylinderGeometry(COLUMN_R, COLUMN_R, BALCONY_H, 48, 1, true)
    shaft.translate(0, BALCONY_H / 2, 0)
    instanced(shaft, new THREE.MeshStandardMaterial({ map: T.column, roughness: 0.5 }), COLUMNS.map(([x, z]) => ({ p: [x, 0, z] })))
    instanced(new THREE.CylinderGeometry(COLUMN_R + 0.1, COLUMN_R + 0.12, 0.45, 32), M(P.granite, { roughness: 0.35 }), COLUMNS.map(([x, z]) => ({ p: [x, 0.225, z] })))
    instanced(new THREE.CylinderGeometry(COLUMN_R + 0.06, COLUMN_R + 0.06, 0.12, 32), gold, COLUMNS.map(([x, z]) => ({ p: [x, 0.5, z] })))
  }

  // ===== 창가 크림 1인 의자 (가운데를 본다) =====
  {
    const chair = mergeGeometries([
      new THREE.BoxGeometry(0.78, 0.26, 0.72).translate(0, 0.3, 0),
      new THREE.BoxGeometry(0.78, 0.62, 0.16).translate(0, 0.62, 0.3),
      new THREE.BoxGeometry(0.1, 0.22, 0.66).translate(-0.36, 0.52, 0.02),
      new THREE.BoxGeometry(0.1, 0.22, 0.66).translate(0.36, 0.52, 0.02),
      new THREE.BoxGeometry(0.66, 0.17, 0.6).translate(0, 0.085, 0),
    ])!
    // 의자 앞(-z 로컬)이 가운데를 보게: 등받이(+z)가 벽 쪽
    instanced(chair, M(P.chair, { roughness: 0.8 }), CHAIRS.map(([x, z]) => ({ p: [x, 0, z], ry: Math.atan2(x, z) })))
  }

  // ===== 회전문 =====
  {
    const { x, z, r } = REVOLVING
    const bronze = M(P.bronze, { metalness: 0.5, roughness: 0.4 })
    const G = add(new THREE.Group())
    G.name = 'revolving-door'
    add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 3.5, 40, 1, true), glass), G).position.set(x, 1.75, z)
    const ring = add(new THREE.Mesh(new THREE.TorusGeometry(r + 0.04, 0.06, 6, 48), bronze), G)
    ring.rotation.x = Math.PI / 2
    ring.position.set(x, 3.52, z)
    add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.5, 0.1), bronze), G).position.set(x, 1.75, z)
    for (let i = 0; i < 4; i++) {
      const g = add(new THREE.Group(), G)
      g.position.set(x, 0, z)
      g.rotation.y = Math.PI / 4 + (i * Math.PI) / 2
      add(new THREE.Mesh(new THREE.BoxGeometry(r - 0.08, 3.3, 0.03), glass), g).position.set((r - 0.08) / 2, 1.7, 0)
      add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 3.3, 0.05), bronze), g).position.set(r - 0.1, 1.7, 0)
    }
    const base = new THREE.Mesh(new THREE.CircleGeometry(r, 40), dark)
    base.rotation.x = -Math.PI / 2
    base.position.set(x, 0.005, z)
    add(base, G)
  }

  // ===== 작은 표지 (세운 판, 각도 a 의 반지름 r, 가운데를 본다) =====
  const signAt = (text: string, r: number, a: number, y: number, w = 2.4, h = 0.5, dark2 = true) =>
    plane(w, h, basic({ map: T.sign(text, dark2 ? { bg: P.dark, fg: P.light, w: 768, h: 160, serif: false } : { bg: P.cream, fg: P.dark, w: 768, h: 160, serif: false }), side: THREE.DoubleSide }),
      polar(r, a)[0], y, polar(r, a)[1], faceIn(a))

  // ===== 준비 중 문 (작은 나무문 + 금속 글자) =====
  for (const c of CLOSED_DOORS) {
    const a = deg(c.deg)
    const [fx, fz] = polar(R - 0.08, a)
    box(1.9, 2.7, 0.14, woodDeep, fx, 1.35, fz, faceIn(a))
    const [dx, dz] = polar(R - 0.16, a)
    plane(1.6, 2.5, doorMat, dx, 1.25, dz, faceIn(a))
    signAt(c.name, R - 0.12, a, 3.1, 2.6, 0.42, false)
  }

  // ===== 남동 계단 입구 → B1 화평홀·기쁨홀 (벽 너머로 내려가는 계단이 보인다) =====
  {
    const a = deg(SE_DEG)
    const ry = faceIn(a)
    const G = add(new THREE.Group())
    const [x, z] = polar(R, a)
    G.position.set(x, 0, z)
    G.rotation.y = ry
    // 로컬: +z = 홀 안쪽, -z = 벽 바깥
    box(2.6, 3.2, 0.2, woodDeep, 0, 1.6, 0.05, 0, G)
    const stone = M(P.stone, { roughness: 0.4 })
    for (let i = 0; i < 8; i++) box(2.0, 0.2, 0.32, stone, 0, -0.1 - i * 0.19, -0.3 - i * 0.32, 0, G)
    plane(2.0, 3.2, dark, 0, 0.2, -2.8, 0, G)
    signAt('↓ 화평홀 · 기쁨홀', R - 0.15, a, 3.55, 2.6, 0.5)
  }

  // ===== 곡선 계단 2개 (유리 난간 + 금색 손잡이, 둥근 밑면) — 위로 2F =====
  const spiral = (sp: Spiral) => {
    const { cx, cz, rIn, rOut, a0, a1, steps } = sp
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
    instanced(
      new THREE.BoxGeometry(rOut - rIn, 0.025, 0.04),
      gold,
      Array.from({ length: steps }, (_, i) => {
        const t = i / steps + 0.004 * Math.sign(a1 - a0)
        const p = at(rm, i / steps, top((i + 1) / steps) + 0.005)
        void t
        return { p: [p.x, p.y, p.z] as [number, number, number], ry: -ang(i / steps) }
      }),
    )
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
    ribbon(rIn, under, rOut, under, M(P.cream, { roughness: 0.85, side: THREE.DoubleSide }))
    const side = M(P.woodLight, { roughness: 0.55, side: THREE.DoubleSide })
    ribbon(rOut, under, rOut, (t) => top(t) + 0.05, side)
    ribbon(rIn, under, rIn, (t) => top(t) + 0.05, side)
    for (const r of [rOut - 0.05, rIn + 0.05]) {
      ribbon(r, (t) => top(t) + 0.05, r, (t) => top(t) + 1.0, glass)
      tube(Array.from({ length: 40 }, (_, i) => at(r, i / 39, top(i / 39) + 1.0)), 0.045, gold)
    }
    // 발치 표지 '↑ 2F 로비' (발치 앞, 가운데 쪽을 본다)
    const firstT = (deg(FIRST_DEG) / Math.abs(a1 - a0)) * -1.2
    const sp0 = at(rIn - 0.6, firstT, 0)
    mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 8), steel, sp0.x, 0.55, sp0.z)
    const a = Math.atan2(sp0.z, sp0.x)
    plane(1.1, 0.42, basic({ map: T.sign('↑ 2F 로비', { bg: P.cream, fg: P.dark, w: 512, h: 196, serif: false }), side: THREE.DoubleSide }), sp0.x, 1.25, sp0.z, faceIn(a))
  }
  SPIRALS.forEach(spiral)

  // ===== 계단 밑 계단실 2개 → B1 원형커피숍 =====
  const pit = (p: Pit) => {
    const G = add(new THREE.Group())
    G.rotation.y = -p.phi // 로컬 +x = phi 방향 (바깥), 로컬 z = 옆
    const { u0, u1, w, steps, rise } = p
    const run = (u1 - u0) / steps
    const depth = 3
    const stone = M(P.stone, { roughness: 0.4 })
    for (let i = 0; i < steps; i++) {
      const yTop = -(i + 1) * rise
      const h = depth + yTop
      box(run, h, w, stone, u0 + run * (i + 0.5), -depth + h / 2, 0, 0, G)
      box(0.04, 0.03, w, gold, u0 + run * i + 0.02, yTop + 0.015, 0, 0, G)
    }
    const pm = new THREE.MeshStandardMaterial({ map: cloneTex(T.panel, (u1 - u0) / 1.2, 1), roughness: 0.6 })
    plane(u1 - u0, depth, pm, (u0 + u1) / 2, -depth / 2, -w / 2, 0, G)
    plane(u1 - u0, depth, pm, (u0 + u1) / 2, -depth / 2, w / 2, Math.PI, G)
    plane(w, depth, pm, u1, -depth / 2, 0, -Math.PI / 2, G)
    box(0.08, 0.03, w, gold, u0 + 0.04, 0.015, 0, 0, G)
    for (const z of [-w / 2 - 0.05, w / 2 + 0.05]) {
      plane(u1 - u0, 1.0, glass, (u0 + u1) / 2, 0.5, z, 0, G)
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, u1 - u0, 8), gold)
      rail.rotation.z = Math.PI / 2
      rail.position.set((u0 + u1) / 2, 1.0, z)
      add(rail, G)
    }
    // 입구 위 표지 '↓ B1 원형커피숍' (가운데를 본다, 계단 밑 머리 위)
    const sign = T.sign('↓ B1 원형커피숍', { bg: P.dark, fg: P.light, w: 768, h: 160, serif: false })
    plane(2.0, 0.42, basic({ map: sign, side: THREE.DoubleSide }), u0 - 0.35, 2.75, 0, -Math.PI / 2, G)
  }
  PITS.forEach(pit)

  // 서쪽 벽 걸이 TV (트리니티 문 위 양옆은 꽂이) — 사랑홀 쪽 안내
  void DOOR_R

  return {
    root: S,
    dispose() {
      S.traverse((o) => {
        const m = o as THREE.Mesh
        if (m.geometry) m.geometry.dispose()
        if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose())
        if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose()
      })
      disposables.forEach((t) => t.dispose())
      T.dispose()
    },
  }
}
