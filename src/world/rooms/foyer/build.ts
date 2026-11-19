/**
 * B1 화평홀·기쁨홀 로비 건축 — 로비·커피숍 build.ts 와 같은 방식: three 객체를 직접 만들어 FoyerHall 이 <primitive>로 넣는다.
 * 배치는 layout.ts, 색은 palette.ts, 무늬는 textures.ts. 반복 물체(의자·기둥·매입등·디딤판)는 InstancedMesh.
 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { PALETTE as P, hex } from '../../palette'
import {
  CEIL, CHAIR_ROWS, CLERESTORY, COLUMNS, COLUMN_R, COLUMN_SPLIT, CORRIDOR, COVES, DESK, FOLD_TABLE, GLASS_DOOR, GLASS_DOOR_W, GREEN_TABLE,
  HALF_D, HALF_W, HALLS, HALL_DOOR, MAT, NOTICE_BOARD, POSTER_BOARD, CAFE_STAIRS, STAIRS, STEEL_STAIR, VENDING, WOOD_DOORS,
  WOOD_ZONES, chairSeats,
} from './layout'
import { BLOCK_M, CARPET_M, CONCRETE_M, PLANK_M, SLAT_M, TILE_M, makeFoyerTextures } from './textures'

export interface FoyerScene {
  root: THREE.Group
  dispose(): void
}

type Item = { p: [number, number, number]; ry?: number; s?: [number, number, number] }

export function buildFoyer(): FoyerScene {
  const S = new THREE.Group()
  S.name = 'foyer'
  const T = makeFoyerTextures()

  // ---------- 헬퍼 ----------
  const mc = new Map<string, THREE.MeshStandardMaterial>()
  const M = (c: string, o?: THREE.MeshStandardMaterialParameters) => {
    const k = c + (o ? JSON.stringify(o) : '')
    let m = mc.get(k)
    if (!m) mc.set(k, (m = new THREE.MeshStandardMaterial({ color: hex(c), roughness: 0.75, ...o })))
    return m
  }
  const texMat = (map: THREE.Texture, o?: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ map, roughness: 0.75, ...o })
  const basic = (o: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial(o)
  const add = <O extends THREE.Object3D>(o: O, p: THREE.Object3D = S) => (p.add(o), o)
  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0, ry = 0) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.rotation.y = ry
    return add(m)
  }
  const box = (w: number, h: number, d: number, mat: THREE.Material | THREE.Material[], x: number, y: number, z: number, ry = 0) =>
    mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, ry)
  /** UV 를 (sx, sy) 배로 늘린다: 반복 텍스처를 미터 단위로 깔 때 */
  const uvScale = <G extends THREE.BufferGeometry>(g: G, sx: number, sy: number) => {
    const a = g.attributes.uv as THREE.BufferAttribute
    for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * sx, a.getY(i) * sy)
    return g
  }
  /** 세운 평면 (ry 0 이면 +z 를 본다). tile 이 있으면 그 크기(m)로 텍스처를 반복 */
  const plane = (w: number, h: number, mat: THREE.Material, x: number, y: number, z: number, ry = 0, tile?: { w: number; h: number }) =>
    mesh(tile ? uvScale(new THREE.PlaneGeometry(w, h), w / tile.w, h / tile.h) : new THREE.PlaneGeometry(w, h), mat, x, y, z, ry)
  /** 바닥에 눕힌 평면 */
  const floorPlane = (w: number, d: number, mat: THREE.Material, x: number, y: number, z: number, tile?: number) => {
    const g = new THREE.PlaneGeometry(w, d)
    if (tile) uvScale(g, w / tile, d / tile)
    g.rotateX(-Math.PI / 2)
    return mesh(g, mat, x, y, z)
  }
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
  /** 두 점 사이 원통 (난간) */
  const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, mat: THREE.Material) => {
    const len = a.distanceTo(b)
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), mat)
    m.position.copy(a).add(b).multiplyScalar(0.5)
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())
    return add(m)
  }
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

  const dark = M(P.dark, { roughness: 0.7 })
  const woodDeep = M(P.woodDeep, { roughness: 0.6 })
  const steel = M(P.steel, { metalness: 0.75, roughness: 0.28 })
  const steelDark = M(P.steelDark, { metalness: 0.4, roughness: 0.5 })
  const white = M(P.white, { roughness: 0.5 })
  const concrete = texMat(T.concrete, { roughness: 0.9 })
  const W2 = HALF_W * 2, D2 = HALF_D * 2

  // ===== 바닥: 회색 카펫 + 짙은 광택 원목 구역 + 유리문 앞 매트 =====
  floorPlane(W2, D2, texMat(T.carpet, { roughness: 0.97 }), 0, 0, 0, CARPET_M).name = 'carpet'
  {
    T.plank.repeat.set(1 / PLANK_M, 1 / PLANK_M) // ShapeGeometry UV = 미터 좌표
    const woodMat = texMat(T.plank, { color: hex(P.graniteLight), roughness: 0.2, metalness: 0.05, polygonOffset: true, polygonOffsetFactor: -2 })
    const trim = M(P.goldLight, { metalness: 0.7, roughness: 0.3 })
    for (const poly of WOOD_ZONES) {
      const sh = new THREE.Shape()
      sh.moveTo(poly[0][0], -poly[0][1])
      for (const [x, z] of poly.slice(1)) sh.lineTo(x, -z)
      sh.closePath()
      const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), woodMat)
      m.rotation.x = -Math.PI / 2
      m.position.y = 0.004
      m.name = 'wood-zone'
      add(m)
      // 카펫과 만나는 가는 금속 테 (벽에 붙은 변은 빼고)
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length]
        const onWall = (p: [number, number]) => Math.abs(Math.abs(p[0]) - HALF_W) < 1e-6 || Math.abs(Math.abs(p[1]) - HALF_D) < 1e-6
        if (onWall(a) && onWall(b) && (a[0] === b[0] || a[1] === b[1])) continue
        const len = Math.hypot(b[0] - a[0], b[1] - a[1])
        box(len, 0.012, 0.035, trim, (a[0] + b[0]) / 2, 0.006, (a[1] + b[1]) / 2, -Math.atan2(b[1] - a[1], b[0] - a[0]))
      }
    }
    const mat = texMat(T.mat, { roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -4 })
    floorPlane(MAT.w, MAT.d, mat, MAT.x, 0.007, MAT.z, 1)
  }

  // ===== 벽 =====
  const [hw, jy, jm] = HALLS
  const [gx] = GLASS_DOOR
  const GW = GLASS_DOOR_W, GH = 3.2
  // 서쪽 벽 구간: 커피숍 계단 2개 자리만 뺀 나머지 [z0, z1]
  const westSpans: [number, number][] = []
  {
    let a = -HALF_D
    for (const c of [...CAFE_STAIRS].sort((p, q) => p.z - q.z)) {
      westSpans.push([a, c.z - STAIRS.w / 2])
      a = c.z + STAIRS.w / 2
    }
    westSpans.push([a, HALF_D])
  }
  const dx0 = gx - GW / 2 - 0.1, dx1 = gx + GW / 2 + 0.1
  // 북: 화평홀 가로 나무 띠 (서쪽 구역) + 기쁨홀 크림 블록 벽과 높은 창 띠 (동쪽 구역)
  plane(hw.a1 - hw.a0, CEIL, texMat(T.slat, { roughness: 0.55 }), (hw.a0 + hw.a1) / 2, CEIL / 2, -HALF_D, 0, { w: SLAT_M, h: SLAT_M }).name = 'hwapyeong-wall'
  {
    const jLen = jy.a1 - jy.a0, jx = (jy.a0 + jy.a1) / 2
    const block = texMat(T.block, { roughness: 0.85 })
    plane(jLen, CLERESTORY.y0, block, jx, CLERESTORY.y0 / 2, -HALF_D, 0, BLOCK_M).name = 'joy-wall'
    plane(jLen, CEIL - CLERESTORY.y1, block, jx, (CEIL + CLERESTORY.y1) / 2, -HALF_D, 0, BLOCK_M)
    const cLen = CLERESTORY.x1 - CLERESTORY.x0
    const ch = CLERESTORY.y1 - CLERESTORY.y0
    const cx = (CLERESTORY.x0 + CLERESTORY.x1) / 2, cy = (CLERESTORY.y0 + CLERESTORY.y1) / 2
    plane(cLen, ch, basic({ map: T.clerestory }), cx, cy, -HALF_D + 0.01, 0, { w: 2, h: ch })
    for (const [a, b] of [[jy.a0, CLERESTORY.x0], [CLERESTORY.x1, jy.a1]]) plane(b - a, ch, block, (a + b) / 2, cy, -HALF_D, 0, BLOCK_M)
    box(cLen, 0.08, 0.22, M(P.cream, { roughness: 0.8 }), cx, CLERESTORY.y0 - 0.04, -HALF_D + 0.11)
  }
  // 화평홀과 기쁨홀 사이 복도 (북쪽으로 들어가는 입구, 들여다보기만): 카펫 바닥 · 콘크리트 옆벽 · 끝 벽 표지 · 천장 매입등
  {
    const { x0, x1, depth, label } = CORRIDOR
    const w = x1 - x0, cx = (x0 + x1) / 2, z0 = -HALF_D - depth, zm = -HALF_D - depth / 2
    floorPlane(w, depth, texMat(T.carpet, { roughness: 0.97 }), cx, 0, zm, CARPET_M).name = 'corridor-floor'
    plane(depth, CEIL, concrete, x0, CEIL / 2, zm, Math.PI / 2, CONCRETE_M).name = 'corridor-wall'
    plane(depth, CEIL, concrete, x1, CEIL / 2, zm, -Math.PI / 2, CONCRETE_M)
    plane(w, CEIL, M(P.cream, { roughness: 0.9 }), cx, CEIL / 2, z0, 0)
    const top = new THREE.PlaneGeometry(w, depth)
    top.rotateX(Math.PI / 2)
    mesh(top, M(P.cream, { roughness: 0.95 }), cx, CEIL, zm)
    const dl = new THREE.CircleGeometry(0.11, 14)
    dl.rotateX(Math.PI / 2)
    instanced(dl, basic({ color: hex(P.light) }), [-2, -4.5, -7].map((d): Item => ({ p: [cx, CEIL - 0.004, -HALF_D + d] })))
    // 끝 벽 표지 (믿음홀 · 온유홀 · 화장실)
    plane(2.6, 0.4, basic({ map: T.sign(`↑ ${label} · 화장실`, { bg: P.dark, fg: P.light, w: 640, h: 98 }) }), cx, 2.3, z0 + 0.02).name = 'corridor-sign'
    // 입구 양쪽 모서리 띠
    for (const x of [x0, x1]) box(0.2, CEIL, 0.12, woodDeep, x, CEIL / 2, -HALF_D + 0.06)
  }
  // 동: 노출콘크리트 (남쪽 끝 자모실)
  plane(D2, CEIL, concrete, HALF_W, CEIL / 2, 0, -Math.PI / 2, CONCRETE_M)
  box(0.12, CEIL, 0.2, woodDeep, HALF_W - 0.06, CEIL / 2, jm.a0)
  // 서: 노출콘크리트, 커피숍 계단 자리만 뚫는다 (위는 낮은 턱)
  for (const [a, b] of westSpans) plane(b - a, CEIL, concrete, -HALF_W, CEIL / 2, (a + b) / 2, Math.PI / 2, CONCRETE_M)
  for (const c of CAFE_STAIRS) {
    plane(STAIRS.w, CEIL - STAIRS.openH, M(P.cream, { roughness: 0.9 }), -HALF_W, (CEIL + STAIRS.openH) / 2, c.z, Math.PI / 2)
    box(0.12, 0.06, STAIRS.w + 0.1, woodDeep, -HALF_W + 0.03, STAIRS.openH - 0.03, c.z)
  }
  // 남: 노출콘크리트, 바깥 유리 양문(남동 로비) 자리만 뚫는다
  for (const [a, b] of [[-HALF_W, dx0], [dx1, HALF_W]]) plane(b - a, CEIL, concrete, (a + b) / 2, CEIL / 2, HALF_D, Math.PI, CONCRETE_M)
  plane(dx1 - dx0, CEIL - GH - 0.05, concrete, gx, (CEIL + GH + 0.05) / 2, HALF_D, Math.PI, CONCRETE_M)
  // 걸레받이
  box(W2, 0.1, 0.03, dark, 0, 0.05, -HALF_D + 0.015)
  box(0.03, 0.1, D2, dark, HALF_W - 0.015, 0.05, 0)
  for (const [a, b] of westSpans) box(0.03, 0.1, b - a, dark, -HALF_W + 0.015, 0.05, (a + b) / 2)
  for (const [a, b] of [[-HALF_W, dx0], [dx1, HALF_W]]) box(b - a, 0.1, 0.03, dark, (a + b) / 2, 0.05, HALF_D - 0.015)

  // ===== 천장: 평천장 + 둥근 우물천장(빛 고리) + 매입등 =====
  {
    const cs = new THREE.Shape()
    cs.moveTo(-HALF_W, -HALF_D); cs.lineTo(HALF_W, -HALF_D); cs.lineTo(HALF_W, HALF_D); cs.lineTo(-HALF_W, HALF_D); cs.closePath()
    for (const c of COVES) {
      const h = new THREE.Path()
      h.absarc(c.x, c.z, c.r, 0, Math.PI * 2, true)
      cs.holes.push(h)
    }
    const ceil = new THREE.Mesh(new THREE.ShapeGeometry(cs, 48), M(P.cream, { roughness: 0.95 }))
    ceil.rotation.x = Math.PI / 2 // 모양 (x, y) → (x, CEIL, y), 아래를 본다
    ceil.position.y = CEIL
    add(ceil)
    for (const c of COVES) {
      const wallH = c.h - CEIL
      const drum = mesh(new THREE.CylinderGeometry(c.r, c.r, wallH, 64, 1, true), basic({ color: hex(P.glowSoft), side: THREE.BackSide }), c.x, CEIL + wallH / 2, c.z)
      drum.name = 'cove'
      const top = new THREE.CircleGeometry(c.r, 64)
      top.rotateX(Math.PI / 2)
      mesh(top, M(P.cream, { roughness: 0.9, emissive: hex(P.glowSoft), emissiveIntensity: 0.12 }), c.x, c.h, c.z)
      // 우물 둘레 턱 아래로 비치는 빛 고리
      const ring = new THREE.RingGeometry(c.r, c.r + 0.16, 72)
      ring.rotateX(Math.PI / 2)
      mesh(ring, basic({ color: hex(P.light) }), c.x, CEIL - 0.006, c.z)
      const inner = new THREE.RingGeometry(c.r - 0.3, c.r, 72)
      inner.rotateX(Math.PI / 2)
      mesh(inner, basic({ color: hex(P.light), transparent: true, opacity: 0.35, depthWrite: false }), c.x, c.h - 0.01, c.z)
    }
    // 매입등 (우물천장·계단실 자리는 비운다)
    const lamps: Item[] = []
    for (let x = -14.4; x <= 14.5; x += 2.4)
      for (let z = -11.4; z <= 11.5; z += 2.4) {
        if (COVES.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.5)) continue
        lamps.push({ p: [x, CEIL - 0.004, z] })
      }
    for (const c of COVES)
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2
        lamps.push({ p: [c.x + Math.cos(a) * c.r * 0.55, c.h - 0.004, c.z + Math.sin(a) * c.r * 0.55] })
      }
    const dl = new THREE.CircleGeometry(0.11, 14)
    dl.rotateX(Math.PI / 2)
    instanced(dl, basic({ color: hex(P.light) }), lamps).name = 'downlights'
    // 기쁨홀 앞 가는 줄 조명 (영상 f5)
    const strip = new THREE.PlaneGeometry(0.05, 3.6)
    strip.rotateX(Math.PI / 2)
    instanced(strip, basic({ color: hex(P.light) }), [3, 5.4, 7.8, 10.2, 12.6].map((x) => ({ p: [x, CEIL - 0.004, -HALF_D + 2.4] })))
  }

  // ===== 원기둥: 아래 짙은 갈색, 위 금빛 =====
  {
    const items = COLUMNS.map(([x, z]): Item => ({ p: [x, 0, z] }))
    const low = new THREE.CylinderGeometry(COLUMN_R, COLUMN_R, COLUMN_SPLIT, 40).translate(0, COLUMN_SPLIT / 2, 0)
    instanced(low, M(P.columnBrown, { roughness: 0.45 }), items).name = 'columns'
    const up = new THREE.CylinderGeometry(COLUMN_R, COLUMN_R, CEIL - COLUMN_SPLIT, 40).translate(0, COLUMN_SPLIT + (CEIL - COLUMN_SPLIT) / 2, 0)
    instanced(up, M(P.columnGold, { roughness: 0.38, metalness: 0.3 }), items)
    instanced(new THREE.CylinderGeometry(COLUMN_R + 0.025, COLUMN_R + 0.025, 0.1, 40).translate(0, CEIL - 0.05, 0), steelDark, items)
    instanced(new THREE.CylinderGeometry(COLUMN_R + 0.03, COLUMN_R + 0.03, 0.05, 40).translate(0, 0.025, 0), M(P.woodLight, { roughness: 0.5 }), items)
  }

  // ===== 나무 팔걸이 대기 의자 (회색 천) =====
  {
    const leg = (x: number, z: number, h: number) => new THREE.BoxGeometry(0.045, h, 0.045).translate(x, h / 2, z)
    const frame = mergeGeometries([
      leg(-0.25, 0.23, 0.62), leg(0.25, 0.23, 0.62), leg(-0.25, -0.24, 0.92), leg(0.25, -0.24, 0.92),
      new THREE.BoxGeometry(0.06, 0.045, 0.56).translate(-0.26, 0.64, 0),
      new THREE.BoxGeometry(0.06, 0.045, 0.56).translate(0.26, 0.64, 0),
      new THREE.BoxGeometry(0.5, 0.05, 0.05).translate(0, 0.4, 0.23),
      new THREE.BoxGeometry(0.5, 0.05, 0.05).translate(0, 0.9, -0.25),
    ])!
    const cushion = mergeGeometries([
      new THREE.BoxGeometry(0.48, 0.08, 0.46).translate(0, 0.46, 0.0),
      new THREE.BoxGeometry(0.46, 0.4, 0.06).rotateX(-0.12).translate(0, 0.7, -0.21),
    ])!
    const items: Item[] = CHAIR_ROWS.flatMap((r) => chairSeats(r).map(([x, z]): Item => ({ p: [x, 0, z], ry: r.ry })))
    instanced(frame, M(P.honey, { roughness: 0.45 }), items).name = 'waiting-chairs'
    instanced(cushion, M(P.chairGrey, { roughness: 0.95 }), items)
  }

  // ===== 화평홀·기쁨홀(북 벽)·자모실(동 벽 남쪽 끝) 나무 양문 + 금속 글자 =====
  {
    const doorMat = texMat(T.hallDoor, { roughness: 0.55 })
    for (const h of HALLS) {
      const w = h.name === '자모실' ? 1.6 : HALL_DOOR.w, dh = HALL_DOOR.h
      if (h.wall === 'n') {
        box(w + 0.24, dh + 0.12, 0.1, woodDeep, h.at, (dh + 0.12) / 2, -HALF_D + 0.05)
        plane(w, dh, doorMat, h.at, dh / 2, -HALF_D + 0.11, 0).name = `hall-door-${h.name}`
        floorPlane(w + 0.3, 1.0, dark, h.at, 0.009, -HALF_D + 0.5)
      } else {
        box(0.1, dh + 0.12, w + 0.24, woodDeep, HALF_W - 0.05, (dh + 0.12) / 2, h.at)
        plane(w, dh, doorMat, HALF_W - 0.11, dh / 2, h.at, -Math.PI / 2).name = `hall-door-${h.name}`
        floorPlane(1.0, w + 0.3, dark, HALF_W - 0.5, 0.009, h.at)
      }
    }
    const metal = P.letterMetal
    const letters = (text: string, w: number, h: number, pw: number, ph: number, x: number, y: number, z: number, ry: number, name: string) =>
      (plane(w, h, basic({ map: T.letters(text, { color: metal, w: pw, h: ph }), transparent: true, depthWrite: false }), x, y, z, ry).name = name)
    letters('화평홀 / Hwapyeong Hall', 2.4, 0.3, 768, 96, hw.at + HALL_DOOR.w / 2 + 1.6, 2.05, -HALF_D + 0.02, 0, 'hwapyeong-letters')
    letters('기쁨홀 / Joy Hall', 2.0, 0.32, 640, 104, jy.at - HALL_DOOR.w / 2 - 1.15, 2.25, -HALF_D + 0.02, 0, 'joy-letters')
    letters('자모실', 0.9, 0.3, 320, 104, HALF_W - 0.02, 2.95, jm.at, -Math.PI / 2, 'jamo-letters')
  }

  // ===== 서쪽 벽 앞 (계단 북쪽): 자판기 · 포스터 게시판 · 접이식 테이블 =====
  {
    const { z, w, d, h } = VENDING
    box(d, h, w, white, -HALF_W + d / 2, h / 2, z).name = 'vending'
    plane(w - 0.08, h - 0.1, basic({ map: T.vending }), -HALF_W + d + 0.005, h / 2, z, Math.PI / 2)
  }
  {
    const { z, w, h } = POSTER_BOARD
    box(0.06, h, w + 0.06, steel, -HALF_W + 0.12, h / 2 + 0.1, z)
    plane(w, h, texMat(T.posters, { roughness: 0.7 }), -HALF_W + 0.16, h / 2 + 0.1, z, Math.PI / 2).name = 'poster-board'
  }
  {
    const { z, w, d, h } = FOLD_TABLE
    const x = -HALF_W + 0.1 + d / 2
    box(d, 0.04, w, white, x, h, z).name = 'folding-table'
    for (const sz of [-1, 1]) {
      rod(V(x - d / 2 + 0.05, 0, z + sz * (w / 2 - 0.1)), V(x + d / 2 - 0.05, h, z + sz * (w / 2 - 0.1)), 0.015, steelDark)
      rod(V(x + d / 2 - 0.05, 0, z + sz * (w / 2 - 0.1)), V(x - d / 2 + 0.05, h, z + sz * (w / 2 - 0.1)), 0.015, steelDark)
    }
    box(0.34, 0.24, 0.4, M(P.woodLight, { roughness: 0.9 }), x, h + 0.14, z + 0.4) // 상자
    box(0.24, 0.05, 0.32, M(P.paper, { roughness: 0.8 }), x, h + 0.045, z - 0.3)
    mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 10), M(P.espresso, { roughness: 0.4 }), x, h + 0.13, z - 0.65)
  }

  // ===== 남동 로비: 바깥 유리 양문 (지상주차장 · 두란노 서점) — 약도 =====
  {
    const z = HALF_D
    box(GW + 0.2, GH + 0.1, 0.1, M(P.bronze, { metalness: 0.5, roughness: 0.4 }), gx, (GH + 0.1) / 2, z - 0.04)
    plane(GW, GH, basic({ map: T.glassDouble }), gx, GH / 2, z - 0.1, Math.PI).name = 'glass-double-door'
    // 빨간 천을 감은 세로 손잡이 + 검은 받침 (영상 f9)
    const red = M(P.rope, { roughness: 0.85 })
    for (const sx of [-1, 1]) {
      box(0.07, 0.95, 0.07, red, gx + sx * 0.13, 1.15, z - 0.22)
      for (const y of [0.72, 1.58]) box(0.05, 0.05, 0.12, steelDark, gx + sx * 0.13, y, z - 0.16)
    }
    // 위 표지: 바깥 → 지상주차장 · 두란노 서점
    plane(2.4, 0.34, basic({ map: T.sign('지상주차장 · 두란노 서점 →', { bg: P.dark, fg: P.light, w: 640, h: 96 }) }), gx, GH + 0.25, z - 0.03, Math.PI)
  }
  {
    const woodDoor = texMat(T.woodDoor, { roughness: 0.55 })
    for (const d of WOOD_DOORS) {
      const nx = Math.sin(d.ry), nz = Math.cos(d.ry)
      box(1.16, 2.38, 0.06, woodDeep, d.x + nx * 0.03, 1.19, d.z + nz * 0.03, d.ry)
      plane(1.0, 2.3, woodDoor, d.x + nx * 0.065, 1.15, d.z + nz * 0.065, d.ry)
    }
  }

  // ===== Information 안내데스크 (남동 로비, 앞면이 북쪽 홀) + 뒤 수납장 =====
  {
    const { x0, x1, z0, z1, h } = DESK
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2
    box(w, h - 0.1, d, M(P.wood, { roughness: 0.5 }), cx, 0.1 + (h - 0.1) / 2, (z0 + z1) / 2).name = 'info-desk'
    box(w - 0.1, 0.1, d - 0.1, dark, cx, 0.05, (z0 + z1) / 2)
    plane(w, h - 0.1, texMat(T.desk, { roughness: 0.45 }), cx, 0.1 + (h - 0.1) / 2, z0 - 0.004, Math.PI)
    plane(1.9, 0.36, basic({ map: T.letters('Information', { color: P.letterMetal, w: 512, h: 96, weight: 500 }), transparent: true, depthWrite: false }),
      cx - 0.5, 0.55, z0 - 0.008, Math.PI).name = 'information-letters'
    box(w + 0.06, 0.035, d + 0.08, M(P.woodLight, { roughness: 0.3 }), cx, h + 0.017, (z0 + z1) / 2)
    // 데스크 위: 모니터 · 서류함 · 작은 나무 선반
    box(0.5, 0.32, 0.04, M(P.tvBezel, { roughness: 0.4 }), cx + 0.9, h + 0.3, z1 - 0.25)
    box(0.36, 0.06, 0.28, M(P.paper, { roughness: 0.8 }), cx - 0.3, h + 0.06, (z0 + z1) / 2)
    box(0.7, 0.32, 0.3, M(P.wood, { roughness: 0.5 }), cx - 1.1, h + 0.19, z1 - 0.18)
    // 뒤 벽 낮은 수납장
    box(w, 0.9, 0.5, M(P.woodLight, { roughness: 0.55 }), cx, 0.45, HALF_D - 0.25)
    box(0.5, 0.4, 0.4, white, cx + 1.1, 1.1, HALF_D - 0.25)
  }

  // ===== 검은 철제 계단 (위로, 막힘) + 나무 판 난간 =====
  {
    const { x0, x1, z0, z1, steps, rise } = STEEL_STAIR
    const run = (x1 - x0) / steps
    const width = z1 - z0
    const zc = (z0 + z1) / 2
    instanced(new THREE.BoxGeometry(run + 0.03, 0.05, width - 0.06), steelDark,
      Array.from({ length: steps }, (_, i): Item => ({ p: [x1 - run * (i + 0.5), (i + 1) * rise - 0.025, zc] }))).name = 'steel-stair'
    const top = steps * rise
    const len = Math.hypot(x1 - x0, top)
    const a = Math.atan2(top, x1 - x0)
    for (const z of [z0 + 0.03, z1 - 0.06]) {
      const s = box(len, 0.24, 0.05, steelDark, (x0 + x1) / 2, top / 2 - 0.05, z)
      s.rotation.z = -a
    }
    // 북쪽(홀 쪽) 나무 판 난간 (계단 기울기를 따라)
    const yb = (x: number) => ((x1 - x) / (x1 - x0)) * top + 0.1
    const zh = z0 // 홀 쪽
    const pos = [x1, yb(x1), zh, x0, yb(x0), zh, x0, yb(x0) + 0.9, zh, x1, yb(x1) + 0.9, zh]
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setIndex([0, 1, 2, 0, 2, 3])
    g.computeVertexNormals()
    add(new THREE.Mesh(g, M(P.woodLight, { roughness: 0.55, side: THREE.DoubleSide })))
    rod(V(x1, yb(x1) + 0.95, zh), V(x0, yb(x0) + 0.95, zh), 0.03, steelDark)
    for (let k = 0; k <= 4; k++) {
      const x = x1 - ((x1 - x0) * k) / 4
      box(0.04, 1.0, 0.04, steelDark, x, yb(x) + 0.45, zh - 0.02)
    }
    // 계단 발치 '↑ 1F 사랑홀 로비' (1F 로비 남쪽 끝 계단실로 이어진다)
    const sx = x1 + 0.5, sz = zh + 0.2
    mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 8), steel, sx, 0.55, sz).name = 'upstairs-1f'
    mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.04, 16), steel, sx, 0.02, sz)
    plane(0.95, 0.38, basic({ map: T.sign('↑ 1F 사랑홀 로비', { bg: P.cream, fg: P.dark, w: 512, h: 196 }), side: THREE.DoubleSide }), sx, 1.25, sz, Math.PI / 4)
  }

  // ===== 커피숍(카운터 양옆 통로)에서 내려오는 계단 2개 (서쪽 벽 너머로 올라감 — 남쪽 벽 기준으로 짓고 그룹을 돌린다): 짙은 원목 디딤판 · 스테인리스 난간 · 베이지 석재 벽 =====
  for (const cs of CAFE_STAIRS) {
    const n0 = S.children.length
    const { w, steps, run, rise, openH } = STAIRS
    const x = 0, HALF_D = 0 // 로컬: 벽이 z=0, 바깥(+z)으로 올라간다
    const tread = M(P.darkWoodGrain, { roughness: 0.25 })
    instanced(new THREE.BoxGeometry(w, 1, run), tread,
      Array.from({ length: steps }, (_, i): Item => {
        const h = (i + 1) * rise
        return { p: [x, h / 2, HALF_D + run * (i + 0.5)], s: [1, h, 1] }
      })).name = 'stairs-to-cafe'
    instanced(new THREE.BoxGeometry(w, 0.02, 0.05), steel,
      Array.from({ length: steps }, (_, i): Item => ({ p: [x, (i + 1) * rise + 0.01, HALF_D + run * i + 0.025] })))
    const top = steps * rise
    const z1 = HALF_D + run * steps
    const wellLen = z1 - HALF_D + 0.3
    const wallH = top + 3
    const tile = texMat(T.tile, { roughness: 0.6 })
    const wz = HALF_D + wellLen / 2
    plane(wellLen, wallH, tile, x - w / 2, wallH / 2, wz, Math.PI / 2, TILE_M).name = 'stair-wall'
    plane(wellLen, wallH, tile, x + w / 2, wallH / 2, wz, -Math.PI / 2, TILE_M)
    // 계단 위 커피숍 복도 (밝은 빛)
    plane(w, 3.2, basic({ map: T.stairTop }), x, top + 1.6, z1 + 0.3, Math.PI)
    floorPlane(w, 0.3, tread, x, top, z1 + 0.15)
    // 기울어진 계단실 천장
    const slope = Math.atan2(top + 2.7 - openH, z1 + 0.3 - HALF_D)
    const cl = Math.hypot(top + 2.7 - openH, z1 + 0.3 - HALF_D)
    const cg = new THREE.PlaneGeometry(w, cl)
    cg.rotateX(Math.PI / 2)
    const cm = mesh(cg, M(P.cream, { roughness: 0.9, side: THREE.DoubleSide }), x, (openH + top + 2.7) / 2, HALF_D + (z1 + 0.3 - HALF_D) / 2)
    cm.rotation.x = -slope
    // 스테인리스 난간: 동쪽은 기둥 위 손잡이, 서쪽은 벽 손잡이
    const nose = (zz: number) => (Math.max(0, zz - HALF_D) / run) * rise
    const rx = x + w / 2 - 0.22
    for (let k = 0; k <= steps; k += 3) {
      const zz = HALF_D + run * (k + 0.5)
      rod(V(rx, nose(zz) + rise, zz), V(rx, nose(zz) + rise + 0.9, zz), 0.018, steel)
    }
    rod(V(rx, rise + 0.9, HALF_D + run * 0.5), V(rx, top + 0.9, z1 - run * 0.5), 0.028, steel)
    rod(V(rx, rise + 0.9, HALF_D + run * 0.5), V(rx, 0.9, HALF_D - 0.4), 0.028, steel)
    rod(V(rx, 0, HALF_D - 0.4), V(rx, 0.9, HALF_D - 0.4), 0.02, steel)
    const lx = x - w / 2 + 0.07
    rod(V(lx, rise + 0.85, HALF_D + run * 0.5), V(lx, top + 0.85, z1 - run * 0.5), 0.025, steel)
    // 입구 위 표지 (홀 쪽을 본다)
    plane(2.4, 0.38, basic({ map: T.sign('↑ 원형커피숍', { bg: P.dark, fg: P.light, w: 512, h: 80 }) }), x, (CEIL + openH) / 2, HALF_D - 0.02, Math.PI)
    const G = new THREE.Group()
    G.name = `stairs-to-cafe-${cs.side}`
    for (const k of S.children.slice(n0)) G.add(k)
    G.position.set(-HALF_W, 0, cs.z)
    G.rotation.y = -Math.PI / 2 // 로컬 +z(바깥) → 세계 -x, 로컬 x → 세계 z
    add(G)
  }

  // ===== 계단 발치 오른쪽: 하얀 테이블(초록 덮개) + 안내 게시판 =====
  {
    const { x, z, w, d, h } = GREEN_TABLE
    box(w, h, d, white, x, h / 2, z).name = 'green-table'
    box(w + 0.04, 0.03, d + 0.04, M(P.greenCloth, { roughness: 0.9 }), x, h + 0.015, z)
    box(0.3, 0.05, 0.22, M(P.paper, { roughness: 0.8 }), x - 0.3, h + 0.055, z)
    const nb = NOTICE_BOARD
    for (const sx of [-1, 1]) box(0.04, nb.h + 0.3, 0.04, steelDark, nb.x + sx * (nb.w / 2 - 0.04), (nb.h + 0.3) / 2, nb.z)
    plane(nb.w, nb.h, texMat(T.notice, { roughness: 0.7 }), nb.x, 0.3 + nb.h / 2, nb.z - 0.03, Math.PI)
  }

  return {
    root: S,
    dispose() {
      S.traverse((o) => {
        const m = o as THREE.Mesh
        if (m.geometry) m.geometry.dispose()
        if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose())
      })
      T.dispose()
    },
  }
}
