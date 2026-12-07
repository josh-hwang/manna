/**
 * B1 화평홀·기쁨홀 로비 건축 — 로비·커피숍 build.ts 와 같은 방식: three 객체를 직접 만들어 FoyerHall 이 <primitive>로 넣는다.
 * 배치는 layout.ts, 색은 palette.ts, 무늬는 textures.ts. 반복 물체(의자·기둥·매입등·디딤판)는 InstancedMesh.
 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { PALETTE as P, hex } from '../../palette'
import {
  STAIRWELL, CEIL, CHAIR_ROWS, COLUMNS, COLUMN_R, COLUMN_SPLIT, COVES, DESK, GLASS_DOOR_W, GLASS_DOOR_Z, GREEN_TABLE, HWAPYEONG_BLOCK, JOY_BLOCK,
  BLACK_PANEL, ONYU_WALL_X, ROUND_COLUMN, CAFE_STAIR, CAFE_STAIRS, CLOSED_DOORS, HALL_ENTRANCES, HALF_D, HALF_W, HALLS, HALL_DOOR, MAT, NOTICE_BOARD, SHOW_STEEL_STAIR, STEEL_STAIR, VENDING, WOOD_DOORS,
  SOFA, SOFAS, WOOD_ZONES, chairSeats,
} from './layout'
import { BLOCK_M, CARPET_M, CONCRETE_M, PLANK_M, SLAT_M, TILE_M, makeFoyerTextures } from './textures'
import { addGlassReflection } from '../feat/sojeong/glassReflect'
import { SOUTH as SARANG_SOUTH } from '../feat/sojeong/sarangstair/layout'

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
  // 북: 노출콘크리트 (믿음홀·온유홀 사이 B2 계단 자리만 뚫고 위는 낮은 턱)
  // (화평홀 옆 계단실 자리도 뚫는다: 문 없이 계단이 바로 보이게 — 사용자 요청, 계단 그림은 feat/sojeong/hpstair/FoyerStairDoor)
  {
    // 화평홀 옆 계단실 입구 하나 (위로 1F · 아래로 B2, 사용자 사진) — 문 위는 같은 콘크리트 벽
    const gaps = [{ x: STAIRWELL.x, w: STAIRWELL.w, openH: STAIRWELL.h }]
    let from = -HALF_W
    for (const g of gaps) {
      const c0 = g.x - g.w / 2, c1 = g.x + g.w / 2
      plane(c0 - from, CEIL, concrete, (from + c0) / 2, CEIL / 2, -HALF_D, 0, CONCRETE_M)
      if (g.openH < CEIL - 0.01) {
        plane(c1 - c0, CEIL - g.openH, concrete, g.x, (CEIL + g.openH) / 2, -HALF_D, 0, CONCRETE_M)
      }
      from = c1
    }
    plane(HALF_W - from, CEIL, concrete, (from + HALF_W) / 2, CEIL / 2, -HALF_D, 0, CONCRETE_M)
  }
  // 남: 노출콘크리트, 커피숍 계단 자리만 뚫는다 (위는 낮은 턱)
  {
    // 소파 줄 서쪽에 사랑홀 계단(남) 입구를 뚫는다 (영상 IMG_7888, 계단은 feat/sojeong/sarangstair 가 벽 뒤에 그린다) — 위는 같은 콘크리트 벽
    const g0 = SARANG_SOUTH.x - SARANG_SOUTH.w / 2, g1 = SARANG_SOUTH.x + SARANG_SOUTH.w / 2
    plane(g0 + HALF_W, CEIL, concrete, (g0 - HALF_W) / 2, CEIL / 2, HALF_D, Math.PI, CONCRETE_M)
    plane(HALF_W - g1, CEIL, concrete, (g1 + HALF_W) / 2, CEIL / 2, HALF_D, Math.PI, CONCRETE_M)
    plane(SARANG_SOUTH.w, CEIL - SARANG_SOUTH.h, concrete, SARANG_SOUTH.x, (CEIL + SARANG_SOUTH.h) / 2, HALF_D, Math.PI, CONCRETE_M)
    // 입구 위 바깥 벽 안내판: 원형커피숍 계단 사인과 같은 갈색 판 · 같은 크기 · 같은 높이 (사용자 요청)
    plane(2.6, 0.38, basic({ map: T.sign('↖ 1층 사랑홀 로비', { bg: P.dark, fg: P.light, w: 560, h: 80 }) }), SARANG_SOUTH.x, (CEIL + CAFE_STAIR.openH) / 2, HALF_D - 0.02, Math.PI)
  }
  // 서: 노출콘크리트 (커피숍 계단 2곳만 뚫고 위는 낮은 턱; 가운데는 화평홀 덩어리가 막는다)
  {
    const slat = concrete
    // 복도로 나온 계단(inset)은 위가 트여 있다 (영상) — 벽 위 판·문틀 없이 천장까지 뚫는다
    const cuts = CAFE_STAIRS.map((c) => [c.z - CAFE_STAIR.w / 2, c.z + CAFE_STAIR.w / 2, c.inset]).sort((p, q) => p[0] - q[0])
    let z = -HALF_D
    for (const [c0, c1, inset] of [...cuts, [HALF_D, HALF_D, 0]]) {
      if (c0 > z) plane(c0 - z, CEIL, slat, -HALF_W, CEIL / 2, (z + c0) / 2, Math.PI / 2, CONCRETE_M)
      if (c1 > c0 && !inset) {
        plane(c1 - c0, CEIL - CAFE_STAIR.openH, M(P.cream, { roughness: 0.9 }), -HALF_W, (CEIL + CAFE_STAIR.openH) / 2, (c0 + c1) / 2, Math.PI / 2)
        box(0.12, 0.06, c1 - c0 + 0.1, woodDeep, -HALF_W + 0.03, CAFE_STAIR.openH - 0.03, (c0 + c1) / 2)
      }
      z = c1
    }
  }
  // 동: 노출콘크리트
  plane(D2, CEIL, concrete, HALF_W, CEIL / 2, 0, -Math.PI / 2, CONCRETE_M)
  // 방 덩어리: 화평홀 (가로 나무 띠) · 기쁨홀 (크림 블록) — 복도 쪽 면만 그린다
  {
    const slat = texMat(T.slat, { roughness: 0.55 })
    const block = texMat(T.block, { roughness: 0.85 })
    const faces = (b: { x0: number; x1: number; z0: number; z1: number }, mat: THREE.Material, tile: { w: number; h: number }, name: string) => {
      const w = b.x1 - b.x0, d = b.z1 - b.z0
      if (b.x1 < HALF_W - 0.01) plane(d, CEIL, mat, b.x1, CEIL / 2, (b.z0 + b.z1) / 2, Math.PI / 2, tile).name = name // 동면
      if (b.x0 > -HALF_W + 0.01) plane(d, CEIL, mat, b.x0, CEIL / 2, (b.z0 + b.z1) / 2, -Math.PI / 2, tile).name = name // 서면
      plane(w, CEIL, mat, (b.x0 + b.x1) / 2, CEIL / 2, b.z0, Math.PI, tile).name = name // 북면
      plane(w, CEIL, mat, (b.x0 + b.x1) / 2, CEIL / 2, b.z1, 0, tile).name = name // 남면
      // 걸레받이
      box(w, 0.1, 0.03, dark, (b.x0 + b.x1) / 2, 0.05, b.z0 - 0.015)
      box(w, 0.1, 0.03, dark, (b.x0 + b.x1) / 2, 0.05, b.z1 + 0.015)
    }
    faces(HWAPYEONG_BLOCK, slat, { w: SLAT_M, h: SLAT_M }, 'hwapyeong-wall')
    faces(JOY_BLOCK, block, BLOCK_M, 'joy-wall')
  }
  // 걸레받이
  box(W2, 0.1, 0.03, dark, 0, 0.05, -HALF_D + 0.015)
  box(0.03, 0.1, D2, dark, HALF_W - 0.015, 0.05, 0)
  {
    const [n, so] = CAFE_STAIRS.map((c) => c.z)
    for (const [a, b] of [[-HALF_D, n - CAFE_STAIR.w / 2], [n + CAFE_STAIR.w / 2, so - CAFE_STAIR.w / 2], [so + CAFE_STAIR.w / 2, HALF_D]]) box(0.03, 0.1, b - a, dark, -HALF_W + 0.015, 0.05, (a + b) / 2)
  }
  box(W2, 0.1, 0.03, dark, 0, 0.05, HALF_D - 0.015)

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
    const inBlock = (x: number, z: number) =>
      [HWAPYEONG_BLOCK, JOY_BLOCK].some((b) => x > b.x0 - 0.2 && x < b.x1 + 0.2 && z > b.z0 - 0.2 && z < b.z1 + 0.2)
    for (let x = -HALF_W + 1.2; x <= HALF_W - 1; x += 2.4)
      for (let z = -HALF_D + 1.2; z <= HALF_D - 1; z += 2.4) {
        if (inBlock(x, z) || COVES.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.5)) continue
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
    // 가운데 복도 가는 줄 조명 (영상 f5)
    const strip = new THREE.PlaneGeometry(3.6, 0.05)
    strip.rotateX(Math.PI / 2)
    const midX = (HWAPYEONG_BLOCK.x1 + JOY_BLOCK.x0) / 2
    instanced(strip, basic({ color: hex(P.light) }), [-10, -6, -2, 2, 6, 10].map((z) => ({ p: [midX, CEIL - 0.004, z] })))
  }

  // ===== 원기둥: 아래 짙은 갈색, 위 금빛 (지금은 없음 — 복도를 넓게) =====
  if (COLUMNS.length) {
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

  // ===== 벽을 등진 등받이 1인 소파 (남쪽 벽 10 · 북쪽 벽 10) =====
  {
    const { w, d } = SOFA
    const body = mergeGeometries([
      new THREE.BoxGeometry(w, 0.3, d).translate(0, 0.27, 0), // 몸통
      new THREE.BoxGeometry(w, 0.62, 0.18).translate(0, 0.62, -d / 2 + 0.09), // 등받이
      new THREE.BoxGeometry(0.14, 0.32, d).translate(-w / 2 + 0.07, 0.56, 0), // 팔걸이
      new THREE.BoxGeometry(0.14, 0.32, d).translate(w / 2 - 0.07, 0.56, 0),
    ])!
    const cushion = mergeGeometries([
      new THREE.BoxGeometry(w - 0.3, 0.12, d - 0.26).translate(0, 0.48, 0.04),
      new THREE.BoxGeometry(w - 0.3, 0.46, 0.1).rotateX(-0.1).translate(0, 0.74, -d / 2 + 0.22),
    ])!
    const legs = mergeGeometries([-1, 1].flatMap((sx) => [-1, 1].map((sz) => new THREE.BoxGeometry(0.06, 0.12, 0.06).translate(sx * (w / 2 - 0.08), 0.06, sz * (d / 2 - 0.08)))))!
    const items: Item[] = SOFAS.map(({ x, z, facing }): Item => ({ p: [x, 0, z], ry: facing }))
    instanced(body, M(P.sofaFabric, { roughness: 0.95 }), items).name = 'lobby-sofas'
    instanced(cushion, M(P.sofaCushion, { roughness: 0.95 }), items)
    instanced(legs, M(P.dark, { roughness: 0.5 }), items)
  }

  // ===== 화평홀·기쁨홀 나무 양문 + 금속 글자 (덩어리 벽, 복도 쪽) =====
  {
    const doorMat = texMat(T.hallDoor, { roughness: 0.55 })
    const metal = P.letterMetal
    for (const h of HALLS) {
      const { w, h: dh } = HALL_DOOR
      const nx = Math.sin(h.ry), nz = Math.cos(h.ry) // 문이 보는 쪽 (복도)
      box(w + 0.24, dh + 0.12, 0.1, woodDeep, h.x + nx * 0.05, (dh + 0.12) / 2, h.z + nz * 0.05, h.ry)
      plane(w, dh, doorMat, h.x + nx * 0.11, dh / 2, h.z + nz * 0.11, h.ry).name = `hall-door-${h.name}`
      floorPlane(Math.abs(nx) > 0.5 ? 1.0 : w + 0.3, Math.abs(nx) > 0.5 ? w + 0.3 : 1.0, dark, h.x + nx * 0.5, 0.009, h.z + nz * 0.5)
      // 문 위 금속 글자
      const label = h.name === '화평홀' ? '화평홀 / Hwapyeong Hall' : '기쁨홀 / Joy Hall'
      plane(2.2, 0.28, basic({ map: T.letters(label, { color: metal, w: 768, h: 96 }), transparent: true, depthWrite: false }),
        h.x + nx * 0.04, dh + 0.42, h.z + nz * 0.04, h.ry).name = h.name === '화평홀' ? 'hwapyeong-letters' : 'joy-letters'
    }
  }

  // ===== 약도의 다른 방: 작은 나무문 + 금속 글자 (다가가면 '준비 중') =====
  {
    const woodDoor = texMat(T.woodDoor, { roughness: 0.55 })
    for (const c of CLOSED_DOORS) {
      const n = c.wall === 'N'
      const x = n ? c.at : HALF_W, z = n ? -HALF_D : c.at
      const ry = n ? 0 : -Math.PI / 2
      const ox = n ? 0 : -1, oz = n ? 1 : 0
      box(1.36, 2.48, 0.06, woodDeep, x + ox * 0.03, 1.24, z + oz * 0.03, ry)
      plane(1.2, 2.4, woodDoor, x + ox * 0.065, 1.2, z + oz * 0.065, ry).name = `closed-${c.name}`
      plane(Math.min(2.6, 0.5 + c.name.length * 0.26), 0.3, basic({ map: T.letters(c.name, { color: P.letterMetal, w: 640, h: 96 }), transparent: true, depthWrite: false }),
        x + ox * 0.04, 2.8, z + oz * 0.04, ry)
    }
    // 실제로 들어가는 홀 문 (믿음홀·온유홀 나무문 + 'OO홀 / English', 꿈누리홀 노란 문) — 사용자 영상
    for (const e of HALL_ENTRANCES) {
      // 벽 위 점 (along: 벽을 따라 · out: 벽에서 방 안쪽으로)
      const ry = e.wall === 'E' ? -Math.PI / 2 : e.wall === 'W' ? Math.PI / 2 : 0
      const at = (along: number, out: number): [number, number] =>
        e.wall === 'E' ? [(e.wallX ?? HALF_W) - out, e.x - along] : e.wall === 'W' ? [-HALF_W + out, e.x + along] : [e.x + along, -HALF_D + out]
      const [fx, fz] = at(0, 0.03)
      box(1.36, 2.48, 0.06, woodDeep, fx, 1.24, fz, ry)
      const face = e.yellow ? M(P.kidsYellow, { roughness: 0.45 }) : woodDoor
      const [dx, dz] = at(0, 0.065)
      plane(1.2, 2.4, face, dx, 1.2, dz, ry).name = `hall-door-${e.room}`
      const [gx, gz] = at(0.3, 0.07)
      plane(0.13, 0.9, M(P.hallGlass, { roughness: 0.1, metalness: 0.3 }), gx, 1.4, gz, ry)
      const text = e.en ? `${e.name} / ${e.en}` : e.name
      const [tx, tz] = at(0.2, 0.04)
      plane(Math.min(3.2, 0.5 + text.length * 0.13), 0.3, basic({ map: T.letters(text, { color: P.letterMetal, w: 768, h: 96 }), transparent: true, depthWrite: false }),
        tx, 2.8, tz, ry)
    }
  }

  // ===== 북쪽 복도 자판기 (북벽, 화장실 옆) =====
  {
    const { x, w, d, h } = VENDING
    box(w, h, d, white, x, h / 2, -HALF_D + d / 2).name = 'vending'
    plane(w - 0.08, h - 0.1, basic({ map: T.vending }), x, h / 2, -HALF_D + d + 0.005)
  }

  // ===== 남동: 지상주차장 유리 양문 (→ 두란노 서점 앞 길) =====
  {
    // 동쪽 벽 (방 안쪽 = -x 를 본다)
    const gz = GLASS_DOOR_Z
    const gw = GLASS_DOOR_W, gh = 3.2
    box(0.1, gh + 0.1, gw + 0.2, M(P.bronze, { metalness: 0.5, roughness: 0.4 }), HALF_W - 0.04, (gh + 0.1) / 2, gz)
    addGlassReflection(Object.assign(plane(gw, gh, basic({ map: T.glassDouble }), HALF_W - 0.1, gh / 2, gz, -Math.PI / 2), { name: 'glass-double-door' }), gw, gh) // 유리에 로비가 비친다
    const red = M(P.rope, { roughness: 0.85 })
    for (const sz of [-1, 1]) {
      box(0.07, 0.95, 0.07, red, HALF_W - 0.22, 1.15, gz + sz * 0.13)
      for (const y of [0.72, 1.58]) box(0.12, 0.05, 0.05, steelDark, HALF_W - 0.16, y, gz + sz * 0.13)
    }
    plane(2.6, 0.34, basic({ map: T.sign('지상주차장 · 두란노 서점 →', { bg: P.dark, fg: P.light, w: 704, h: 96 }) }), HALF_W - 0.03, gh + 0.32, gz, -Math.PI / 2)
  }
  {
    const woodDoor = texMat(T.woodDoor, { roughness: 0.55 })
    for (const d of WOOD_DOORS) {
      const nx = Math.sin(d.ry), nz = Math.cos(d.ry)
      box(1.16, 2.38, 0.06, woodDeep, d.x + nx * 0.03, 1.19, d.z + nz * 0.03, d.ry)
      plane(1.0, 2.3, woodDoor, d.x + nx * 0.065, 1.15, d.z + nz * 0.065, d.ry)
    }
  }

  // ===== Information 안내데스크 + 뒤 수납장 =====
  {
    const { x0, x1, z0, z1, h } = DESK
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2
    box(w, h - 0.1, d, M(P.wood, { roughness: 0.5 }), cx, 0.1 + (h - 0.1) / 2, (z0 + z1) / 2).name = 'info-desk'
    box(w - 0.1, 0.1, d - 0.1, dark, cx, 0.05, (z0 + z1) / 2)
    plane(w, h - 0.1, texMat(T.desk, { roughness: 0.45 }), cx, 0.1 + (h - 0.1) / 2, z0 - 0.004, Math.PI)
    plane(1.9, 0.36, basic({ map: T.letters('Information', { color: P.letterMetal, w: 512, h: 96, weight: 500 }), transparent: true, depthWrite: false }),
      x0 + 1.6, 0.55, z0 - 0.008, Math.PI).name = 'information-letters'
    box(w + 0.06, 0.035, d + 0.08, M(P.woodLight, { roughness: 0.3 }), cx, h + 0.017, (z0 + z1) / 2)
    // 데스크 위: 모니터 · 서류함 · 작은 나무 선반
    box(0.5, 0.32, 0.04, M(P.tvBezel, { roughness: 0.4 }), x0 + 3.6, h + 0.3, z1 - 0.25)
    box(0.36, 0.06, 0.28, M(P.paper, { roughness: 0.8 }), x0 + 0.7, h + 0.06, (z0 + z1) / 2)
    box(0.7, 0.32, 0.3, M(P.wood, { roughness: 0.5 }), cx + 1.8, h + 0.19, z1 - 0.18)
    // 뒤 벽 낮은 수납장
    box(w - 0.2, 0.9, 0.5, M(P.woodLight, { roughness: 0.55 }), cx, 0.45, HALF_D - 0.25)
    box(0.5, 0.4, 0.4, white, cx + 2.4, 1.1, HALF_D - 0.25)
  }

  // ===== 검은 철제 계단 (위로, 막힘) + 나무 판 난간 — 사용자 요청으로 지움 =====
  if (SHOW_STEEL_STAIR) {
    const { x0, x1, z0, z1, steps, rise } = STEEL_STAIR
    const run = (x1 - x0) / steps
    const width = z1 - z0
    const zc = (z0 + z1) / 2
    instanced(new THREE.BoxGeometry(run + 0.03, 0.05, width - 0.06), steelDark,
      Array.from({ length: steps }, (_, i): Item => ({ p: [x1 - run * (i + 0.5), (i + 1) * rise - 0.025, zc] }))).name = 'steel-stair'
    const top = steps * rise
    const len = Math.hypot(x1 - x0, top)
    const a = Math.atan2(top, x1 - x0)
    for (const z of [z1 - 0.03, z0 + 0.06]) {
      const s = box(len, 0.24, 0.05, steelDark, (x0 + x1) / 2, top / 2 - 0.05, z)
      s.rotation.z = -a
    }
    // 남쪽(홀 쪽) 나무 판 난간 (계단 기울기를 따라)
    const yb = (x: number) => ((x1 - x) / (x1 - x0)) * top + 0.1
    const pos = [x1, yb(x1), z1, x0, yb(x0), z1, x0, yb(x0) + 0.9, z1, x1, yb(x1) + 0.9, z1]
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setIndex([0, 1, 2, 0, 2, 3])
    g.computeVertexNormals()
    add(new THREE.Mesh(g, M(P.woodLight, { roughness: 0.55, side: THREE.DoubleSide })))
    rod(V(x1, yb(x1) + 0.95, z1), V(x0, yb(x0) + 0.95, z1), 0.03, steelDark)
    for (let k = 0; k <= 4; k++) {
      const x = x1 - ((x1 - x0) * k) / 4
      box(0.04, 1.0, 0.04, steelDark, x, yb(x) + 0.45, z1 + 0.02)
    }
    // 계단 발치 '위층은 준비 중'
    const sx = x1 + 0.5, sz = z1 - 0.2
    mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 8), steel, sx, 0.55, sz).name = 'upstairs-closed'
    mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.04, 16), steel, sx, 0.02, sz)
    plane(0.95, 0.38, basic({ map: T.sign('위층은 준비 중', { bg: P.cream, fg: P.dark, w: 512, h: 196 }), side: THREE.DoubleSide }), sx, 1.25, sz, Math.PI / 4)
  }

  // ===== 넓은 계단 (벽 너머로 올라감): 짙은 원목 디딤판 · 스테인리스 난간 · 베이지 석재 벽 =====
  // 로컬 좌표: 벽은 z=0, +z 가 벽 바깥(올라가는 쪽), x 가 계단 폭 방향. G 를 벽 위치·방향에 놓는다.
  const wideStair = (G: THREE.Group, w: number, steps: number, run: number, rise: number, openH: number, label: string, inset = 0) => {
    const madd = <O extends THREE.Object3D>(o: O) => (G.add(o), o)
    const gmesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, ry = 0) => {
      const m = new THREE.Mesh(geo, mat)
      m.position.set(x, y, z)
      m.rotation.y = ry
      return madd(m)
    }
    const grod = (a: THREE.Vector3, b: THREE.Vector3, r: number, mat: THREE.Material) => {
      const len = a.distanceTo(b)
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), mat)
      m.position.copy(a).add(b).multiplyScalar(0.5)
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())
      return madd(m)
    }
    const tread = M(P.darkWoodGrain, { roughness: 0.25 })
    const ims = (geo: THREE.BufferGeometry, mat: THREE.Material, items: Item[]) => {
      const im = new THREE.InstancedMesh(geo, mat, items.length)
      items.forEach(({ p, s = [1, 1, 1] }, i) => {
        o3.position.set(...p)
        o3.rotation.set(0, 0, 0)
        o3.scale.set(...s)
        o3.updateMatrix()
        im.setMatrixAt(i, o3.matrix)
      })
      im.frustumCulled = false
      return madd(im)
    }
    ims(new THREE.BoxGeometry(w, 1, run), tread, Array.from({ length: steps }, (_, i): Item => {
      const h = (i + 1) * rise
      return { p: [0, h / 2, run * (i + 0.5)], s: [1, h, 1] }
    })).name = 'stairs'
    ims(new THREE.BoxGeometry(w, 0.02, 0.05), steel, Array.from({ length: steps }, (_, i): Item => ({ p: [0, (i + 1) * rise + 0.01, run * i + 0.025] })))
    const top = steps * rise
    const z1 = run * steps
    const wellLen = z1 + 0.3
    const wallH = top + 3
    const tile = texMat(T.tile, { roughness: 0.6 })
    const tg = (len: number, h: number) => uvScale(new THREE.PlaneGeometry(len, h), len / TILE_M.w, h / TILE_M.h)
    // 옆 벽은 벽 너머(z ≥ inset)부터. 복도 안 부분은 한쪽이 화평홀 나무 벽, 다른 쪽은 트인 난간 (영상)
    gmesh(tg(wellLen - inset, wallH), tile, -w / 2, wallH / 2, (wellLen + inset) / 2, Math.PI / 2).name = 'stair-wall'
    gmesh(tg(wellLen - inset, wallH), tile, w / 2, wallH / 2, (wellLen + inset) / 2, -Math.PI / 2)
    if (inset > 0) {
      // 트인 쪽(로컬 -x = 북) 짙은 나무 옆판 (계단 기울기대로) + 세로 난간살
      const n = Math.ceil(inset / run)
      ims(new THREE.BoxGeometry(0.06, 1, run), woodDeep, Array.from({ length: n }, (_, i): Item => {
        const h = (i + 1) * rise + 0.08
        return { p: [-w / 2 - 0.03, h / 2, run * (i + 0.5)], s: [1, h, 1] }
      }))
      for (let k = 0; k <= n; k++) grod(V(-w / 2 + 0.07, k * rise + rise, run * k + 0.1), V(-w / 2 + 0.07, k * rise + rise + 0.85, run * k + 0.1), 0.014, steel)
    }
    if (label.includes('원형커피숍')) {
      // 계단 위로 원형커피숍 안이 보인다 (사용자 요청): 원목 바닥 · 둥근 크림 벽 · 커피 카운터 + 메뉴판 · 둥근 탁자 · 따뜻한 펜던트 등
      const z0 = z1 + 0.3, D = 7, Wc = 9, H = 3.4
      const warm = (c: string, k = 0.35) => M(c, { roughness: 0.7, emissive: hex(c), emissiveIntensity: k })
      const fl = new THREE.PlaneGeometry(Wc, D)
      fl.rotateX(-Math.PI / 2)
      gmesh(fl, warm(P.woodLight, 0.25), 0, top + 0.005, z0 + D / 2)
      const ce = new THREE.PlaneGeometry(Wc, D)
      ce.rotateX(Math.PI / 2)
      gmesh(ce, warm(P.cream, 0.3), 0, top + H, z0 + D / 2)
      // 둥근 벽 (반원통)
      const cw = new THREE.CylinderGeometry(Wc / 2, Wc / 2, H, 32, 1, true, Math.PI / 2, Math.PI)
      gmesh(cw, M(P.cream, { roughness: 0.85, side: THREE.BackSide, emissive: hex(P.cream), emissiveIntensity: 0.3 }), 0, top + H / 2, z0 + D - Wc / 2)
      for (const s of [-1, 1]) gmesh(new THREE.PlaneGeometry(D - Wc / 2, H), warm(P.cream), s * Wc / 2, top + H / 2, z0 + (D - Wc / 2) / 2, -s * Math.PI / 2)
      // 커피 카운터 (짙은 나무) + 에스프레소 머신 + 메뉴판
      gmesh(new THREE.BoxGeometry(3.6, 1.05, 0.7), M(P.hallWood, { roughness: 0.5 }), 0.6, top + 0.525, z0 + D - 1.6)
      gmesh(new THREE.BoxGeometry(3.7, 0.05, 0.8), M(P.hallFrame, { roughness: 0.3 }), 0.6, top + 1.07, z0 + D - 1.6)
      gmesh(new THREE.BoxGeometry(0.7, 0.45, 0.45), M(P.bandSteel, { metalness: 0.7, roughness: 0.3 }), 1.4, top + 1.32, z0 + D - 1.6)
      gmesh(new THREE.PlaneGeometry(2.6, 0.9), basic({ map: T.sign('☕ 원형커피숍 · MENU', { bg: P.dark, fg: P.light, w: 640, h: 220 }) }), 0.6, top + 2.4, z0 + D - 0.62, Math.PI)
      // 둥근 탁자 · 의자
      for (const [tx, tz] of [[-2.6, z0 + 1.6], [-1.2, z0 + 3.4], [2.6, z0 + 2.2]]) {
        gmesh(new THREE.CylinderGeometry(0.45, 0.45, 0.04, 20), M(P.white, { roughness: 0.4 }), tx, top + 0.74, tz)
        gmesh(new THREE.CylinderGeometry(0.04, 0.04, 0.72, 8), M(P.bandSteel), tx, top + 0.36, tz)
        for (const a of [0, Math.PI]) gmesh(new THREE.BoxGeometry(0.42, 0.45, 0.42), M(P.woodDeep, { roughness: 0.6 }), tx + Math.sin(a) * 0.75, top + 0.225, tz + Math.cos(a) * 0.75)
      }
      // 따뜻한 펜던트 등
      for (const [lx, lz] of [[-2, z0 + 2.4], [1, z0 + 2], [0.6, z0 + D - 2.2]]) {
        gmesh(new THREE.CylinderGeometry(0.01, 0.01, 0.8, 4), M(P.dark), lx, top + H - 0.4, lz)
        gmesh(new THREE.SphereGeometry(0.16, 12, 8), M(P.lamp, { emissive: hex(P.lamp), emissiveIntensity: 1.2 }), lx, top + H - 0.85, lz)
      }
      // 계단 위 끝 남는 위 벽 (천장 경사 끝 ~ 커피숍 천장)
      gmesh(new THREE.PlaneGeometry(w, 0.6), M(P.cream, { roughness: 0.9 }), 0, top + H + 0.3, z0, Math.PI)
    } else gmesh(new THREE.PlaneGeometry(w, 3.2), basic({ map: T.stairTop }), 0, top + 1.6, z1 + 0.3, Math.PI)
    const fl = new THREE.PlaneGeometry(w, 0.3)
    fl.rotateX(-Math.PI / 2)
    gmesh(fl, tread, 0, top, z1 + 0.15)
    const slope = Math.atan2(top + 2.7 - openH, z1 + 0.3)
    const cl = Math.hypot(top + 2.7 - openH, z1 + 0.3)
    const cg = new THREE.PlaneGeometry(w, cl)
    cg.rotateX(Math.PI / 2)
    const cm = gmesh(cg, M(P.cream, { roughness: 0.9, side: THREE.DoubleSide }), 0, (openH + top + 2.7) / 2, (z1 + 0.3) / 2)
    cm.rotation.x = -slope
    const nose = (zz: number) => (Math.max(0, zz) / run) * rise
    const rx = w / 2 - 0.22
    for (let k = 0; k <= steps; k += 3) {
      const zz = run * (k + 0.5)
      grod(V(rx, nose(zz) + rise, zz), V(rx, nose(zz) + rise + 0.9, zz), 0.018, steel)
    }
    grod(V(rx, rise + 0.9, run * 0.5), V(rx, top + 0.9, z1 - run * 0.5), 0.028, steel)
    grod(V(rx, rise + 0.9, run * 0.5), V(rx, 0.9, -0.4), 0.028, steel)
    grod(V(rx, 0, -0.4), V(rx, 0.9, -0.4), 0.02, steel)
    const lx = -w / 2 + 0.07
    grod(V(lx, rise + 0.85, run * 0.5), V(lx, top + 0.85, z1 - run * 0.5), 0.025, steel)
    if (!inset) gmesh(new THREE.PlaneGeometry(2.6, 0.38), basic({ map: T.sign(label, { bg: P.dark, fg: P.light, w: 560, h: 80 }) }), 0, (CEIL + openH) / 2, -0.02, Math.PI)
  }
  {
    // 서쪽 북서·남서: 원형커피숍으로
    for (const c of CAFE_STAIRS) {
      const g = add(new THREE.Group())
      g.position.set(-HALF_W + c.inset, 0, c.z)
      g.rotation.y = -Math.PI / 2 // 로컬 +z → 서쪽
      wideStair(g, CAFE_STAIR.w, CAFE_STAIR.steps, CAFE_STAIR.run, CAFE_STAIR.rise, c.inset ? CEIL : CAFE_STAIR.openH, '↑ 원형커피숍', c.inset)
      g.name = `stairs-to-cafe-${c.pair}`
    }
    // (B2 로 내려가는 계단은 화평홀 옆 계단실 입구 왼쪽 반 — feat/sojeong/hpstair/FoyerStairDoor 가 그린다)
  }

  // ===== 온유홀 벽: 북쪽 복도를 가로막는 노출콘크리트 벽 (사용자 요청, 가운데 온유홀 문) =====
  {
    const w = JOY_BLOCK.z0 + HALF_D
    plane(w, CEIL, concrete, ONYU_WALL_X, CEIL / 2, -HALF_D + w / 2, -Math.PI / 2, CONCRETE_M).name = 'onyu-wall'
    box(0.03, 0.1, w, dark, ONYU_WALL_X - 0.015, 0.05, -HALF_D + w / 2)
  }

  // ===== 북쪽 복도 서쪽 끝 (영상 IMG_7575): 큰 나무 원기둥 · 흰 벽 + 나무 띠 · 계단 옆 검은 세로 판 · 화장실 표지 =====
  {
    const { x, z, r, base } = ROUND_COLUMN
    mesh(new THREE.CylinderGeometry(r, r, CEIL, 32), M(P.woodLight, { roughness: 0.55 }), x, CEIL / 2, z).name = 'round-column'
    mesh(new THREE.CylinderGeometry(r + 0.03, r + 0.03, base, 40), M(P.hallWood, { roughness: 0.5 }), x, base / 2, z)
    // 세로 홈 (짙은 띠 위 옅은 줄)
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2
      box(0.035, base - 0.05, 0.035, M(P.hallFrame, { roughness: 0.6 }), x + Math.sin(a) * (r + 0.045), base / 2, z + Math.cos(a) * (r + 0.045), a)
    }
    // (북쪽 복도 서쪽 끝 벽도 다른 벽과 같은 노출콘크리트 — 사용자 요청으로 흰 칠·나무 띠는 뺐다)
    // 검은 세로 판 (계단 북쪽 옆)
    box(0.08, CEIL, BLACK_PANEL.w, M(P.dark, { roughness: 0.4 }), -HALF_W + 0.05, CEIL / 2, BLACK_PANEL.z)
    // 화장실 표지 (화장실 문 위)
    for (const d of WOOD_DOORS) plane(1.0, 0.3, basic({ map: T.sign('🚻 화장실', { bg: P.white, fg: P.dark, w: 400, h: 120 }) }), d.x, 2.7, d.z + 0.03)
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
