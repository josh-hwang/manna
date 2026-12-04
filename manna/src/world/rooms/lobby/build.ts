/**
 * 1층 사랑홀 로비 건축 (2F 발코니 포함) — three 객체를 직접 만들어 LobbyHall / Lobby2F 가 <primitive>로 넣는다.
 * 2F 로비는 이 건물을 통째로 BALCONY_TOP 만큼 내려 쓴다(같은 건물). 배치는 layout.ts, 색은 palette.ts, 무늬는 textures.ts.
 * 서쪽은 사진처럼 청동틀 유리문 줄(바깥에 청동 캐노피, 너머로 바깥 광장), 동쪽은 사랑홀 나무 양문 6개.
 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { PALETTE as P, hex } from '../../palette'
import {
  BALCONY_H, BALCONY_TOP, BULLETIN_BOARDS, CABINET, CABINETS_Z, CHAIRS, CLOSED_DOORS, HPSTAIR_LOBBY, COLUMNS, COLUMN_R, EAST_X, END_Z, FACADE, FIRST_DEG,
  FLOWERS, FROST, GLASS_BAYS, HALL_DOOR_Z, INFO_TABLE, INFO_TABLES, MAIN_DOOR_Z, MEDALLION, PITS, RACK, RACKS, SPIRALS, TRANSOM_Y,
  WEST_H, facadeX, type Pit, type Spiral,
} from './layout'
import { FLOOR_TILE_M, makeLobbyTextures } from './textures'
import { buildPlazaTree, type PlazaTree } from '../outside/plazaTree'
import { addGlassReflection } from '../feat/sojeong/glassReflect'

export interface LobbyScene {
  root: THREE.Group
  dispose(): void
}

export function buildLobby(): LobbyScene {
  const S = new THREE.Group()
  let plazaTree: PlazaTree | null = null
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
  const disposables: THREE.Texture[] = []
  const cloneTex = (t: THREE.Texture, rx: number, ry: number) => {
    const c = t.clone()
    c.needsUpdate = true
    c.wrapS = c.wrapT = THREE.RepeatWrapping
    c.repeat.set(rx, ry)
    disposables.push(c)
    return c
  }
  /** 유리문 줄을 따라 z0→z1 의 세운 띠 (y0..y1). off 만큼 동쪽(+x)으로 */
  const facadeStrip = (z0: number, z1: number, y0: number, y1: number, mat: THREE.Material, off = 0, n = 48) => {
    const pos: number[] = [], uv: number[] = [], idx: number[] = []
    for (let i = 0; i <= n; i++) {
      const z = z0 + ((z1 - z0) * i) / n
      const x = facadeX(z) + off
      pos.push(x, y0, z, x, y1, z)
      uv.push(i / n, 0, i / n, 1)
      if (i > 0) {
        const k = (i - 1) * 2
        idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3)
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.setIndex(idx)
    g.computeVertexNormals()
    return add(new THREE.Mesh(g, mat))
  }
  /** 유리문 줄 위 z 에서 줄 방향으로 놓는 회전 (상자 로컬 x 가 바깥 원의 반지름 방향) */
  const facadeRy = (z: number) => -Math.atan2(z, facadeX(z) - FACADE.cx)

  const wood = M(P.wood, { roughness: 0.55 })
  const woodLight = M(P.woodLight, { roughness: 0.55 })
  const woodDeep = M(P.woodDeep, { roughness: 0.6 })
  const gold = M(P.gold, { metalness: 0.6, roughness: 0.35 })
  const bronze = M(P.bronze, { metalness: 0.55, roughness: 0.38 })
  const dark = M(P.dark, { roughness: 0.7 })
  const steel = M(P.steel, { metalness: 0.8, roughness: 0.25 })
  const glass = new THREE.MeshStandardMaterial({
    color: hex(P.glass), transparent: true, opacity: 0.18, roughness: 0.08, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false,
  })
  const frost = new THREE.MeshStandardMaterial({ color: hex(P.white), transparent: true, opacity: 0.55, roughness: 0.6, side: THREE.DoubleSide, depthWrite: false })

  const zEnd = END_Z
  const xW = facadeX(zEnd) // 유리문 줄 양 끝 x (가장 서쪽)

  // ===== 바닥: 베이지 돌 + 고동 마름모 (유리문 줄 안쪽만), 두 계단실 자리만 뚫는다 =====
  {
    // 모양 좌표 (x, -z) → rotateX(-π/2) 로 눕히면 (x, 0, z), 위를 본다
    const fs = new THREE.Shape()
    fs.moveTo(EAST_X, -zEnd)
    fs.lineTo(EAST_X, zEnd)
    for (let i = 0; i <= 48; i++) {
      const z = -zEnd + (2 * zEnd * i) / 48
      fs.lineTo(facadeX(z), -z)
    }
    fs.closePath()
    for (const p of PITS) {
      const h = new THREE.Path()
      h.moveTo(p.x - p.w / 2, -p.z0); h.lineTo(p.x + p.w / 2, -p.z0); h.lineTo(p.x + p.w / 2, -p.z1); h.lineTo(p.x - p.w / 2, -p.z1); h.closePath()
      fs.holes.push(h)
    }
    T.floor.repeat.set(1 / FLOOR_TILE_M, 1 / FLOOR_TILE_M)
    const g = new THREE.ShapeGeometry(fs, 4)
    g.rotateX(-Math.PI / 2)
    add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: T.floor, roughness: 0.32, metalness: 0.05 })))
    const med = new THREE.Mesh(
      new THREE.PlaneGeometry(MEDALLION.r * 2, MEDALLION.r * 2),
      new THREE.MeshStandardMaterial({ map: T.medallion, transparent: true, roughness: 0.32, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    )
    med.rotation.x = -Math.PI / 2
    med.position.set(MEDALLION.x, 0.004, MEDALLION.z)
    add(med)
  }

  // ===== 벽: 사랑홀 쪽(동)·남북 끝은 나무 판넬 =====
  {
    const panel = (len: number) => new THREE.MeshStandardMaterial({ map: cloneTex(T.panel, len / 1.2, WEST_H / 3), roughness: 0.6 })
    plane(2 * zEnd, WEST_H, panel(2 * zEnd), EAST_X, WEST_H / 2, 0, -Math.PI / 2) // 동
    const endLen = EAST_X - xW
    plane(endLen, WEST_H, panel(endLen), (EAST_X + xW) / 2, WEST_H / 2, -zEnd, 0) // 북
    plane(endLen, WEST_H, panel(endLen), (EAST_X + xW) / 2, WEST_H / 2, zEnd, Math.PI) // 남
    box(0.04, 0.16, 2 * zEnd, woodDeep, EAST_X - 0.02, 0.08, 0)
    for (const s of [-1, 1]) box(endLen, 0.16, 0.04, woodDeep, (EAST_X + xW) / 2, 0.08, s * (zEnd - 0.02))
    // 발코니 높이 금색 몰딩 + 2F 걸레받이
    box(0.08, 0.14, 2 * zEnd, gold, EAST_X - 0.04, BALCONY_H + 0.9, 0)
    box(0.04, 0.14, 2 * zEnd, woodDeep, EAST_X - 0.02, BALCONY_TOP + 0.07, 0)
    for (const s of [-1, 1]) box(endLen, 0.14, 0.04, woodDeep, (EAST_X + xW) / 2, BALCONY_TOP + 0.07, s * (zEnd - 0.02))
  }

  // ===== 건물 천장 (2F) + 매입등 (2F 천장 · 1F 천장) =====
  {
    const cg = new THREE.PlaneGeometry(EAST_X - xW + 1, 2 * zEnd)
    cg.rotateX(Math.PI / 2)
    mesh(cg, M(P.cream, { roughness: 0.95 }), (EAST_X + xW) / 2 - 0.5, WEST_H, 0)
    const high: { p: [number, number, number] }[] = []
    const low: { p: [number, number, number] }[] = []
    for (let x = -9; x <= 7; x += 2.4)
      for (let z = -16.8; z <= 16.8; z += 2.4) {
        if (x < facadeX(z) + 0.5) continue
        high.push({ p: [x, WEST_H - 0.005, z] })
        if (!SPIRALS.some((sp) => Math.hypot(x - sp.cx, z - sp.cz) < sp.rOut + 0.4)) low.push({ p: [x, BALCONY_H - 0.005, z] })
      }
    const dl = new THREE.CircleGeometry(0.16, 14)
    dl.rotateX(Math.PI / 2)
    const lamp = basic({ color: hex(P.light) })
    instanced(dl, lamp, high)
    instanced(dl, lamp, low)
  }

  // ===== 2F 바닥 (로비 전체를 덮는다, 뚫린 곳 없이) — 남북 끝 곡선 계단 자리만 반원으로 비우고 유리 난간 =====
  {
    const t = BALCONY_TOP - BALCONY_H
    const HR = SPIRALS[0].rOut + 0.25 // 계단 구멍 반지름
    // 모양 좌표 (x, -z)
    const outline = () => {
      const sh = new THREE.Shape()
      sh.moveTo(EAST_X, -zEnd)
      sh.lineTo(EAST_X, zEnd)
      for (let i = 0; i <= 48; i++) {
        const z = -zEnd + (2 * zEnd * i) / 48
        sh.lineTo(facadeX(z), -z)
      }
      sh.closePath()
      for (const sp of SPIRALS) {
        const h = new THREE.Path()
        for (let i = 0; i <= 32; i++) {
          const a = sp.a0 + ((sp.a1 - sp.a0) * i) / 32
          const x = sp.cx + HR * Math.cos(a), z = sp.cz + HR * Math.sin(a)
          if (i === 0) h.moveTo(x, -z)
          else h.lineTo(x, -z)
        }
        h.closePath() // 지름을 따라 처음 점으로
        sh.holes.push(h)
      }
      return sh
    }
    const body = new THREE.ExtrudeGeometry(outline(), { depth: t, bevelEnabled: false, curveSegments: 4 })
    body.rotateX(-Math.PI / 2)
    mesh(body, [M(P.cream, { roughness: 0.95 }), woodLight], 0, BALCONY_H, 0)
    const top = new THREE.ShapeGeometry(outline(), 4)
    top.rotateX(-Math.PI / 2)
    // 2F 바닥 윗면은 회녹색 카펫 (사용자 영상)
    mesh(top, new THREE.MeshStandardMaterial({ map: cloneTex(T.carpet, 1 / 1.5, 1 / 1.5), roughness: 0.95 }), 0, BALCONY_TOP + 0.005, 0)
    // 계단 구멍 난간: 반원 호 + 지름 (꼭대기 도착 쪽은 비운다)
    for (const sp of SPIRALS) {
      const arc = Array.from({ length: 33 }, (_, i) => {
        const a = sp.a0 + ((sp.a1 - sp.a0) * i) / 32
        return [sp.cx + HR * Math.cos(a), sp.cz + HR * Math.sin(a)] as [number, number]
      })
      const p0: [number, number] = [sp.cx + HR * Math.cos(sp.a0), sp.cz + HR * Math.sin(sp.a0)]
      const p1: [number, number] = [sp.cx + sp.rIn * Math.cos(sp.a1), sp.cz + sp.rIn * Math.sin(sp.a1)]
      for (const line of [arc, [p0, p1]]) {
        for (let i = 1; i < line.length; i++) {
          const [ax, az] = line[i - 1], [bx, bz] = line[i]
          const len = Math.hypot(bx - ax, bz - az)
          plane(len, 1.05, glass, (ax + bx) / 2, BALCONY_TOP + 0.525, (az + bz) / 2, Math.atan2(bx - ax, bz - az) + Math.PI / 2)
        }
        tube(line.map(([x, z]) => new THREE.Vector3(x, BALCONY_TOP + 1.05, z)), 0.045, gold)
        tube(line.map(([x, z]) => new THREE.Vector3(x, BALCONY_TOP - 0.04, z)), 0.04, gold)
      }
    }
  }

  // ===== 서쪽: 광장 쪽 청동틀 유리문 줄 (사진) + 위 유리 커튼월 =====
  {
    const z0 = -zEnd, z1 = zEnd
    facadeStrip(z0, z1, 0, WEST_H, glass)
    facadeStrip(z0, z1, FROST.y0, FROST.y1, frost, 0.02)
    // 청동 가로대: 바닥 턱 / 문 위 / 2F 높이 / 천장
    for (const [y, h] of [[0.06, 0.12], [TRANSOM_Y, 0.22], [BALCONY_TOP + 0.3, 0.12], [WEST_H - 0.1, 0.2]] as const) {
      const pts = Array.from({ length: 49 }, (_, i) => {
        const z = z0 + ((z1 - z0) * i) / 48
        return new THREE.Vector3(facadeX(z) + 0.05, y, z)
      })
      add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 96, h / 2, 4), bronze))
    }
    // 칸마다 청동 기둥 (바닥~천장), 문 칸 가운데 문틀, 하나 걸러 빨간 세로 손잡이 양문
    const posts: { p: [number, number, number]; ry: number }[] = []
    const mids: { p: [number, number, number]; ry: number }[] = []
    const handles: { p: [number, number, number]; ry: number }[] = []
    for (let i = 0; i <= GLASS_BAYS; i++) {
      const z = z0 + ((z1 - z0) * i) / GLASS_BAYS
      posts.push({ p: [facadeX(z) + 0.06, WEST_H / 2, z], ry: facadeRy(z) })
      if (i < GLASS_BAYS) {
        const zm = z0 + ((z1 - z0) * (i + 0.5)) / GLASS_BAYS
        mids.push({ p: [facadeX(zm) + 0.05, TRANSOM_Y / 2, zm], ry: facadeRy(zm) })
        if (i % 2 === 1) for (const dz of [-0.14, 0.14]) handles.push({ p: [facadeX(zm + dz) + 0.12, 1.1, zm + dz], ry: facadeRy(zm) })
      }
    }
    instanced(new THREE.BoxGeometry(0.16, WEST_H, 0.16), bronze, posts)
    instanced(new THREE.BoxGeometry(0.06, TRANSOM_Y, 0.08), bronze, mids)
    instanced(new THREE.BoxGeometry(0.06, 0.9, 0.06), M(P.rope, { roughness: 0.8 }), handles)
    // 문 칸 유리에 로비 안이 비친다 (곡면이라 칸마다 평평한 거울 한 장, 로비 쪽(+x 반지름 방향)을 본다)
    for (let i = 1; i < GLASS_BAYS; i += 2) {
      const zm = z0 + ((z1 - z0) * (i + 0.5)) / GLASS_BAYS
      const g = add(new THREE.Group())
      g.position.set(facadeX(zm) + 0.1, TRANSOM_Y / 2, zm)
      g.rotation.y = facadeRy(zm) + Math.PI / 2
      addGlassReflection(g, ((z1 - z0) / GLASS_BAYS) * 0.96, TRANSOM_Y - 0.1, { opacity: 0.3 })
    }
    // 바깥 청동 캐노피 (문 위, 광장 쪽으로 2.6m) + 앞면 띠
    const k = 1 - 2.6 / FACADE.r
    const can: number[] = [], ci: number[] = []
    for (let i = 0; i <= 48; i++) {
      const z = z0 + ((z1 - z0) * i) / 48
      const x = facadeX(z)
      can.push(x, 3.75, z, FACADE.cx + (x - FACADE.cx) * k, 3.75, z * k)
      if (i > 0) {
        const j = (i - 1) * 2
        ci.push(j, j + 1, j + 2, j + 1, j + 3, j + 2)
      }
    }
    const cg = new THREE.BufferGeometry()
    cg.setAttribute('position', new THREE.Float32BufferAttribute(can, 3))
    cg.setIndex(ci)
    cg.computeVertexNormals()
    const canopyMat = M(P.bronze, { metalness: 0.5, roughness: 0.45, side: THREE.DoubleSide })
    add(new THREE.Mesh(cg, canopyMat)).name = 'canopy'
    const fp: number[] = [], fi: number[] = []
    for (let i = 0; i <= 48; i++) {
      const z = (z0 + ((z1 - z0) * i) / 48) * k
      const x = FACADE.cx + (facadeX(z / k) - FACADE.cx) * k
      fp.push(x, 3.75, z, x, 4.45, z)
      if (i > 0) {
        const j = (i - 1) * 2
        fi.push(j, j + 2, j + 1, j + 1, j + 2, j + 3)
      }
    }
    const fg = new THREE.BufferGeometry()
    fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3))
    fg.setIndex(fi)
    fg.computeVertexNormals()
    add(new THREE.Mesh(fg, canopyMat))
  }

  // ===== 바깥 광장 (보이기만): 돌 바닥 + 빨간 곡선 띠 + 부채꼴 계단 + 건너편 파란 유리 건물 + 하늘 =====
  {
    const plaza = new THREE.Mesh(new THREE.CircleGeometry(FACADE.r + 0.2, 96), new THREE.MeshStandardMaterial({ map: cloneTex(T.floor, 12, 12), roughness: 0.5 }))
    plaza.rotation.x = -Math.PI / 2
    plaza.position.set(FACADE.cx, -0.02, 0)
    add(plaza)
    const red = M(P.rope, { roughness: 0.55 })
    for (const r of [FACADE.r - 3.2, FACADE.r - 9]) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.35, r, 128), red)
      ring.rotation.x = -Math.PI / 2
      ring.position.set(FACADE.cx, -0.01, 0)
      add(ring)
    }
    // 부채꼴 넓은 계단 (광장 가운데 쪽)
    const stone = M(P.stone, { roughness: 0.45 })
    for (let i = 0; i < 5; i++) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(10 - i * 0.6, 10.6 - i * 0.6, 64, 1, Math.PI * 0.6, Math.PI * 0.8), stone)
      ring.rotation.x = -Math.PI / 2
      ring.position.set(FACADE.cx, -0.03 - i * 0.15, 0)
      add(ring)
    }
    // 건너편 둥근 파란 유리 건물 (광장 둘레 서쪽)
    const bld = new THREE.Mesh(
      new THREE.CylinderGeometry(FACADE.r + 4, FACADE.r + 4, 34, 64, 1, true, Math.PI * 0.85, Math.PI * 1.3),
      new THREE.MeshStandardMaterial({ color: hex(P.tvBlue), metalness: 0.55, roughness: 0.18, side: THREE.BackSide }),
    )
    bld.position.set(FACADE.cx, 17, 0)
    add(bld)
    // 광장 한가운데 큰 크리스마스트리 — 바깥 광장과 같은 트리 (1F 유리문·2F 유리벽 너머로 보인다)
    plazaTree = buildPlazaTree(0)
    add(plazaTree.root)
    const sky = new THREE.Mesh(new THREE.CylinderGeometry(95, 95, 90, 32, 1, true), basic({ color: hex(P.daySky), side: THREE.BackSide }))
    sky.position.set(FACADE.cx, 30, 0)
    add(sky)
  }

  // ===== 사랑홀 나무 양문 6개 (동쪽 벽, 가운데 두 개가 정문) + 금색 판넬 =====
  const doorMat = new THREE.MeshStandardMaterial({ map: T.door, roughness: 0.55 })
  const goldMat = new THREE.MeshStandardMaterial({ map: T.goldPanel, roughness: 0.4, metalness: 0.35 })
  const hallDoor = (z: number, y0: number, main: boolean) => {
    const w = main ? 2.8 : 2.4, h = main ? 3.3 : 3.0
    const ry = -Math.PI / 2
    const x = EAST_X
    box(0.16, h + 0.2, w + 0.4, woodDeep, x - 0.08, y0 + (h + 0.2) / 2, z)
    plane(w, h, doorMat, x - 0.17, y0 + h / 2, z, ry)
    const gh = 0.7
    box(0.12, gh + 0.16, w + 0.4, main ? gold : woodDeep, x - 0.06, y0 + h + 0.25 + gh / 2, z)
    plane(w, gh, goldMat, x - 0.13, y0 + h + 0.25 + gh / 2, z, ry)
    const th = new THREE.Mesh(new THREE.PlaneGeometry(1.1, w + 0.4), dark)
    th.rotation.x = -Math.PI / 2
    th.position.set(x - 0.6, y0 + 0.006, z)
    add(th)
  }
  for (const z of HALL_DOOR_Z) hallDoor(z, 0, MAIN_DOOR_Z.includes(z))
  // 두 정문 사이 위 '사랑홀' (발코니 밑) / 2F 가운데 '사랑홀 2층'
  plane(2.4, 0.6, basic({ map: T.sign('사랑홀', { bg: P.dark, fg: P.goldLight, w: 512, h: 128 }) }), EAST_X - 0.1, 4.9, 0, -Math.PI / 2)
  plane(2.4, 0.6, basic({ map: T.sign('사랑홀 2층', { bg: P.dark, fg: P.goldLight, w: 512, h: 128 }) }), EAST_X - 0.1, BALCONY_TOP + 2.7, 0, -Math.PI / 2)

  // ===== 문 사이 나무 장 + TV + 차단봉 =====
  {
    const { w, d, h } = CABINET
    const x = EAST_X - d / 2
    instanced(new THREE.BoxGeometry(d, h, w), wood, CABINETS_Z.map((z) => ({ p: [x, h / 2, z] })))
    instanced(new THREE.BoxGeometry(d + 0.08, 0.06, w + 0.1), woodLight, CABINETS_Z.map((z) => ({ p: [x, h + 0.03, z] })))
    const bezel = M(P.tvBezel, { roughness: 0.4 })
    CABINETS_Z.forEach((z, i) => {
      box(0.05, 0.62, 1.05, bezel, EAST_X - 0.1, h + 0.45, z)
      plane(0.96, 0.54, basic({ map: T.tv[i % T.tv.length] }), EAST_X - 0.13, h + 0.45, z, -Math.PI / 2)
    })
    const post = mergeGeometries([
      new THREE.CylinderGeometry(0.17, 0.19, 0.04, 16).translate(0, 0.02, 0),
      new THREE.CylinderGeometry(0.03, 0.03, 0.92, 8).translate(0, 0.48, 0),
      new THREE.SphereGeometry(0.05, 10, 8).translate(0, 0.96, 0),
    ])!
    const rope = M(P.rope, { roughness: 0.6 })
    const posts: { p: [number, number, number] }[] = []
    for (const z of CABINETS_Z) {
      const px = EAST_X - 1.05
      posts.push({ p: [px, 0, z - 0.75] }, { p: [px, 0, z + 0.75] })
      add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(px, 0.9, z - 0.75), new THREE.Vector3(px, 0.62, z), new THREE.Vector3(px, 0.9, z + 0.75)), 12, 0.025, 6), rope))
    }
    instanced(post, steel, posts)
  }

  // ===== 정문 양옆 주보·안내 테이블 + 꽃 =====
  {
    const { w, d, h } = INFO_TABLE
    const white = M(P.white, { roughness: 0.5 })
    const ry = Math.PI / 2
    instanced(new THREE.BoxGeometry(w, 0.05, d), white, INFO_TABLES.map(([x, z]) => ({ p: [x, h, z], ry })))
    instanced(new THREE.BoxGeometry(w - 0.1, 0.4, 0.03), white, INFO_TABLES.map(([x, z]) => ({ p: [x + d / 2 - 0.05, h - 0.25, z], ry })))
    const legs = INFO_TABLES.flatMap(([x, z]) => [-1, 1].flatMap((sx) => [-1, 1].map((sz) => ({ p: [x + sx * (d / 2 - 0.08), h / 2, z + sz * (w / 2 - 0.08)] as [number, number, number] }))))
    instanced(new THREE.CylinderGeometry(0.02, 0.02, h, 6), M(P.tableLeg, { metalness: 0.6, roughness: 0.4 }), legs)
    const stacks = INFO_TABLES.flatMap(([x, z]) => [-0.6, -0.1, 0.45].map((dz, i) => ({ p: [x, h + 0.04 + i * 0.005, z + dz] as [number, number, number], ry: ry + (i - 1) * 0.08 })))
    instanced(new THREE.BoxGeometry(0.32, 0.04, 0.45), M(P.paper, { roughness: 0.8 }), stacks)
    instanced(new THREE.CylinderGeometry(0.26, 0.2, 0.55, 16), woodDeep, FLOWERS.map(([x, z]) => ({ p: [x, 0.275, z] })))
    instanced(new THREE.SphereGeometry(0.38, 12, 10), M(P.leafGreen, { roughness: 0.8 }), FLOWERS.map(([x, z]) => ({ p: [x, 0.85, z] })))
    const blooms = FLOWERS.flatMap(([x, z]) => Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * Math.PI * 2
      return { p: [x + Math.cos(a) * 0.26, 0.98 + (i % 2) * 0.12, z + Math.sin(a) * 0.26] as [number, number, number] }
    }))
    instanced(new THREE.SphereGeometry(0.09, 8, 6), M(P.white, { roughness: 0.6 }), blooms)
  }

  // ===== 주보 꽂이 (남쪽 끝 벽) =====
  {
    const { w, d, h } = RACK
    instanced(new THREE.BoxGeometry(w, h, d), woodDeep, RACKS.map(([x, z]) => ({ p: [x, h / 2, z] })))
    instanced(new THREE.PlaneGeometry(w - 0.06, h - 0.1), new THREE.MeshStandardMaterial({ map: T.brochures, roughness: 0.7 }),
      RACKS.map(([x, z]) => ({ p: [x, h / 2, z - d / 2 - 0.01], ry: Math.PI })))
  }

  // ===== 세로 홈 나무 원기둥 (지금은 없음 — 탁 트인 로비) =====
  if (COLUMNS.length) {
    const shaft = new THREE.CylinderGeometry(COLUMN_R, COLUMN_R, BALCONY_H, 48, 1, true)
    shaft.translate(0, BALCONY_H / 2, 0)
    instanced(shaft, new THREE.MeshStandardMaterial({ map: T.column, roughness: 0.5 }), COLUMNS.map(([x, z]) => ({ p: [x, 0, z] })))
    instanced(new THREE.CylinderGeometry(COLUMN_R + 0.1, COLUMN_R + 0.12, 0.45, 32), M(P.granite, { roughness: 0.35 }), COLUMNS.map(([x, z]) => ({ p: [x, 0.225, z] })))
    instanced(new THREE.CylinderGeometry(COLUMN_R + 0.06, COLUMN_R + 0.06, 0.12, 32), gold, COLUMNS.map(([x, z]) => ({ p: [x, 0.5, z] })))
  }

  // ===== 유리문 쪽 크림 1인 의자 (사랑홀 쪽을 본다) =====
  {
    const chair = mergeGeometries([
      new THREE.BoxGeometry(0.78, 0.26, 0.72).translate(0, 0.3, 0),
      new THREE.BoxGeometry(0.78, 0.62, 0.16).translate(0, 0.62, 0.3),
      new THREE.BoxGeometry(0.1, 0.22, 0.66).translate(-0.36, 0.52, 0.02),
      new THREE.BoxGeometry(0.1, 0.22, 0.66).translate(0.36, 0.52, 0.02),
      new THREE.BoxGeometry(0.66, 0.17, 0.6).translate(0, 0.085, 0),
    ])!
    // 등받이(로컬 +z)가 유리문 쪽(서)
    instanced(chair, M(P.chair, { roughness: 0.8 }), CHAIRS.map(([x, z]) => ({ p: [x, 0, z], ry: -Math.PI / 2 })))
  }

  // ===== 표지 =====
  const sign = (text: string, w: number, h: number, x: number, y: number, z: number, ry: number, light = false) =>
    plane(w, h, basic({ map: T.sign(text, light ? { bg: P.cream, fg: P.dark, w: 640, h: 160, serif: false } : { bg: P.dark, fg: P.light, w: 768, h: 160, serif: false }), side: THREE.DoubleSide }), x, y, z, ry)

  // ===== 준비 중 문 (북쪽 끝 벽): 작은 나무문 + 이름 =====
  for (const c of [...CLOSED_DOORS, HPSTAIR_LOBBY]) { // + 화평홀 옆 계단실 문 (열린 문)
    box(1.9, 2.7, 0.14, woodDeep, c.x, 1.35, -zEnd + 0.07)
    plane(1.6, 2.5, doorMat, c.x, 1.25, -zEnd + 0.15)
    sign(c.name, Math.min(2.8, 0.5 + c.name.length * 0.24), 0.42, c.x, 3.1, -zEnd + 0.12, 0, true)
  }

  // ===== 남북 끝 대칭 곡선 계단 (유리 난간 + 금색 손잡이, 둥근 밑면) — 위로 2F =====
  const spiral = (sp: Spiral) => {
    const { cx, cz, rIn, rOut, a0, a1, steps } = sp
    const ang = (t: number) => a0 + (a1 - a0) * t
    const at = (r: number, t: number, y: number) => new THREE.Vector3(cx + Math.cos(ang(t)) * r, y, cz + Math.sin(ang(t)) * r)
    const top = (t: number) => t * BALCONY_TOP
    const rm = (rIn + rOut) / 2
    const run = (Math.abs(a1 - a0) * rm) / steps
    instanced(new THREE.BoxGeometry(rOut - rIn, 0.2, run + 0.06), M(P.stone, { roughness: 0.4 }),
      Array.from({ length: steps }, (_, i) => {
        const t = (i + 0.5) / steps
        const p = at(rm, t, top((i + 1) / steps) - 0.1)
        return { p: [p.x, p.y, p.z] as [number, number, number], ry: -ang(t) }
      }))
    instanced(new THREE.BoxGeometry(rOut - rIn, 0.025, 0.04), gold,
      Array.from({ length: steps }, (_, i) => {
        const p = at(rm, i / steps, top((i + 1) / steps) + 0.005)
        return { p: [p.x, p.y, p.z] as [number, number, number], ry: -ang(i / steps) }
      }))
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
    // 발치 옆 표지 '↑ 2F 로비' (사랑홀 쪽, 발치 바로 동쪽)
    const firstT = ((FIRST_DEG * Math.PI) / 180 / Math.abs(a1 - a0)) * -4
    const sp0 = at(rm, firstT, 0)
    const sx = sp0.x + 1.9, sz = sp0.z
    mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 8), steel, sx, 0.55, sz)
    sign('↑ 2F 로비', 1.1, 0.42, sx, 1.25, sz, -Math.PI / 2, true)
  }
  SPIRALS.forEach(spiral)

  // ===== 남북 끝 계단실 (아래로) — 북: B1 원형커피숍, 남: B1 화평홀·기쁨홀 =====
  const pit = (p: Pit, label: string) => {
    const s = Math.sign(p.z1)
    const { x, w, z0, z1, steps, rise } = p
    const len = Math.abs(z1 - z0)
    const run = len / steps
    const depth = 3
    const stone = M(P.stone, { roughness: 0.4 })
    for (let i = 0; i < steps; i++) {
      const yTop = -(i + 1) * rise
      const h = depth + yTop
      box(w, h, run, stone, x, -depth + h / 2, z0 + s * run * (i + 0.5))
      box(w, 0.03, 0.04, gold, x, yTop + 0.015, z0 + s * (run * i + 0.02))
    }
    const pm = new THREE.MeshStandardMaterial({ map: cloneTex(T.panel, len / 1.2, 1), roughness: 0.6 })
    plane(len, depth, pm, x - w / 2, -depth / 2, (z0 + z1) / 2, Math.PI / 2)
    plane(len, depth, pm, x + w / 2, -depth / 2, (z0 + z1) / 2, -Math.PI / 2)
    box(w, 0.03, 0.08, gold, x, 0.015, z0 + s * 0.04)
    for (const sx of [-1, 1]) {
      const px = x + sx * (w / 2 + 0.05)
      plane(len, 1.0, glass, px, 0.5, (z0 + z1) / 2, Math.PI / 2)
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, len, 8), gold)
      rail.rotation.x = Math.PI / 2
      rail.position.set(px, 1.0, (z0 + z1) / 2)
      add(rail)
    }
    sign(label, 2.6, 0.5, x, 3.3, z0 - s * 0.1, s < 0 ? 0 : Math.PI)
    box(0.05, 0.8, 0.05, gold, x - 1.2, 3.95, z0 - s * 0.1)
    box(0.05, 0.8, 0.05, gold, x + 1.2, 3.95, z0 - s * 0.1)
  }
  for (const p of PITS) pit(p, '↓ B1 원형커피숍') // (북쪽 계단실은 사용자 요청으로 지웠다)

  // ===== 좌·우측 계단 옆 안내 게시판 보드 =====
  {
    const boardMat = basic({ map: T.bulletin })
    for (const b of BULLETIN_BOARDS) {
      box(0.08, 1.5, 2.3, woodDeep, EAST_X - 0.04, 1.65, b.z)
      plane(2.14, 1.34, boardMat, EAST_X - 0.09, 1.65, b.z, -Math.PI / 2).name = `bulletin-${b.id}`
    }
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
      disposables.forEach((t) => t.dispose())
      T.dispose()
      plazaTree?.dispose()
    },
  }
}
