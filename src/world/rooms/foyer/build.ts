/**
 * B1 화평홀·기쁨홀 로비 건축 — 로비·커피숍 build.ts 와 같은 방식: three 객체를 직접 만들어 FoyerHall 이 <primitive>로 넣는다.
 * 배치는 layout.ts, 색은 palette.ts, 무늬는 textures.ts. 반복 물체(의자·기둥·매입등·디딤판)는 InstancedMesh.
 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { PALETTE as P, hex } from '../../palette'
import {
  CEIL, CHAIR_ROWS, CLERESTORY, COLUMNS, COLUMN_R, COLUMN_SPLIT, COVES, DESK, FOLD_TABLE, GLASS_DOOR, GLASS_DOOR_W, GREEN_TABLE,
  CAFE_STAIR, CAFE_STAIRS, CLOSED_DOORS, HALF_D, HALF_W, HALLS, HALL_DOOR, MAT, NOTICE_BOARD, POSTER_BOARD, STAIRS, STEEL_STAIR, VENDING, WOOD_DOORS,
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
  // 북: 노출콘크리트 (유리 양문·유리문·나무 문)
  plane(W2, CEIL, concrete, 0, CEIL / 2, -HALF_D, 0, CONCRETE_M)
  // 남: 노출콘크리트, 커피숍 계단 자리만 뚫는다 (위는 낮은 턱)
  {
    const gx0 = STAIRS.x - STAIRS.w / 2, gx1 = STAIRS.x + STAIRS.w / 2
    for (const [a, b] of [[-HALF_W, gx0], [gx1, HALF_W]]) plane(b - a, CEIL, concrete, (a + b) / 2, CEIL / 2, HALF_D, Math.PI, CONCRETE_M)
    plane(STAIRS.w, CEIL - STAIRS.openH, M(P.cream, { roughness: 0.9 }), STAIRS.x, (CEIL + STAIRS.openH) / 2, HALF_D, Math.PI)
    box(STAIRS.w + 0.1, 0.06, 0.12, woodDeep, STAIRS.x, STAIRS.openH - 0.03, HALF_D - 0.03)
  }
  // 서: 화평홀 가로 나무 띠 (커피숍 계단 2곳만 뚫고 위는 낮은 턱)
  {
    const slat = texMat(T.slat, { roughness: 0.55 })
    const cuts = CAFE_STAIRS.map((c) => [c.z - CAFE_STAIR.w / 2, c.z + CAFE_STAIR.w / 2]).sort((p, q) => p[0] - q[0])
    let z = -HALF_D
    for (const [c0, c1] of [...cuts, [HALF_D, HALF_D]]) {
      if (c0 > z) plane(c0 - z, CEIL, slat, -HALF_W, CEIL / 2, (z + c0) / 2, Math.PI / 2, { w: SLAT_M, h: SLAT_M }).name = 'hwapyeong-wall'
      if (c1 > c0) {
        plane(c1 - c0, CEIL - CAFE_STAIR.openH, M(P.cream, { roughness: 0.9 }), -HALF_W, (CEIL + CAFE_STAIR.openH) / 2, (c0 + c1) / 2, Math.PI / 2)
        box(0.12, 0.06, c1 - c0 + 0.1, woodDeep, -HALF_W + 0.03, CAFE_STAIR.openH - 0.03, (c0 + c1) / 2)
      }
      z = c1
    }
  }
  // 동: 기쁨홀 크림 블록 벽과 높은 창 띠
  {
    const block = texMat(T.block, { roughness: 0.85 })
    plane(D2, CLERESTORY.y0, block, HALF_W - 0.01, CLERESTORY.y0 / 2, 0, -Math.PI / 2, BLOCK_M).name = 'joy-wall'
    plane(D2, CEIL - CLERESTORY.y1, block, HALF_W - 0.01, (CEIL + CLERESTORY.y1) / 2, 0, -Math.PI / 2, BLOCK_M)
    const cLen = CLERESTORY.z1 - CLERESTORY.z0
    const ch = CLERESTORY.y1 - CLERESTORY.y0
    plane(cLen, ch, basic({ map: T.clerestory }), HALF_W - 0.02, (CLERESTORY.y0 + CLERESTORY.y1) / 2, (CLERESTORY.z0 + CLERESTORY.z1) / 2, -Math.PI / 2, { w: 2, h: ch })
    for (const [a, b] of [[-HALF_D, CLERESTORY.z0], [CLERESTORY.z1, HALF_D]])
      plane(b - a, ch, block, HALF_W - 0.01, (CLERESTORY.y0 + CLERESTORY.y1) / 2, (a + b) / 2, -Math.PI / 2, BLOCK_M)
    box(0.22, 0.08, cLen, M(P.cream, { roughness: 0.8 }), HALF_W - 0.11, CLERESTORY.y0 - 0.04, (CLERESTORY.z0 + CLERESTORY.z1) / 2)
  }
  // 걸레받이
  box(W2, 0.1, 0.03, dark, 0, 0.05, -HALF_D + 0.015)
  box(0.03, 0.1, D2, dark, HALF_W - 0.015, 0.05, 0)
  for (const [a, b] of [[-HALF_D, -9 - CAFE_STAIR.w / 2], [-9 + CAFE_STAIR.w / 2, 9 - CAFE_STAIR.w / 2], [9 + CAFE_STAIR.w / 2, HALF_D]]) box(0.03, 0.1, b - a, dark, -HALF_W + 0.015, 0.05, (a + b) / 2)
  for (const [a, b] of [[-HALF_W, STAIRS.x - STAIRS.w / 2], [STAIRS.x + STAIRS.w / 2, HALF_W]]) box(b - a, 0.1, 0.03, dark, (a + b) / 2, 0.05, HALF_D - 0.015)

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
    const strip = new THREE.PlaneGeometry(3.6, 0.05)
    strip.rotateX(Math.PI / 2)
    instanced(strip, basic({ color: hex(P.light) }), [-11.4, -9, -6.6, -4.2, -1.8].map((z) => ({ p: [-13.6, CEIL - 0.004, z] })))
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

  // ===== 화평홀(서)·기쁨홀(동) 나무 양문 + 금속 글자 =====
  {
    const doorMat = texMat(T.hallDoor, { roughness: 0.55 })
    for (const h of HALLS) {
      const { w, h: dh } = HALL_DOOR
      const sx = Math.sign(h.wallX) // -1 서쪽 벽, +1 동쪽 벽
      const ry = -sx * Math.PI / 2
      box(0.1, dh + 0.12, w + 0.24, woodDeep, h.wallX - sx * 0.05, (dh + 0.12) / 2, h.z)
      plane(w, dh, doorMat, h.wallX - sx * 0.11, dh / 2, h.z, ry).name = `hall-door-${h.name}`
      floorPlane(1.0, w + 0.3, dark, h.wallX - sx * 0.5, 0.009, h.z)
    }
    const metal = P.letterMetal
    const [hw, jy] = HALLS
    plane(2.4, 0.3, basic({ map: T.letters('화평홀 / Hwapyeong Hall', { color: metal, w: 768, h: 96 }), transparent: true, depthWrite: false }),
      -HALF_W + 0.02, 2.05, hw.z + HALL_DOOR.w / 2 + 1.6, Math.PI / 2).name = 'hwapyeong-letters'
    plane(2.0, 0.32, basic({ map: T.letters('기쁨홀 / Joy Hall', { color: metal, w: 640, h: 104 }), transparent: true, depthWrite: false }),
      HALF_W - 0.03, 2.25, jy.z + HALL_DOOR.w / 2 + 1.15, -Math.PI / 2).name = 'joy-letters'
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
  }

  // ===== 서쪽 벽 앞: 자판기 · 포스터 게시판 · 접이식 테이블 =====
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

  // ===== 남동: 지상주차장 유리 양문 (→ 두란노 서점 앞 길) =====
  {
    const [gx] = GLASS_DOOR
    const gw = GLASS_DOOR_W, gh = 3.2
    box(gw + 0.2, gh + 0.1, 0.1, M(P.bronze, { metalness: 0.5, roughness: 0.4 }), gx, (gh + 0.1) / 2, HALF_D - 0.04)
    plane(gw, gh, basic({ map: T.glassDouble }), gx, gh / 2, HALF_D - 0.1, Math.PI).name = 'glass-double-door'
    const red = M(P.rope, { roughness: 0.85 })
    for (const sx of [-1, 1]) {
      box(0.07, 0.95, 0.07, red, gx + sx * 0.13, 1.15, HALF_D - 0.22)
      for (const y of [0.72, 1.58]) box(0.05, 0.05, 0.12, steelDark, gx + sx * 0.13, y, HALF_D - 0.16)
    }
    plane(2.6, 0.34, basic({ map: T.sign('지상주차장 · 두란노 서점 →', { bg: P.dark, fg: P.light, w: 704, h: 96 }) }), gx, gh + 0.32, HALF_D - 0.03, Math.PI)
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
      cx - 0.5, 0.55, z0 - 0.008, Math.PI).name = 'information-letters'
    box(w + 0.06, 0.035, d + 0.08, M(P.woodLight, { roughness: 0.3 }), cx, h + 0.017, (z0 + z1) / 2)
    // 데스크 위: 모니터 · 서류함 · 작은 나무 선반
    box(0.5, 0.32, 0.04, M(P.tvBezel, { roughness: 0.4 }), cx + 0.9, h + 0.3, z1 - 0.25)
    box(0.36, 0.06, 0.28, M(P.paper, { roughness: 0.8 }), cx - 0.3, h + 0.06, (z0 + z1) / 2)
    box(0.7, 0.32, 0.3, M(P.wood, { roughness: 0.5 }), cx - 1.1, h + 0.19, z1 - 0.18)
    // 뒤 벽 낮은 수납장
    box(3.4, 0.9, 0.5, M(P.woodLight, { roughness: 0.55 }), cx, 0.45, HALF_D - 0.25)
    box(0.5, 0.4, 0.4, white, cx + 1, 1.1, HALF_D - 0.25)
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
  const wideStair = (G: THREE.Group, w: number, steps: number, run: number, rise: number, openH: number, label: string) => {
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
    gmesh(tg(wellLen, wallH), tile, -w / 2, wallH / 2, wellLen / 2, Math.PI / 2).name = 'stair-wall'
    gmesh(tg(wellLen, wallH), tile, w / 2, wallH / 2, wellLen / 2, -Math.PI / 2)
    gmesh(new THREE.PlaneGeometry(w, 3.2), basic({ map: T.stairTop }), 0, top + 1.6, z1 + 0.3, Math.PI)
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
    gmesh(new THREE.PlaneGeometry(2.6, 0.38), basic({ map: T.sign(label, { bg: P.dark, fg: P.light, w: 560, h: 80 }) }), 0, (CEIL + openH) / 2, -0.02, Math.PI)
  }
  {
    // 남쪽: 1F 로비(사랑홀 남동 계단)로
    const G = add(new THREE.Group())
    G.position.set(STAIRS.x, 0, HALF_D)
    wideStair(G, STAIRS.w, STAIRS.steps, STAIRS.run, STAIRS.rise, STAIRS.openH, '↑ 1F 로비 · 사랑홀')
    G.name = 'stairs-to-1f'
    // 서쪽 북서·남서: 원형커피숍으로
    for (const c of CAFE_STAIRS) {
      const g = add(new THREE.Group())
      g.position.set(-HALF_W, 0, c.z)
      g.rotation.y = -Math.PI / 2 // 로컬 +z → 서쪽
      wideStair(g, CAFE_STAIR.w, CAFE_STAIR.steps, CAFE_STAIR.run, CAFE_STAIR.rise, CAFE_STAIR.openH, '↑ 원형커피숍')
      g.name = `stairs-to-cafe-${c.pair}`
    }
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
