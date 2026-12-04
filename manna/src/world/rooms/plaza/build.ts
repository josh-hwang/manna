/**
 * 1F 두란노 서점 앞 건축 — 로비 build.ts 와 같은 방식: three 객체를 직접 만들어 Plaza 가 <primitive>로 넣는다.
 * 배치는 layout.ts, 색은 palette.ts, 무늬는 textures.ts. 반복 물체(라바콘·주차선·매입등)는 InstancedMesh. 그림자 없음.
 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { PALETTE as P, hex } from '../../palette'
import {
  BARRIER, BOOTH, BOXES, BUILDING_X, CANOPY, COLUMNS, COLUMN_R, DECK_X0, EDGE_CONES, ENTRANCE, FACADE_Z, FOYER_DOOR, FOYER_WALL_Z,
  FREEZER, GLASS_DOOR_W, GLASS_WALLS, PARKING_DOOR, HOUSES, PARKING_ROWS, PERIMETER_X, PLAZA_CONES, PLAZA_EXTENT, POSTERS, RACK, SLAT_H, TREES, BOOK_DOOR,
} from './layout'
import { BRICK_M, CARPET_M, CURTAIN_M, DECK_M, FAN_M, GRANITE_M, SLAT_M, makePlazaTextures } from './textures'
import { addGlassReflection } from '../feat/sojeong/glassReflect'

export interface PlazaScene {
  root: THREE.Group
  dispose(): void
}

type Item = { p: [number, number, number]; ry?: number; s?: [number, number, number] }

/** 북쪽 건물(서점) 높이 / 남쪽 건물(로비) 높이 / 서쪽 건물 높이 */
const NORTH_H = 11
const SOUTH_H = 8.5
const WEST_H = 12

/**
 * asView: 다른 방(두란노 서점 1F)의 유리문 너머로 보이는 풍경으로 쓸 때 — 서점 입구 쪽 외벽(나무 띠·들여다보이는 가짜 서점 안)은 빼서
 * 서점 안에서 이 길(화강암 벽 · B1 로비 유리 양문 · 커튼월 · 데크)이 그대로 보이게 한다
 */
export function buildPlaza(opts: { asView?: boolean } = {}): PlazaScene {
  const S = new THREE.Group()
  S.name = 'plaza'
  const T = makePlazaTextures()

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
  /** x0..x1 × y0..y1 벽 조각 (ry 로 방향) — 가로축이 x 면 ry 0/π, z 면 ±π/2 */
  const wallX = (x0: number, x1: number, y0: number, y1: number, z: number, mat: THREE.Material, ry: number, tile?: { w: number; h: number }) =>
    plane(x1 - x0, y1 - y0, mat, (x0 + x1) / 2, (y0 + y1) / 2, z, ry, tile)
  const wallZ = (z0: number, z1: number, y0: number, y1: number, x: number, mat: THREE.Material, ry: number, tile?: { w: number; h: number }) =>
    plane(z1 - z0, y1 - y0, mat, x, (y0 + y1) / 2, (z0 + z1) / 2, ry, tile)
  /** 바닥에 눕힌 평면 */
  const floorPlane = (w: number, d: number, mat: THREE.Material, x: number, y: number, z: number, tile?: number | { w: number; d: number }) => {
    const g = new THREE.PlaneGeometry(w, d)
    if (typeof tile === 'number') uvScale(g, w / tile, d / tile)
    else if (tile) uvScale(g, w / tile.w, d / tile.d)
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

  const dark = M(P.dark, { roughness: 0.7 })
  const white = M(P.white, { roughness: 0.5 })
  const cream = M(P.cream, { roughness: 0.9 })
  const steel = M(P.steel, { metalness: 0.6, roughness: 0.35 })
  const steelDark = M(P.steelDark, { metalness: 0.4, roughness: 0.5 })
  const yellow = M(P.safetyYellow, { roughness: 0.6 })
  const curtain = texMat(T.curtain, { roughness: 0.35, metalness: 0.25 })
  const granite = texMat(T.granite, { roughness: 0.7 })
  const { x0: cx0, x1: cx1, z0: cz0, z1: cz1, h: CH, t: CT } = CANOPY
  const midZ = (cz0 + cz1) / 2, lenZ = cz1 - cz0

  // ===== 낮 하늘 (돔) + 먼 땅 =====
  {
    const dome = mesh(new THREE.SphereGeometry(110, 32, 16), basic({ map: T.sky, side: THREE.BackSide, depthWrite: false, fog: false }))
    dome.name = 'sky'
    dome.renderOrder = -1
    floorPlane(260, 260, M(P.granite, { roughness: 1 }), 40, -0.03, 0).name = 'far-ground'
  }

  // ===== 바닥: 지붕길 회색 카펫 + 끝 데크 + 노란 선 + 부채꼴 돌 광장 =====
  floorPlane(DECK_X0 - cx0, lenZ, texMat(T.carpet, { color: hex(P.graniteLight), roughness: 0.97 }), (cx0 + DECK_X0) / 2, 0.01, midZ, CARPET_M).name = 'walk-carpet'
  floorPlane(cx1 - DECK_X0, lenZ, texMat(T.deck, { roughness: 0.85 }), (DECK_X0 + cx1) / 2, 0.012, midZ, DECK_M).name = 'deck'
  floorPlane(0.1, lenZ, yellow, cx1 - 0.05, 0.016, midZ).name = 'yellow-edge'
  {
    const { x0, x1, z0, z1 } = PLAZA_EXTENT
    floorPlane(x1 - x0, z1 - z0, texMat(T.fan, { roughness: 0.92 }), (x0 + x1) / 2, 0, (z0 + z1) / 2, FAN_M).name = 'fan-plaza'
  }
  // 카펫 위 비스듬한 노란 줄 두 개 (f11) / 광장 가장자리 회색 배수 매트 (f12)
  for (const [x, z, a] of [[-0.6, -4.6, 0.5], [0.4, -3.4, 0.5]] as const)
    box(4.2, 0.004, 0.06, yellow, x, 0.014, z, a)
  {
    const grate = M(P.carpetDark, { roughness: 0.95 })
    floorPlane(1.5, 2.4, grate, 6.1, 0.008, 0.6).name = 'grate-mat'
  }

  // ===== 지붕(캐노피): 크림 밑면 + 매입등 + 두꺼운 끝 테 =====
  {
    floorPlane(cx1 - cx0, lenZ, cream, (cx0 + cx1) / 2, CH, midZ).rotation.x = Math.PI // 아래를 본다
    box(cx1 - cx0 + 0.3, CT, lenZ, M(P.stone, { roughness: 0.85 }), (cx0 + cx1) / 2 + 0.15, CH + CT / 2 + 0.002, midZ).name = 'canopy'
    box(0.25, CT + 0.35, lenZ, cream, cx1 + 0.15, CH + CT / 2 - 0.17, midZ).name = 'canopy-fascia'
    const lamps: Item[] = []
    for (let x = cx0 + 1.4; x < cx1 - 0.6; x += 2.2) for (let z = cz0 + 1.2; z < cz1 - 0.6; z += 2.4) lamps.push({ p: [x, CH - 0.004, z] })
    const dl = new THREE.CircleGeometry(0.13, 14)
    dl.rotateX(Math.PI / 2)
    instanced(dl, basic({ color: hex(P.light) }), lamps).name = 'downlights'
  }

  // ===== 지붕 끝 둥근 석재 기둥 =====
  {
    const items = COLUMNS.map(([x, z]): Item => ({ p: [x, 0, z] }))
    instanced(new THREE.CylinderGeometry(COLUMN_R, COLUMN_R, CH, 32).translate(0, CH / 2, 0), M(P.graniteLight, { roughness: 0.6 }), items).name = 'columns'
    instanced(new THREE.CylinderGeometry(COLUMN_R + 0.04, COLUMN_R + 0.04, 0.12, 32).translate(0, 0.06, 0), M(P.granite, { roughness: 0.6 }), items)
  }

  // ===== 서쪽: 건물 짙은 유리 커튼월 (화강암 띠 위) =====
  {
    const ry = Math.PI / 2
    wallZ(cz0, cz1, 0.3, CH, BUILDING_X, curtain, ry, { w: CURTAIN_M, h: CURTAIN_M }).name = 'west-curtain'
    wallZ(cz0, cz1, 0, 0.3, BUILDING_X + 0.01, granite, ry, GRANITE_M)
    // 지붕 위로 올라가는 건물 면
    wallZ(cz0, cz1, CH + CT, WEST_H, BUILDING_X, curtain, ry, { w: CURTAIN_M, h: CURTAIN_M })
    // 유리 세로 창틀
    const mull: Item[] = []
    for (let z = cz0 + 1.5; z < cz1; z += 1.5) mull.push({ p: [BUILDING_X + 0.04, CH / 2, z] })
    instanced(new THREE.BoxGeometry(0.06, CH, 0.06), dark, mull)
  }

  // ===== 북쪽: 두란노 서점 입구 — 세로 나무 띠 외벽 + 위 유리 커튼월 + 들여다보이는 서점 안 =====
  if (!opts.asView) {
    const ex0 = BOOK_DOOR[0] - ENTRANCE.w / 2, ex1 = BOOK_DOOR[0] + ENTRANCE.w / 2
    const slat = texMat(T.slat, { roughness: 0.6 })
    const sTile = { w: SLAT_M, h: SLAT_M }
    wallX(cx0, ex0, 0, SLAT_H, FACADE_Z, slat, 0, sTile).name = 'slat-facade'
    wallX(ex1, cx1, 0, SLAT_H, FACADE_Z, slat, 0, sTile)
    wallX(ex0, ex1, ENTRANCE.h, SLAT_H, FACADE_Z, slat, 0, sTile)
    wallX(cx0, cx1, SLAT_H, CH, FACADE_Z, curtain, 0, { w: CURTAIN_M, h: CURTAIN_M }).name = 'north-curtain'
    box(cx1 - cx0, 0.08, 0.12, dark, (cx0 + cx1) / 2, SLAT_H, FACADE_Z + 0.06)
    // 입구 안쪽 (흰 문틀 · 밝은 돌바닥 · 서가가 보이는 안쪽 벽)
    const D = ENTRANCE.depth, zIn = FACADE_Z - D
    wallZ(zIn, FACADE_Z, 0, ENTRANCE.h, ex0, white, Math.PI / 2)
    wallZ(zIn, FACADE_Z, 0, ENTRANCE.h, ex1, white, -Math.PI / 2)
    const top = floorPlane(ENTRANCE.w, D, cream, BOOK_DOOR[0], ENTRANCE.h, FACADE_Z - D / 2)
    top.rotation.x = Math.PI
    floorPlane(ENTRANCE.w, D, M(P.stone, { roughness: 0.5 }), BOOK_DOOR[0], 0.012, FACADE_Z - D / 2)
    plane(ENTRANCE.w, ENTRANCE.h, basic({ map: T.peek }), BOOK_DOOR[0], ENTRANCE.h / 2, zIn).name = 'bookstore-inside'
    // 문틀 (두꺼운 흰 기둥, f11)
    for (const x of [ex0 - 0.09, ex1 + 0.09]) box(0.18, ENTRANCE.h + 0.1, 0.22, white, x, (ENTRANCE.h + 0.1) / 2, FACADE_Z + 0.05)
    box(ENTRANCE.w + 0.36, 0.12, 0.22, white, BOOK_DOOR[0], ENTRANCE.h + 0.06, FACADE_Z + 0.05)
    // 입구 위 작은 간판
    plane(1.5, 0.36, basic({ map: T.sign('duranno · 두란노 서점', { bg: P.dark, fg: P.light, w: 640, h: 154, weight: 600 }) }),
      BOOK_DOOR[0], SLAT_H - 0.32, FACADE_Z + 0.17).name = 'duranno-sign'
    // 신간 포스터
    POSTERS.forEach(([x, y, w, h], i) => {
      plane(w, h, texMat(T.posters[i % T.posters.length], { roughness: 0.7 }), x, y, FACADE_Z + 0.02).name = 'poster'
    })
  }

  // ===== 입구 앞: 흰 아이스크림 냉장고 · 택배 상자 · 진열대 =====
  {
    const { x, z, w, d, h } = FREEZER
    box(w, h - 0.08, d, white, x, (h - 0.08) / 2 + 0.06, z).name = 'ice-cream-freezer'
    box(w - 0.06, 0.06, d - 0.06, M(P.freezerLid, { roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.85 }), x, h + 0.01, z)
    box(w + 0.02, 0.06, d + 0.02, M(P.steel, { roughness: 0.4 }), x, 0.03, z)
    plane(w - 0.1, h * 0.55, basic({ map: T.freezer }), x, h * 0.45, z + d / 2 + 0.005)
    const card = texMat(T.cardboard, { roughness: 0.9 })
    for (const b of BOXES) box(b.w, b.h, b.d, card, b.x, b.y + b.h / 2, b.z, b.ry).name = 'parcel'
    // 진열대: 철 틀 + 선반 3 + 소품
    const r = RACK
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.03, r.h, 0.03, steel, r.x + sx * (r.w / 2 - 0.02), r.h / 2, r.z + sz * (r.d / 2 - 0.02))
    const goods = [P.flyerPink, P.flyerYellow, P.cream, P.flyerBlue, P.flyerGreen]
    for (let k = 0; k < 3; k++) {
      const y = 0.35 + k * 0.5
      box(r.w, 0.025, r.d, white, r.x, y, r.z)
      for (let i = 0; i < 4; i++) box(0.14, 0.2, 0.1, M(goods[(i + k) % goods.length], { roughness: 0.7 }), r.x - 0.27 + i * 0.18, y + 0.11, r.z + 0.05)
    }
    plane(0.5, 0.7, texMat(T.posters[2], { roughness: 0.7 }), r.x, r.h + 0.1, r.z + r.d / 2)
  }

  // ===== 남쪽: B1 로비로 내려가는 유리 양문 (화강암 벽) =====
  {
    const gx = FOYER_DOOR[0], gw = GLASS_DOOR_W, gh = 3
    const ry = Math.PI
    wallX(cx0, gx - gw / 2 - 0.1, 0, CH, FOYER_WALL_Z, granite, ry, GRANITE_M).name = 'south-granite'
    wallX(gx + gw / 2 + 0.1, cx1, 0, CH, FOYER_WALL_Z, granite, ry, GRANITE_M)
    wallX(gx - gw / 2 - 0.1, gx + gw / 2 + 0.1, gh + 0.05, CH, FOYER_WALL_Z, granite, ry, GRANITE_M)
    box(gw + 0.2, gh + 0.1, 0.1, M(P.bronze, { metalness: 0.5, roughness: 0.4 }), gx, (gh + 0.1) / 2, FOYER_WALL_Z - 0.02)
    addGlassReflection(Object.assign(plane(gw, gh, basic({ map: T.glassDoor }), gx, gh / 2, FOYER_WALL_Z - 0.08, ry), { name: 'foyer-glass-door' }), gw, gh)
    // 빨간 천을 감은 세로 손잡이 (f9)
    const red = M(P.rope, { roughness: 0.85 })
    for (const sx of [-1, 1]) {
      box(0.07, 0.95, 0.07, red, gx + sx * 0.13, 1.15, FOYER_WALL_Z - 0.2)
      for (const y of [0.72, 1.58]) box(0.05, 0.05, 0.12, steelDark, gx + sx * 0.13, y, FOYER_WALL_Z - 0.14)
    }
    plane(2.6, 0.36, basic({ map: T.sign('↓ B1 화평홀 · 기쁨홀 로비', { bg: P.dark, fg: P.light, w: 640, h: 96 }) }),
      gx, gh + 0.4, FOYER_WALL_Z - 0.04, ry).name = 'foyer-sign'
    // 문 앞 짙은 매트
    floorPlane(3.2, 1.6, M(P.carpetDark, { roughness: 0.95 }), gx, 0.016, FOYER_WALL_Z - 1)
  }

  // ===== 오른편(동) 지상주차장 출입문: 기둥 사이 화강암 벽 + 금색 틀 유리 양문(빨간 천 손잡이) + 나머지 유리벽 (약도 노란 길·영상 f9/f10) =====
  {
    const { x, z, w, h } = PARKING_DOOR
    const ry = -Math.PI / 2 // 지붕길(서쪽)을 본다
    const glass = M(P.curtainGlassLight, { roughness: 0.15, metalness: 0.25, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    const gold = M(P.goldLight, { metalness: 0.6, roughness: 0.3 })
    for (const [z0, z1] of GLASS_WALLS) {
      wallZ(z0, z1, 0, CH, x, glass, ry).name = 'parking-glass-wall'
      box(0.08, 0.06, z1 - z0, gold, x, h + 0.25, (z0 + z1) / 2)
      box(0.1, 0.08, z1 - z0, dark, x, 0.04, (z0 + z1) / 2)
    }
    // 문 둘레 화강암 벽 (양옆 띠 + 위)
    const gz0 = z - w / 2, gz1 = z + w / 2
    wallZ(gz0 - 0.5, gz0 - 0.1, 0, CH, x - 0.07, granite, ry, GRANITE_M).name = 'parking-granite'
    wallZ(gz1 + 0.1, gz1 + 0.5, 0, CH, x - 0.07, granite, ry, GRANITE_M)
    wallZ(gz0 - 0.1, gz1 + 0.1, h + 0.05, CH, x - 0.07, granite, ry, GRANITE_M)
    // 금색 틀 + 유리 양문 (닫힘)
    box(0.1, h + 0.1, w + 0.2, M(P.bronze, { metalness: 0.5, roughness: 0.4 }), x - 0.02, (h + 0.1) / 2, z).name = 'parking-door-frame'
    addGlassReflection(Object.assign(plane(w, h, basic({ map: T.glassDoor }), x - 0.08, h / 2, z, ry), { name: 'parking-glass-door' }), w, h)
    // 빨간 천을 감은 세로 손잡이 (f9)
    const red = M(P.rope, { roughness: 0.85 })
    for (const sz of [-1, 1]) {
      box(0.07, 0.95, 0.07, red, x - 0.2, 1.15, z + sz * 0.13)
      for (const y of [0.72, 1.58]) box(0.12, 0.05, 0.05, steelDark, x - 0.14, y, z + sz * 0.13)
    }
    plane(1.8, 0.36, basic({ map: T.sign('지상주차장', { bg: P.dark, fg: P.light, w: 512, h: 104 }) }), x - 0.09, h + 0.45, z, ry).name = 'parking-sign'
    // 문 앞 짙은 매트
    floorPlane(1.4, w + 0.6, M(P.carpetDark, { roughness: 0.95 }), x - 0.8, 0.016, z)
  }

  // ===== 지붕 너머 건물 덩어리 (광장에서 보이는 면만) =====
  {
    const cTile = { w: CURTAIN_M, h: CURTAIN_M }
    // 북쪽 건물(서점): 지붕 위 남면 + 광장 쪽 동면
    wallX(cx0, cx1, CH + CT, NORTH_H, FACADE_Z, curtain, 0, cTile)
    wallZ(PLAZA_EXTENT.z0, FACADE_Z, 0, NORTH_H, cx1, curtain, Math.PI / 2, cTile).name = 'north-building'
    box(cx1 - cx0 + 0.6, 0.4, FACADE_Z - PLAZA_EXTENT.z0, cream, (cx0 + cx1) / 2, NORTH_H + 0.2, (FACADE_Z + PLAZA_EXTENT.z0) / 2)
    // 남쪽 건물(로비 위): 지붕 위 북면 + 광장 쪽 동면 (화강암)
    wallX(cx0, cx1, CH + CT, SOUTH_H, FOYER_WALL_Z, granite, Math.PI, GRANITE_M)
    wallZ(FOYER_WALL_Z, PLAZA_EXTENT.z1, 0, SOUTH_H, cx1, granite, Math.PI / 2, GRANITE_M).name = 'south-building'
    box(cx1 - cx0 + 0.6, 0.4, PLAZA_EXTENT.z1 - FOYER_WALL_Z, cream, (cx0 + cx1) / 2, SOUTH_H + 0.2, (FOYER_WALL_Z + PLAZA_EXTENT.z1) / 2)
    // 남쪽 건물 1층 유리 띠
    wallZ(FOYER_WALL_Z + 1, PLAZA_EXTENT.z1 - 2, 0.3, 3.2, cx1 + 0.01, curtain, Math.PI / 2, cTile)
  }

  // ===== 광장: 흰 주차선 · 라바콘 · 노란 관리소 · 차단기 · 끝 담 =====
  {
    const lines: Item[] = []
    for (const r of PARKING_ROWS) {
      for (let i = 0; i <= r.n; i++) lines.push({ p: [r.x0 + r.len / 2, 0.006, r.z0 + i * r.step], s: [r.len, 1, 1] })
      lines.push({ p: [r.x0, 0.006, r.z0 + (r.n * r.step) / 2], s: [0.12, 1, r.n * r.step / 0.12] })
    }
    instanced(new THREE.BoxGeometry(1, 0.01, 0.12), M(P.white, { roughness: 0.8 }), lines).name = 'parking-lines'

    const cones = [...EDGE_CONES, ...PLAZA_CONES].map(([x, z]): Item => ({ p: [x, 0, z] }))
    const coneBody = mergeGeometries([
      new THREE.BoxGeometry(0.42, 0.04, 0.42).translate(0, 0.02, 0),
      new THREE.CylinderGeometry(0.03, 0.16, 0.7, 16).translate(0, 0.39, 0),
    ])!
    instanced(coneBody, M(P.coneBlack, { roughness: 0.6 }), cones).name = 'cones'
    const bands = mergeGeometries([
      new THREE.CylinderGeometry(0.1, 0.118, 0.1, 16).translate(0, 0.48, 0),
      new THREE.CylinderGeometry(0.066, 0.084, 0.07, 16).translate(0, 0.64, 0),
    ])!
    instanced(bands, M(P.white, { roughness: 0.4 }), cones)

    // 관리소: 노란 벽(앞 창은 지붕길 쪽 서면) + 평지붕
    const b = BOOTH
    const boothMat = M(P.boothYellow, { roughness: 0.6 })
    const faceMat = texMat(T.booth, { roughness: 0.5 })
    // BoxGeometry 면 순서 +x, -x, +y, -y, +z, -z → 서면(-x)·남면(+z)에 창
    box(b.w, b.h, b.d, [boothMat, faceMat, boothMat, boothMat, faceMat, boothMat], b.x, b.h / 2, b.z).name = 'parking-booth'
    box(b.w + 0.5, 0.15, b.d + 0.5, dark, b.x, b.h + 0.075, b.z)
    // 차단기: 노란 기둥 상자 + 노란·검정 팔
    const bz = BARRIER.z
    box(0.35, 1.0, 0.35, yellow, BARRIER.x, 0.5, bz).name = 'barrier'
    const arm = new THREE.Group()
    arm.position.set(BARRIER.x, 0.9, bz)
    add(arm)
    for (let k = 0; k < 10; k++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, BARRIER.len / 10), k % 2 ? dark : yellow)
      m.position.z = 0.2 + (k + 0.5) * (BARRIER.len / 10)
      arm.add(m)
    }
    // 노란 A자 바리케이드 몇 개 (f12 오른쪽)
    for (const z of [-17, -18.6]) {
      box(0.06, 0.9, 1.4, yellow, 36, 0.45, z, 0).name = 'barricade'
      box(0.08, 0.22, 1.45, M(P.flyerBlue, { roughness: 0.6 }), 36.02, 0.6, z)
    }

    // 광장 끝 낮은 담 (그 너머 주택가) + 서 있는 차 몇 대
    box(0.4, 1.1, PLAZA_EXTENT.z1 - PLAZA_EXTENT.z0, M(P.brick, { roughness: 0.9 }), PERIMETER_X, 0.55, 0).name = 'perimeter-wall'
    box(0.5, 0.08, PLAZA_EXTENT.z1 - PLAZA_EXTENT.z0, cream, PERIMETER_X, 1.14, 0)
    const glassCar = M(P.curtainGlass, { roughness: 0.2, metalness: 0.3 })
    for (const [z, c] of [[-21.75, P.white], [-16.75, P.steel], [-9.25, P.dark], [-4.25, P.white], [5.75, P.steel]] as const) {
      const g = new THREE.Group()
      g.position.set(42.5, 0, z)
      add(g)
      const body = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.75, 1.8), M(c, { roughness: 0.35, metalness: 0.3 }))
      body.position.y = 0.6
      const cab = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.6, 1.6), glassCar)
      cab.position.set(0.25, 1.25, 0)
      g.add(body, cab)
      for (const [wx, wz] of [[-1.4, -0.85], [-1.4, 0.85], [1.4, -0.85], [1.4, 0.85]]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.2, 14), M(P.tvBezel, { roughness: 0.8 }))
        w.rotation.x = Math.PI / 2
        w.position.set(wx, 0.33, wz)
        g.add(w)
      }
    }
  }

  // ===== 배경 주택가 (박공지붕) · 단풍 나무 =====
  {
    const brick = texMat(T.brick, { roughness: 0.9 })
    const creamWall = texMat(T.creamWall, { roughness: 0.9 })
    const roof = M(P.roofSlate, { roughness: 0.8 })
    for (const h of HOUSES) {
      const g = uvScale(new THREE.BoxGeometry(h.w, h.h, h.d), Math.max(h.w, h.d) / BRICK_M, h.h / BRICK_M)
      mesh(g, h.wall === 'brick' ? brick : creamWall, h.x, h.h / 2, h.z).name = 'house'
      // 박공지붕: 용마루가 x 를 따라 (광장 쪽에서 삼각 박공이 옆으로 보인다)
      const sh = new THREE.Shape()
      sh.moveTo(-h.d / 2 - 0.5, 0); sh.lineTo(h.d / 2 + 0.5, 0); sh.lineTo(0, h.roof); sh.closePath()
      const rg = new THREE.ExtrudeGeometry(sh, { depth: h.w + 0.6, bevelEnabled: false })
      rg.translate(0, 0, -(h.w + 0.6) / 2)
      rg.rotateY(Math.PI / 2)
      mesh(rg, roof, h.x, h.h, h.z)
      box(0.7, 1.6, 0.7, M(P.brick, { roughness: 0.9 }), h.x + h.w * 0.25, h.h + h.roof * 0.6, h.z + h.d * 0.2)
    }
    const leafMat = { red: M(P.mapleRed, { roughness: 0.9 }), orange: M(P.mapleOrange, { roughness: 0.9 }), green: M(P.leafGreen, { roughness: 0.9 }) }
    const trunk = M(P.trunk, { roughness: 0.9 })
    const blob = new THREE.IcosahedronGeometry(1, 1)
    for (const t of TREES) {
      mesh(new THREE.CylinderGeometry(0.18, 0.28, t.h, 8), trunk, t.x, t.h / 2, t.z)
      const leaves = leafMat[t.leaf]
      const a = mesh(blob, leaves, t.x, t.h + t.r * 0.6, t.z)
      a.scale.set(t.r, t.r * 0.85, t.r)
      const b2 = mesh(blob, leaves, t.x + t.r * 0.45, t.h + t.r * 0.35, t.z - t.r * 0.4)
      b2.scale.setScalar(t.r * 0.65)
      a.name = 'tree'
    }
  }

  return {
    root: S,
    dispose() {
      const geos = new Set<THREE.BufferGeometry>()
      const mats = new Set<THREE.Material>()
      S.traverse((o) => {
        const m = o as THREE.Mesh
        if (m.geometry) geos.add(m.geometry)
        if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => mats.add(x))
      })
      geos.forEach((g) => g.dispose())
      mats.forEach((m) => m.dispose())
      T.dispose()
    },
  }
}
