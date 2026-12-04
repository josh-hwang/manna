/**
 * B1 원형커피숍 건축 — 로비 build.ts 와 같은 방식: three 객체를 직접 만들어 Cafe 가 <primitive>로 넣는다.
 * 배치는 layout.ts, 색은 palette.ts, 무늬는 textures.ts. 반복 물체는 InstancedMesh.
 * 둘레 곡면은 arc()(원 안쪽을 보는 띠), 수평 고리 조각은 sector() 로 만든다.
 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { PALETTE as P, hex } from '../../palette'
import {
  CAFE_TABLES, CEIL, COLUMNS, COLUMN_R, COUNTER, DOOR_R, DRUM, FLOOR_R, HALL_DOORS, HALL_DOOR_KIND, HALL_DOOR_W, LIB_CABINET, LIB_WALL,
  LIGHT_RING, MENTOR_TABLES, CAFE_STAIRS, HWAPYEONG_WALL, PILLARS, PILLAR_R, PLATFORM, POSTER, QT_TABLES, RACK, RAIL, SIGNAGE, STAIR_GAP_HALF, STAIR_SHAPE, TABLE_H, TABLE_R,
  type CafeStair,
  bearingOf, polar, qtSeats, railSpans,
} from './layout'
import { FLOOR_TILE_M, GRANITE_M, PLANK_M, makeCafeTextures } from './textures'
import { addGlassReflection } from '../feat/sojeong/glassReflect'

export interface CafeScene {
  root: THREE.Group
  dispose(): void
}

/** 빛 고리 높이 (카메라 최고 높이 CEIL.out-0.35 보다 위) */
const HALO_Y = CEIL.out - 0.22
const rad = (d: number) => (d * Math.PI) / 180
/** 방위 b 에 서서 원 중심을 보는 물체의 y 회전 (평면 +z 가 중심을 향함) */
const faceIn = (b: number) => -rad(b)
/** 벽(반지름 FLOOR_R)을 따라 m 미터 = 몇 도 */
const deg = (m: number) => (m / FLOOR_R) * (180 / Math.PI)

export function buildCafe(): CafeScene {
  const S = new THREE.Group()
  S.name = 'cafe'
  const T = makeCafeTextures()
  const disposables: THREE.Texture[] = []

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
  const plane = (w: number, h: number, mat: THREE.Material, x: number, y: number, z: number, ry = 0) =>
    mesh(new THREE.PlaneGeometry(w, h), mat, x, y, z, ry)
  /** 방위 b·반지름 r 에서 원 중심을 보는 평면 */
  const planeAt = (w: number, h: number, mat: THREE.Material, b: number, r: number, y: number) => {
    const [x, z] = polar(b, r)
    return plane(w, h, mat, x, y, z, faceIn(b))
  }
  const o3 = new THREE.Object3D()
  type Item = { p: [number, number, number]; ry?: number; s?: [number, number, number] }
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
  const basic = (o: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial(o)
  const texMat = (t: THREE.Texture, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, ...o })
  /** 텍스처 복제 (반복 수를 따로) */
  const rep = (t: THREE.Texture, rx: number, ry: number) => {
    const c = t.clone()
    c.needsUpdate = true
    c.repeat.set(rx, ry)
    disposables.push(c)
    return c
  }

  /**
   * 둥근 띠 (반지름 r, 방위 b0→b1, 높이 y0→y1). 기본은 원 중심 쪽을 보고(outward=false),
   * u 는 보는 사람 기준 왼→오, v 는 아래→위.
   */
  const arcGeo = (r: number, b0: number, b1: number, y0: number, y1: number, outward = false) => {
    const n = Math.max(2, Math.ceil(Math.abs(b1 - b0) / 3))
    const pos: number[] = [], uv: number[] = [], idx: number[] = []
    for (let i = 0; i <= n; i++) {
      const t = i / n
      const [x, z] = polar(b0 + (b1 - b0) * t, r)
      pos.push(x, y0, z, x, y1, z)
      const u = outward ? 1 - t : t
      uv.push(u, 0, u, 1)
      if (i > 0) {
        const a = (i - 1) * 2, b = a + 1, c = a + 2, d = a + 3
        if (outward) idx.push(a, d, c, a, b, d)
        else idx.push(a, c, d, a, d, b)
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.setIndex(idx)
    g.computeVertexNormals()
    return g
  }
  const arc = (r: number, b0: number, b1: number, y0: number, y1: number, mat: THREE.Material, outward = false) =>
    add(new THREE.Mesh(arcGeo(r, b0, b1, y0, y1, outward), mat))
  /** 수평 고리 조각 (r0..r1, 방위 b0..b1) — up 이면 위를 보고(바닥·상판), 아니면 아래를 본다(천장) */
  const sectorGeo = (r0: number, r1: number, b0: number, b1: number, y: number, up: boolean) => {
    const seg = Math.max(3, Math.ceil(Math.abs(b1 - b0) / 3))
    const g = up
      ? new THREE.RingGeometry(r0, r1, seg, 1, rad(90 - b1), rad(b1 - b0)).rotateX(-Math.PI / 2)
      : new THREE.RingGeometry(r0, r1, seg, 1, rad(b0 - 90), rad(b1 - b0)).rotateX(Math.PI / 2)
    return g.translate(0, y, 0)
  }
  const sector = (r0: number, r1: number, b0: number, b1: number, y: number, mat: THREE.Material, up: boolean) =>
    add(new THREE.Mesh(sectorGeo(r0, r1, b0, b1, y, up), mat))

  /** 둘레 벽: 크림에 원목빛을 은은히 스스로 밝혀 그늘에서도 회색으로 가라앉지 않게 */
  const wallCream = M(P.cream, { roughness: 0.92, emissive: hex(P.woodLight), emissiveIntensity: 0.2, toneMapped: false })
  /** 천장(아래를 보는 면)은 반구광 땅 색만 받아 칙칙해지므로 은은히 스스로 밝힌다 */
  const ceilMat = M(P.cream, { roughness: 0.95, emissive: hex(P.glowSoft), emissiveIntensity: 0.3, toneMapped: false })
  const wood = M(P.wood, { roughness: 0.55 })
  const gold = M(P.gold, { metalness: 0.6, roughness: 0.35 })
  const steel = M(P.steel, { metalness: 0.7, roughness: 0.3 })
  const dark = M(P.dark, { roughness: 0.7 })
  const soffit = M(P.soffit, { roughness: 0.6 })
  const granite = texMat(rep(T.granite, 1, 1), { roughness: 0.45 })

  // ===== 바닥: 원형 베이지 화강암 (반짝임) =====
  {
    const r = FLOOR_R
    T.floor.repeat.set((2 * r) / FLOOR_TILE_M, (2 * r) / FLOOR_TILE_M)
    const floor = new THREE.Mesh(new THREE.CircleGeometry(r, 96), new THREE.MeshStandardMaterial({ map: T.floor, roughness: 0.38, metalness: 0.04 }))
    floor.rotation.x = -Math.PI / 2
    add(floor)
  }

  // ===== 둘레 벽: 크림 + 화강암 걸레받이 (계단 4곳 · 지상주차장 유리문 자리만 비움) =====
  const gaps = CAFE_STAIRS.map((st) => st.bearing).sort((a, b) => a - b)
  // 지상주차장 유리문은 투명 — 문 너머 앞 통로가 보이도록 벽을 문 폭만큼 뚫는다 (소정 작업, 사용자 요청)
  const PASS_B = 180, PASS_HALF = deg(HALL_DOOR_W / 2 + 0.12), PASS_DOOR_H = 2.62
  const cuts: [number, number][] = [
    ...gaps.map((b): [number, number] => [b - STAIR_GAP_HALF, b + STAIR_GAP_HALF]),
    [PASS_B - PASS_HALF, PASS_B + PASS_HALF] as [number, number],
  ].sort((p, q) => p[0] - q[0])
  const wallSpans: [number, number][] = cuts.map(([, e], i) => [e, i + 1 < cuts.length ? cuts[i + 1][0] : cuts[0][0] + 360])
  arc(FLOOR_R, PASS_B - PASS_HALF, PASS_B + PASS_HALF, PASS_DOOR_H, CEIL.out, wallCream) // 유리문 위 벽
  for (const [b0, b1] of wallSpans) {
    arc(FLOOR_R, b0, b1, 0, CEIL.out, wallCream)
    arc(FLOOR_R - 0.02, b0, b1, 0, 0.14, M(P.granite, { roughness: 0.4 }))
    // 원목 징두리 판넬 (허리 높이) + 윗단 몰딩 — 둘레를 따뜻하게 감싼다
    arc(FLOOR_R - 0.01, b0, b1, 0.14, 1.0, M(P.woodLight, { roughness: 0.6 }))
    arc(FLOOR_R - 0.03, b0, b1, 1.0, 1.06, M(P.wood, { roughness: 0.5 }))
  }
  // 계단 입구 위 인방
  for (const b of gaps) arc(FLOOR_R, b - STAIR_GAP_HALF, b + STAIR_GAP_HALF, 2.75, CEIL.out, wallCream)

  // ===== 천장: 둘레(낮음) · 빛 천장 띠(유리 조명판, 높음) · 가운데 원 =====
  {
    const { r0, r1 } = LIGHT_RING
    sector(r1, FLOOR_R, 0, 360, CEIL.out, ceilMat, false)
    // 단 위: 낮은 고리 천장 + 가운데 오목한 둥근 드럼 (가장자리 호박빛 코브 — 영상의 파란 빛 고리를 승인된 따뜻한 톤으로)
    sector(DRUM.r, r0, 0, 360, CEIL.inner, ceilMat, false)
    sector(0.001, DRUM.r, 0, 360, DRUM.h, ceilMat, false)
    // 띠 턱: 바깥쪽 턱은 중심을, 안쪽 턱은 바깥을 본다
    // 빛나는 재질은 톤매핑을 끄고 색 그대로 (ACES 가 호박빛을 회백색으로 빼지 않게)
    // 2차 Task 7: 띠 턱을 코브 조명처럼 따뜻하게 빛내 들어오자마자 '둥근 빛'이 읽히게
    const cove = basic({ map: T.cove, toneMapped: false })
    arc(r1, 0, 360, CEIL.out, CEIL.ring + 0.03, cove)
    arc(r0, 0, 360, CEIL.inner, CEIL.ring + 0.03, cove, true)
    arc(DRUM.r, 0, 360, CEIL.inner, DRUM.h + 0.01, cove)
    // 드럼 안쪽 위 가장자리를 따라 빛나는 띠 (코브 조명 자체)
    {
      const strip = new THREE.Mesh(new THREE.TorusGeometry(DRUM.r - 0.12, 0.05, 6, 128), basic({ color: hex(P.glow), toneMapped: false }))
      strip.rotation.x = Math.PI / 2
      strip.position.y = DRUM.h - 0.08
      add(strip)
    }
    // 조명판 뒤 판 + 조명판 2줄 × 36칸 (사이 틈이 프레임처럼 보인다)
    sector(r0, r1, 0, 360, CEIL.ring + 0.03, basic({ color: hex(P.glow), toneMapped: false }), false)
    const panels: THREE.BufferGeometry[] = []
    const rm = (r0 + r1) / 2
    for (let i = 0; i < 36; i++) {
      const b = i * 10
      panels.push(sectorGeo(r0 + 0.06, rm - 0.04, b + 0.25, b + 9.75, CEIL.ring, false))
      panels.push(sectorGeo(rm + 0.04, r1 - 0.06, b + 0.18, b + 9.82, CEIL.ring, false))
    }
    add(new THREE.Mesh(mergeGeometries(panels)!, basic({ color: hex(P.glowSoft), toneMapped: false })))
    panels.forEach((g) => g.dispose())
    // 띠 가장자리 하얀 둥근 보 (영상의 곡선 몰딩)
    for (const [r, y] of [[r1, CEIL.out], [r0, CEIL.inner], [DRUM.r, CEIL.inner]] as const) {
      const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 8, 128), M(P.white, { roughness: 0.5 }))
      t.rotation.x = Math.PI / 2
      t.position.y = y - 0.02
      add(t)
    }
    // 드럼 둘레 아래로 내려온 빛 고리 (단 위, 눈높이 카메라에서도 원형이 보이게) + 가는 매달기 줄
    {
      const rm2 = DRUM.r + 0.35
      const halo = new THREE.Mesh(new THREE.TorusGeometry(rm2, 0.055, 8, 160), basic({ color: hex(P.glow), toneMapped: false }))
      halo.rotation.x = Math.PI / 2
      halo.position.y = HALO_Y
      add(halo)
      const hang = CEIL.inner - HALO_Y
      const wire = new THREE.CylinderGeometry(0.008, 0.008, hang, 4).translate(0, hang / 2, 0)
      const wires: Item[] = []
      for (let b = 15; b < 360; b += 30) {
        const [x, z] = polar(b, rm2)
        wires.push({ p: [x, HALO_Y, z] })
      }
      instanced(wire, steel, wires)
    }
    // 동그란 매입등
    const dl = new THREE.CircleGeometry(0.14, 14).rotateX(Math.PI / 2)
    const lamp = basic({ color: hex(P.light) })
    const out: Item[] = []
    for (let b = 7.5; b < 360; b += 15) {
      const [x, z] = polar(b, 13)
      out.push({ p: [x, CEIL.out - 0.005, z] })
    }
    const inner: Item[] = [{ p: [0, DRUM.h - 0.005, 0] }]
    for (let b = 0; b < 360; b += 60) {
      const [x, z] = polar(b, 2.9)
      inner.push({ p: [x, DRUM.h - 0.005, z] })
    }
    for (let b = 32.5; b < 360; b += 45) {
      const [x, z] = polar(b, 7.2)
      inner.push({ p: [x, CEIL.inner - 0.005, z] })
    }
    instanced(dl, lamp, out)
    instanced(dl, lamp, inner)
  }

  // ===== 가운데 원목 단: 한 칸 높은 짙은 마루 + 철 난간 + 하얀 원기둥 =====
  const FY = PLATFORM.h
  {
    const { r, h } = PLATFORM
    const top = new THREE.CircleGeometry(r, 96).rotateX(-Math.PI / 2).translate(0, h, 0)
    const t = T.plank
    t.repeat.set((2 * r) / PLANK_M, (2 * r) / PLANK_M)
    add(new THREE.Mesh(top, new THREE.MeshStandardMaterial({ map: t, roughness: 0.28, metalness: 0.06 }))).name = 'cafe-platform'
    // 단 옆면 (짙은 원목 띠)
    arc(r, 0, 360, 0, h, M(P.darkWoodGrain, { roughness: 0.4 }), true)
    const lip = new THREE.Mesh(new THREE.TorusGeometry(r - 0.01, 0.02, 4, 160), M(P.darkWoodSheen, { roughness: 0.3 }))
    lip.rotation.x = Math.PI / 2
    lip.position.y = h
    add(lip)
  }
  {
    // 난간: 입구 사이 구간마다 기둥(약 1.3m 간격) + 가로대 두 줄 (영상처럼 짙은 철)
    const iron = M(P.railing, { metalness: 0.55, roughness: 0.4 })
    const posts: Item[] = []
    const bars: THREE.BufferGeometry[] = []
    const stepDeg = (1.3 / RAIL.r) * (180 / Math.PI)
    for (const [b0, b1] of railSpans()) {
      const n = Math.max(1, Math.round((b1 - b0) / stepDeg))
      for (let i = 0; i <= n; i++) {
        const [x, z] = polar(b0 + ((b1 - b0) * i) / n, RAIL.r)
        posts.push({ p: [x, FY, z] })
      }
      // 토러스 호: 로컬 xy 평면 t=0..arc → 바닥 평면에서 방위 90-t
      for (const [y, tube] of [[RAIL.h, 0.028], [RAIL.h * 0.52, 0.02]] as const)
        bars.push(new THREE.TorusGeometry(RAIL.r, tube, 6, Math.ceil((b1 - b0) / 2), rad(b1 - b0)).rotateZ(rad(90 - b1)).rotateX(-Math.PI / 2).translate(0, FY + y, 0))
    }
    instanced(new THREE.CylinderGeometry(0.022, 0.022, RAIL.h, 6).translate(0, RAIL.h / 2, 0), iron, posts).name = 'platform-rail'
    add(new THREE.Mesh(mergeGeometries(bars)!, iron))
    bars.forEach((g) => g.dispose())
  }
  {
    // 하얀 원기둥 + 아래 1/3 꿀빛 원목 감싸기 (cafe-center.jpg)
    const h = CEIL.inner - FY
    const g = new THREE.CylinderGeometry(PILLAR_R, PILLAR_R, h, 32, 1, true).translate(0, h / 2, 0)
    instanced(g, M(P.pillarWhite, { roughness: 0.6, emissive: hex(P.woodLight), emissiveIntensity: 0.12 }), PILLARS.map(([x, z]) => ({ p: [x, FY, z] }))).name = 'platform-pillars'
    const wh = h * 0.36
    const wrap = new THREE.CylinderGeometry(PILLAR_R + 0.02, PILLAR_R + 0.02, wh, 32, 1, true).translate(0, wh / 2, 0)
    instanced(wrap, texMat(rep(T.woodWrap, 3, 1), { roughness: 0.5 }), PILLARS.map(([x, z]) => ({ p: [x, FY, z] })))
    const cap = new THREE.CylinderGeometry(PILLAR_R + 0.035, PILLAR_R + 0.035, 0.03, 32)
    instanced(cap, M(P.woodDeep, { roughness: 0.5 }), PILLARS.map(([x, z]) => ({ p: [x, FY + wh, z] })))
  }

  // ===== 화강암 원기둥 (둘레) =====
  {
    const h = CEIL.out
    const g = new THREE.CylinderGeometry(COLUMN_R, COLUMN_R, h, 28, 1, true).translate(0, h / 2, 0)
    const colTex = rep(T.granite, 2.2, h / GRANITE_M.h)
    instanced(g, texMat(colTex, { roughness: 0.45 }), COLUMNS.map(([x, z]) => ({ p: [x, 0, z] })))
    // 아래·위 띠
    const band = new THREE.CylinderGeometry(COLUMN_R + 0.03, COLUMN_R + 0.03, 0.12, 28)
    instanced(band, M(P.granite, { roughness: 0.4 }), COLUMNS.map(([x, z]) => ({ p: [x, 0.06, z] })))
    instanced(band, M(P.graniteLight, { roughness: 0.5 }), COLUMNS.map(([x, z]) => ({ p: [x, h - 0.06, z] })))
  }

  // ===== "도서관" 금색 글씨 둥근 화강암 벽 + 앞 나무 장 =====
  {
    const { b0, b1, r } = LIB_WALL
    const len = (rad(b1 - b0) * r)
    arc(r, b0, b1, 0, CEIL.out, texMat(rep(T.granite, len / GRANITE_M.w, CEIL.out / GRANITE_M.h), { roughness: 0.45 }))
    // 양 끝 두께면 (벽에서 튀어나온 만큼)
    for (const b of [b0, b1]) {
      const [x, z] = polar(b, (r + FLOOR_R) / 2)
      plane(FLOOR_R - r, CEIL.out, granite, x, CEIL.out / 2, z, faceIn(b) + Math.PI / 2 * (b === b0 ? 1 : -1))
    }
    arc(r - 0.03, b0 + (b1 - b0) * 0.15, b1 - (b1 - b0) * 0.15, 1.95, 2.55, new THREE.MeshStandardMaterial({ map: T.libLetters, transparent: true, metalness: 0.5, roughness: 0.35, depthWrite: false }))
    const c = LIB_CABINET
    const [x, z] = polar(c.bearing, c.r)
    const cab = box(c.w, c.h, c.d, M(P.honey, { roughness: 0.45 }), x, c.h / 2, z, faceIn(c.bearing))
    cab.name = 'library-cabinet'
    box(c.w + 0.06, 0.04, c.d + 0.06, M(P.honey, { roughness: 0.35 }), x, c.h + 0.02, z, faceIn(c.bearing))
    const [fx, fz] = polar(c.bearing, c.r - c.d / 2 - 0.005)
    plane(c.w - 0.16, c.h - 0.2, M(P.wood, { roughness: 0.5 }), fx, c.h / 2, fz, faceIn(c.bearing))
  }

  // ===== 선교 포스터 벽 =====
  {
    const { b0, b1, y0, y1 } = POSTER
    arc(FLOOR_R - 0.03, b0 - 0.6, b1 + 0.6, y0 - 0.08, y1 + 0.08, dark)
    const m = basic({ map: T.poster })
    m.name = 'mission-poster'
    arc(FLOOR_R - 0.05, b0, b1, y0, y1, m)
  }

  // ===== 세로 안내 화면 =====
  {
    const { bearing: b, r, w, h } = SIGNAGE
    const [x, z] = polar(b, r)
    box(w + 0.08, h + 0.08, 0.1, M(P.tvBezel, { roughness: 0.4 }), x, 0.25 + h / 2, z, faceIn(b))
    box(w + 0.2, 0.06, 0.4, M(P.tvBezel, { roughness: 0.4 }), x, 0.03, z, faceIn(b))
    box(0.12, 0.25, 0.12, M(P.tvBezel, { roughness: 0.4 }), x, 0.15, z, faceIn(b))
    planeAt(w, h, basic({ map: T.signage }), b, r - 0.055, 0.25 + h / 2).name = 'digital-signage'
  }

  // ===== 전단 꽂이 =====
  {
    const { bearing: b, r, w, d, h } = RACK
    const [x, z] = polar(b, r)
    box(w, h, d, M(P.white, { roughness: 0.5 }), x, h / 2, z, faceIn(b))
    const front = new THREE.PlaneGeometry(w - 0.06, h - 0.12).rotateX(-0.1)
    const [fx, fz] = polar(b, r - d / 2 - 0.04)
    mesh(front, texMat(T.brochures, { roughness: 0.7 }), fx, h / 2, fz, faceIn(b)).name = 'flyer-rack'
  }

  // ===== 둘레 문 + 간판 (다가가면 '준비 중') =====
  {
    const doorH = 2.5
    for (const d of HALL_DOORS) {
      const b = bearingOf(d.x, d.z)
      const kind = HALL_DOOR_KIND[d.name]
      const w = HALL_DOOR_W
      const r = FLOOR_R - 0.04
      // 문틀
      const half = deg(w / 2)
      if (d.name === '지상주차장') {
        // 투명문: 틀은 양옆·위 테두리만 (가운데가 막히지 않게)
        for (const [a0, a1] of [[b - deg(w / 2 + 0.12), b - half], [b + half, b + deg(w / 2 + 0.12)]]) arc(r, a0, a1, 0, doorH + 0.12, steel)
        arc(r, b - deg(w / 2 + 0.12), b + deg(w / 2 + 0.12), doorH, doorH + 0.12, steel)
      } else arc(r, b - deg(w / 2 + 0.12), b + deg(w / 2 + 0.12), 0, doorH + 0.12, kind === 'wood' ? M(P.woodDeep, { roughness: 0.6 }) : steel)
      if (d.name === '지상주차장') {
        // 투명 유리 양문 + 가운데 세로 틀 (문 너머 앞 통로가 보인다 — feat/sojeong/cafe/ParkingPassPeek)
        const clear = new THREE.MeshStandardMaterial({ color: hex(P.hallGlass), transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.3, depthWrite: false, side: THREE.DoubleSide })
        arc(r - 0.02, b - half, b + half, 0, doorH, clear).name = `hall-door-${d.name}`
        arc(r - 0.03, b - deg(0.04), b + deg(0.04), 0, doorH, steel)
        arc(r - 0.03, b - half, b + half, 1.0, 1.06, steel)
      } else {
        const dm = basic({ map: T.door[kind] })
        if (kind === 'wood') dm.color.setScalar(0.92)
        arc(r - 0.02, b - half, b + half, 0, doorH, dm).name = `hall-door-${d.name}`
      }
      // 유리문에는 커피숍 안이 비친다 (둥근 벽이라 문 앞에 평평한 거울 한 장, 안쪽을 본다)
      if (kind === 'glass') {
        const [gx, gz] = polar(b, r - 0.05)
        const g = add(new THREE.Group())
        g.position.set(gx, doorH / 2, gz)
        g.rotation.y = faceIn(b)
        addGlassReflection(g, w * 0.98, doorH, { opacity: d.name === '지상주차장' ? 0.22 : 0.3 })
      }
      // 간판 (문 위)
      const sign = T.sign(d.name, { bg: P.dark, fg: P.goldLight, w: 640, h: 128, serif: false })
      const sw = Math.min(2.6, 0.55 + d.name.length * 0.32)
      const sh = deg(sw / 2)
      arc(r - 0.04, b - sh, b + sh, doorH + 0.22, doorH + 0.62, basic({ map: sign }))
      // 문턱
      const th = sectorGeo(DOOR_R - 0.3, FLOOR_R, b - half, b + half, 0.006, true)
      add(new THREE.Mesh(th, M(P.granite, { roughness: 0.5 })))
    }
  }

  // ===== 동쪽 화평홀 회색 둥근 벽 (약도의 회색 호) — 가운데 화평홀 나무 문 =====
  {
    const { b0, b1, r } = HWAPYEONG_WALL
    const len = rad(b1 - b0) * r
    arc(r, b0, b1, 0, CEIL.out, texMat(rep(T.granite, len / GRANITE_M.w, CEIL.out / GRANITE_M.h), { roughness: 0.5 })).name = 'hwapyeong-wall'
    for (const b of [b0, b1]) {
      const [x, z] = polar(b, (r + FLOOR_R) / 2)
      plane(FLOOR_R - r, CEIL.out, granite, x, CEIL.out / 2, z, faceIn(b) + Math.PI / 2 * (b === b0 ? 1 : -1))
    }
  }

  // ===== 둘레 계단 4개: 북서·남서는 1층 로비로 올라가고, 북동·남동은 화평홀·기쁨홀 로비로 내려간다 =====
  const stair = (st: CafeStair) => {
    const { bearing: b, dir } = st
    const { width, steps, run, rise } = STAIR_SHAPE
    const r0 = dir > 0 ? STAIR_SHAPE.r0 : FLOOR_R
    const ry = Math.PI - rad(b) // 상자 로컬 z = 바깥(반지름) 방향
    const stone = M(P.stone, { roughness: 0.4 })
    const stepItems: Item[] = [], noseItems: Item[] = []
    const depth = 4
    for (let i = 0; i < steps; i++) {
      const [x, z] = polar(b, r0 + run * (i + 0.5))
      const [ex, ez] = polar(b, r0 + run * i + 0.02)
      if (dir > 0) {
        const h = (i + 1) * rise
        stepItems.push({ p: [x, h / 2, z], ry, s: [1, h, 1] })
        noseItems.push({ p: [ex, h + 0.015, ez], ry }) // 디딤판 앞 금색 줄
      } else {
        const yTop = -(i + 1) * rise
        const h = depth + yTop
        stepItems.push({ p: [x, -depth + h / 2, z], ry, s: [1, h, 1] })
        noseItems.push({ p: [ex, yTop + 0.015, ez], ry })
      }
    }
    instanced(new THREE.BoxGeometry(width, 1, run), stone, stepItems).name = dir > 0 ? 'stairs-up' : 'stairs-down'
    instanced(new THREE.BoxGeometry(width, 0.03, 0.04), gold, noseItems)
    const r1 = r0 + run * steps
    const top = dir * steps * rise
    const yLo = Math.min(0, top), yHi = Math.max(0, top) + 2.6
    // 계단실: 양옆 벽 · 끝 벽 · 천장
    const t = [Math.cos(rad(b)), Math.sin(rad(b))] // 접선(방위 증가 방향)
    const mid = (r0 + r1) / 2 + 0.2
    const [mx, mz] = polar(b, mid)
    const wallLen = r1 - FLOOR_R + 0.8
    const [wx, wz] = polar(b, FLOOR_R - 0.2 + wallLen / 2)
    for (const s of [-1, 1]) {
      const px = wx + t[0] * s * (width / 2 + 0.02), pz = wz + t[1] * s * (width / 2 + 0.02)
      plane(wallLen, yHi - yLo, M(P.woodLight, { roughness: 0.6, side: THREE.DoubleSide }), px, (yHi + yLo) / 2, pz, ry + Math.PI / 2).name = 'stair-wall'
      // 금색 손잡이 (계단 기울기를 따라)
      const hx = mx + t[0] * s * (width / 2 - 0.08), hz = mz + t[1] * s * (width / 2 - 0.08)
      const len = Math.hypot(r1 - r0, top)
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, len, 8), gold)
      rail.position.set(hx, top / 2 + 0.95, hz)
      const [ux, uz] = polar(b, 1)
      rail.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(ux * (r1 - r0), top, uz * (r1 - r0)).normalize())
      add(rail)
    }
    const [ex, ez] = polar(b, r1 + 0.6)
    plane(width + 0.1, yHi - yLo, M(P.cream, { roughness: 0.9 }), ex, (yHi + yLo) / 2, ez, faceIn(b))
    // 계단 끝 밝은 빛 (위층 로비 / 아래 화평홀 복도)
    const [lx, lz] = polar(b, r1 + 0.58)
    plane(width - 0.3, 1.6, basic({ color: hex(P.light) }), lx, top + 1.1, lz, faceIn(b))
    mesh(new THREE.PlaneGeometry(width + 0.1, wallLen + 0.6).rotateX(Math.PI / 2), M(P.cream, { roughness: 0.9 }), wx, Math.max(CEIL.out, top + 2.6), wz, ry)
    // 입구 위 표지
    const sign = T.sign(st.label, { bg: P.dark, fg: P.light, w: 640, h: 128, serif: false })
    const half = deg(1.25)
    arc(FLOOR_R - 0.04, b - half, b + half, 2.8, 3.2, basic({ map: sign })).name = 'stair-sign'
  }
  CAFE_STAIRS.forEach(stair)

  // ===== 둥근 나무 커피 카운터 + 진열 냉장고 + 뒤 벽 + 위 검은 띠·매달린 메뉴판 =====
  {
    const { r0, depth, b0, bFridge, b1, h } = COUNTER
    const rb = r0 + depth
    const len = rad(bFridge - b0) * r0
    // 나무 앞판 + 상판 + 아래 걸레받이
    arc(r0, b0, bFridge, 0.1, h, texMat(rep(T.counter, len / 2.4, 1), { roughness: 0.5 })).name = 'coffee-counter'
    arc(r0 + 0.04, b0, bFridge, 0, 0.1, dark)
    sector(r0 - 0.06, rb, b0, bFridge, h, M(P.woodLight, { roughness: 0.35 }), true)
    arc(r0 - 0.06, b0, bFridge, h - 0.04, h, wood)
    arc(rb, b0, bFridge, 0, h, M(P.wood, { roughness: 0.6 }), true)
    // 진열 냉장고 (빛나는 유리)
    arc(r0, bFridge, b1, 0, 0.28, steel)
    arc(r0, bFridge, b1, 0.28, 1.38, basic({ map: T.fridge })).name = 'display-fridge'
    sector(r0 - 0.04, rb, bFridge, b1, 1.4, steel, true)
    arc(rb, bFridge, b1, 0, 1.4, steel, true)
    // 양 끝 옆판
    for (const [b, hh] of [[b0, h], [b1, 1.4]] as const) {
      const [x, z] = polar(b, (r0 + rb) / 2)
      plane(depth, hh, M(P.wood, { roughness: 0.6, side: THREE.DoubleSide }), x, hh / 2, z, faceIn(b) + Math.PI / 2)
    }
    // 카운터 위 컵·계산대
    const cups: Item[] = []
    for (let b = b0 + 3; b < bFridge - 2; b += 6) {
      const [x, z] = polar(b, r0 + 0.35)
      cups.push({ p: [x, h + 0.08, z] })
    }
    instanced(new THREE.CylinderGeometry(0.07, 0.055, 0.16, 12), M(P.white, { roughness: 0.4 }), cups)
    // 뒤 작업대 + 커피 머신 + 메뉴판 (COUNTER 146°~172° 뒤 벽에 맞춘다)
    sector(FLOOR_R - 0.75, FLOOR_R, b0 - 1, b1 + 1, 0.92, M(P.woodLight, { roughness: 0.4 }), true)
    arc(FLOOR_R - 0.75, b0 - 1, b1 + 1, 0, 0.92, M(P.wood, { roughness: 0.6 }))
    // 뒤 작업대 양 끝 옆면 막기 (사용자 요청: 옆이 뚫려 보이지 않게)
    for (const b of [b0 - 1, b1 + 1]) {
      const [x, z] = polar(b, FLOOR_R - 0.375)
      plane(0.75, 0.92, M(P.wood, { roughness: 0.6, side: THREE.DoubleSide }), x, 0.46, z, faceIn(b) + Math.PI / 2)
    }
    for (const b of [b0 + 4, b0 + 9]) {
      const [x, z] = polar(b, FLOOR_R - 0.42)
      box(0.7, 0.5, 0.5, M(P.espresso, { metalness: 0.4, roughness: 0.35 }), x, 1.17, z, faceIn(b))
      const [sx, sz] = polar(b, FLOOR_R - 0.68)
      box(0.5, 0.06, 0.04, steel, sx, 1.3, sz, faceIn(b))
    }
    // 선반 위 상자들
    for (const b of [bFridge - 3, bFridge + 2, b1 - 2]) {
      const [x, z] = polar(b, FLOOR_R - 0.25)
      box(0.8, 0.04, 0.35, wood, x, 1.7, z, faceIn(b))
      box(0.24, 0.22, 0.2, M(P.paper, { roughness: 0.8 }), x, 1.83, z, faceIn(b))
    }
    // 카운터 위 검은 띠 (천장에서 내려옴) — TV 2대는 사용자 요청으로 제거
    const sb = 2.6
    arc(r0 + 0.25, b0 - 1, b1 + 1, sb, CEIL.out, soffit)
    sector(r0 + 0.25, FLOOR_R, b0 - 1, b1 + 1, sb, soffit, false)
    // 양 끝 옆면도 앞면처럼 막는다 (사용자 요청: 옆이 비어 보이지 않게)
    {
      const sideM = M(P.soffit, { roughness: 0.6, side: THREE.DoubleSide })
      const len = FLOOR_R - (r0 + 0.25)
      for (const b of [b0 - 1, b1 + 1]) {
        const [x, z] = polar(b, (r0 + 0.25 + FLOOR_R) / 2)
        plane(len, CEIL.out - sb, sideM, x, (sb + CEIL.out) / 2, z, faceIn(b) + Math.PI / 2)
      }
    }
    // 카운터 상단 검은 띠 위에 붙인 메뉴판 (나무 테두리, 아래 판매 직원·카운터가 가리지 않게)
    {
      const bm = (b0 + bFridge) / 2
      const [x, z] = polar(bm, r0 + 0.17)
      const g = add(new THREE.Group())
      g.position.set(x, 3.45, z) // 검은 띠(2.6~4.5) 상단 중앙
      g.rotation.set(0, faceIn(bm), 0)
      add(new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.2, 0.06), wood), g)
      const face = add(new THREE.Mesh(new THREE.PlaneGeometry(2.16, 1.08), basic({ map: T.menu })), g)
      face.position.z = 0.032
      face.name = 'menu-board'
    }
  }

  // ===== 테이블 (모두 가운데 단 위): 일반 하얀 원탁 (의자 2–4) · QT 3 (의자 2) · 양육 2 (크림 상판 + 번호 표지) =====
  {
    const tables: { x: number; z: number; mentor: boolean; seats: [number, number][] }[] = [
      ...CAFE_TABLES.map((t) => ({ x: t.x, z: t.z, mentor: false, seats: t.seats })),
      ...QT_TABLES.map((t) => ({ x: t.x, z: t.z, mentor: false, seats: qtSeats(t) })),
      ...MENTOR_TABLES.map((t) => ({ x: t.x, z: t.z, mentor: true, seats: t.seats })),
    ]
    const top = new THREE.CylinderGeometry(TABLE_R, TABLE_R, 0.035, 32)
    instanced(top, M(P.white, { roughness: 0.35 }), tables.filter((t) => !t.mentor).map((t) => ({ p: [t.x, FY + TABLE_H, t.z] })))
    instanced(top, M(P.mentorTop, { roughness: 0.35 }), tables.filter((t) => t.mentor).map((t) => ({ p: [t.x, FY + TABLE_H, t.z] })))
    instanced(new THREE.CylinderGeometry(0.035, 0.035, TABLE_H, 10), steel, tables.map((t) => ({ p: [t.x, FY + TABLE_H / 2, t.z] })))
    instanced(new THREE.CylinderGeometry(0.24, 0.27, 0.03, 24), steel, tables.map((t) => ({ p: [t.x, FY + 0.015, t.z] })))
    // 의자: 노란 원목 등받이·좌판 + 짙은 방석 + 철 다리 (로컬 +z 가 테이블 쪽)
    const frame = mergeGeometries([
      new THREE.BoxGeometry(0.44, 0.035, 0.42).translate(0, 0.45, 0),
      new THREE.BoxGeometry(0.42, 0.3, 0.03).translate(0, 0.72, -0.21),
    ])!
    const pad = new THREE.BoxGeometry(0.4, 0.03, 0.36).translate(0, 0.483, 0.01)
    const legs = mergeGeometries([-1, 1].flatMap((sx) => [-1, 1].map((sz) => new THREE.CylinderGeometry(0.014, 0.014, 0.45, 6).translate(sx * 0.19, 0.225, sz * 0.18))))!
    const chairs: Item[] = []
    for (const t of tables) {
      for (const [sx, sz] of t.seats) chairs.push({ p: [sx, FY, sz], ry: Math.atan2(t.x - sx, t.z - sz) })
    }
    instanced(frame, M(P.chairHoney, { roughness: 0.45 }), chairs)
    instanced(pad, M(P.chairHoney, { roughness: 0.6 }), chairs)
    instanced(legs, steel, chairs)
    // QT 테이블 위 성경책
    instanced(new THREE.BoxGeometry(0.2, 0.04, 0.26), M(P.woodDeep, { roughness: 0.6 }), QT_TABLES.map((t) => ({ p: [t.x + 0.08, FY + TABLE_H + 0.035, t.z - 0.05], ry: 0.3 })))
    // 양육 테이블 번호 표지: 테이블 북쪽 스탠드 + 상판 위 삼각 명패
    for (const t of MENTOR_TABLES) {
      const label = `양육 ${t.id}`
      const tx = T.sign(label, { bg: P.cream, fg: P.dark, w: 384, h: 160, serif: false })
      const g = add(new THREE.Group())
      g.name = `mentor-sign-${t.id}`
      g.position.set(t.x, FY, t.z - 0.6)
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.25, 8), gold), g).position.y = 0.625
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.03, 16), gold), g).position.y = 0.015
      add(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.28, 0.025), M(P.woodDeep, { roughness: 0.5 })), g).position.y = 1.4
      for (const s of [1, -1]) {
        const f = add(new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.23), basic({ map: tx })), g)
        f.position.set(0, 1.4, s * 0.014)
        if (s < 0) f.rotation.y = Math.PI
      }
      // 상판 위 명패
      for (const s of [1, -1]) {
        const f = mesh(new THREE.PlaneGeometry(0.24, 0.1), basic({ map: tx, side: THREE.DoubleSide }), t.x, FY + TABLE_H + 0.07, t.z + s * 0.025, s > 0 ? 0 : Math.PI)
        f.rotation.x = -s * 0.35
      }
    }
  }

  return {
    root: S,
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
