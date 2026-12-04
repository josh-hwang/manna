/**
 * 두란노 서점 건축 — docs/reference/duranno.html 의 build() 이식 (사랑홀 build.ts 와 같은 방식).
 * 좌표·크기·재질·사인은 시안 그대로, 색은 palette.ts, 무늬는 textures.ts. 1F 방과 2F 방(시안 y-4.5)으로 나눠 만들고,
 * WHY JESUS 계단실은 두 방이 같이 그린다(2F 방에서는 4.5 아래로). 시안의 캐릭터·조작·HUD·기능은 없다 (물체만 보인다).
 * 반복 물체(책·상품·의자·조명·디딤판·사람)는 InstancedMesh, 나머지 정적 메시는 재질별로 합친다. 그림자 없음, 점광원 ≤ 6.
 */
import * as THREE from 'three'
import { PALETTE as P, hex } from '../../palette'
import { buildCrowd } from '../../avatar/blockyCrowd'
import { buildPlaza } from '../plaza/build'
import { BOOK_DOOR, FACADE_Z } from '../plaza/layout'
import { disposeTree, mergeStatic } from '../sarang/build'
import { rng } from '../lobby/textures'
import {
  CAFE_PEOPLE, CAFE_TABLES, CARD_STANDS, CLOTH_TABLES, F2, FRAME_WORDS, H2, LIGHTS_1F, LIGHTS_2F, LONG_TABLES, LONG_TABLE_PEOPLE,
  BUNTING, CAFE_COUNTER_T, ENTRY_DOOR, LANDING, RAIL_Z, RISER, RUN, STANDING_1F, TURN, WELL_Z, WIDEN, WREATHS, STANDING_2F, TALL_SHELVES_Z, WIRE_RACKS, type ClothTable, type Seat,
} from './layout'
import { makeDurannoTextures, type DurannoTextures } from './textures'
import { addGlassReflection } from '../feat/sojeong/glassReflect'

export interface DurannoScene {
  root: THREE.Group
  dispose(): void
}

type Mat = THREE.Material | THREE.Material[]
type Col = string
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3()
/** 위치·회전(y, 그다음 x·z)·크기 행렬 */
function xf(x: number, y: number, z: number, o: { ry?: number; rx?: number; rz?: number; s?: [number, number, number] } = {}) {
  _e.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0, 'YXZ')
  _q.setFromEuler(_e)
  _p.set(x, y, z)
  _s.set(...(o.s ?? [1, 1, 1]))
  return new THREE.Matrix4().compose(_p, _q, _s)
}
const mul = (parent: THREE.Matrix4 | undefined, child: THREE.Matrix4) => (parent ? new THREE.Matrix4().multiplyMatrices(parent, child) : child)

/** 방 하나를 짓는 도구 (시안 M/box/arch/plane + 인스턴스 모음) */
function kit(S: THREE.Group, T: DurannoTextures, seed: number) {
  const mc = new Map<string, THREE.MeshStandardMaterial>()
  /** 시안 M(): 색별 재질 캐시 (roughness 0.8) */
  const M = (c: Col, o?: THREE.MeshStandardMaterialParameters) => {
    const k = c + (o ? JSON.stringify(o) : '')
    let m = mc.get(k)
    if (!m) mc.set(k, (m = new THREE.MeshStandardMaterial({ color: hex(c), roughness: 0.8, ...o })))
    return m
  }
  const texMat = (map: THREE.Texture, o?: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ map, roughness: 0.85, ...o })
  const box = (w: number, h: number, d: number, mat: Mat, x: number, y: number, z: number, ry = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)
    m.position.set(x, y, z)
    m.rotation.y = ry
    S.add(m)
    return m
  }
  /** 시안 plane(): 세운 평면 (ry 0 이면 +z 를 본다) */
  const plane = (w: number, h: number, t: THREE.Texture, x: number, y: number, z: number, ry = 0, o: THREE.MeshStandardMaterialParameters = {}) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), texMat(t, o))
    m.position.set(x, y, z)
    m.rotation.y = ry
    S.add(m)
    return m
  }
  const floor = (w: number, d: number, mat: THREE.Material, x: number, y: number, z: number) => {
    const g = new THREE.PlaneGeometry(w, d)
    g.rotateX(-Math.PI / 2)
    const m = new THREE.Mesh(g, mat)
    m.position.set(x, y, z)
    S.add(m)
    return m
  }

  // ---- 인스턴스 모음: key 마다 한 InstancedMesh ----
  const batches = new Map<string, { geo: THREE.BufferGeometry; mat: THREE.Material; list: { m: THREE.Matrix4; c?: THREE.Color }[] }>()
  const unitBox = new THREE.BoxGeometry(1, 1, 1)
  const white = new Map<string, THREE.MeshStandardMaterial>()
  /** 인스턴스마다 색이 다른 재질 (바탕 흰색 × 인스턴스 색) */
  const tinted = (key: string, o?: THREE.MeshStandardMaterialParameters) => {
    let m = white.get(key)
    if (!m) white.set(key, (m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, ...o })))
    return m
  }
  const inst = (key: string, geo: () => THREE.BufferGeometry, mat: THREE.Material, m: THREE.Matrix4, c?: Col) => {
    let b = batches.get(key)
    if (!b) batches.set(key, (b = { geo: geo(), mat, list: [] }))
    b.list.push({ m, c: c ? new THREE.Color(hex(c)) : undefined })
  }
  /** 크기가 제각각인 상자 (단위 상자 × 크기). 색을 주면 인스턴스 색 */
  const ibox = (key: string, mat: THREE.Material, w: number, h: number, d: number, m: THREE.Matrix4, c?: Col) =>
    inst(key, () => unitBox, mat, new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().makeScale(w, h, d)), c)
  const flush = () => {
    for (const [key, { geo, mat, list }] of batches) {
      const im = new THREE.InstancedMesh(geo, mat, list.length)
      im.name = key
      list.forEach(({ m, c }, i) => {
        im.setMatrixAt(i, m)
        if (c) im.setColorAt(i, c)
      })
      im.frustumCulled = false
      S.add(im)
    }
  }
  const r = rng(seed)
  const rnd = (a: number, b: number) => a + r() * (b - a)
  const pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)]

  /** 시안 shelfUnit(): 틀 상자 + 앞면 책등 그림 (parent 행렬 기준) */
  const shelfUnit = (w: number, h: number, d: number, x: number, y: number, z: number, ry: number, t: THREE.Texture, frame: Col = P.drShelfDark) => {
    const g = new THREE.Group()
    g.position.set(x, y, z)
    g.rotation.y = ry
    S.add(g)
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(frame))
    b.position.y = h / 2
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.1, h - 0.12), texMat(t, { roughness: 0.9 }))
    p.position.set(0, h / 2, d / 2 + 0.005)
    g.add(b, p)
  }

  /**
   * 사람: 내 캐릭터와 같은 블록(레고) 캐릭터로 통일 (사용자 요청). 여기서는 자리만 모아 두고,
   * 정적 메시를 합친 뒤 addPeople() 가 캐릭터를 만든다 (공용 기하·재질이라 합치기·disposeTree 대상이 아니다).
   */
  const people: { m: THREE.Matrix4; top: Col; bottom: Col; sit: boolean; long: boolean }[] = []
  const person = (parent: THREE.Matrix4, top: Col, bottom: Col, sit: boolean, long: boolean) => {
    people.push({ m: parent, top, bottom, sit, long })
  }
  const addPeople = () => {
    const crowd = buildCrowd(people.map((p, i) => ({ ...p, seed: `duranno-${seed}-${i}` })))
    S.add(crowd.group)
    return crowd.dispose
  }

  return { M, texMat, box, plane, floor, inst, ibox, tinted, flush, rnd, pick, shelfUnit, person, addPeople, T }
}
type Kit = ReturnType<typeof kit>

/** 시안 조명: 반구광 0.85 + 환경광 0.18 + 해 0.45 (그림자 끔) + 점광원 (≤ 6) */
function lights(S: THREE.Group, points: [number, number, number, number, number][], y0: number) {
  // 다른 방(로비·커피숍)과 같은 따뜻한 톤: 반구광을 줄이고 환경광은 따뜻한 빛, 점광원은 전구색
  S.add(new THREE.HemisphereLight(hex(P.drHemi), hex(P.drHemiGround), 0.55))
  S.add(new THREE.AmbientLight(hex(P.ambient), 0.12))
  const sun = new THREE.DirectionalLight(hex(P.drSun), 0.35)
  sun.position.set(6, 30 + y0, 12)
  S.add(sun, sun.target)
  for (const [x, y, z, i, d] of points) {
    const l = new THREE.PointLight(hex(P.lamp), i * 1.4, d, 1)
    l.position.set(x, y, z)
    S.add(l)
  }
}

/**
 * WHY JESUS 계단실 (시안 "===== 계단실 =====" + 1F 뒷벽) — y0 = 0(1F 방) / -4.5(2F 방).
 * 꺾임 3단 → 참 → 직선 15단(+x), 챌판 문구, 흰 슬랫 벽 + 액자, 카페 포스터, 난간.
 */
function stairwell(k: Kit, y0: number) {
  const { M, box, plane, ibox, T } = k
  const white = M(P.drWhite)
  const stepW = M(P.drTread, { roughness: 0.55 }), nose = M(P.drNose, { metalness: 0.5, roughness: 0.3 }), riserM = M(P.drRiser)
  // 1F 뒷벽 — 계단 입구(x -4.6~-2.6) 제외. 왼쪽(굿즈벽)은 시안 z 0, 계단참~오른쪽은 넓힌 계단 앞 WELL_Z
  box(6.4, 4.4, 0.3, M(P.drWall, { roughness: 0.9 }), -7.8, y0 + 2.2, -0.15)
  box(13.6, 4.4, 0.3, M(P.drWall, { roughness: 0.9 }), 4.2, y0 + 2.2, WELL_Z - 0.15)
  box(2, 1.2, 0.3, white, -3.6, y0 + 3.8, WELL_Z - 0.15)
  // 꺾임 3단 (1F → 참)
  for (let i = 0; i < 3; i++) {
    const z = TURN.z0 - i * 0.5, y = (i + 1) * 0.25
    ibox('stair-riser', riserM, 1.8, y, 0.5, xf(-3.5, y0 + y / 2, z))
    ibox('stair-tread', stepW, 1.8, 0.04, 0.5, xf(-3.5, y0 + y + 0.02, z))
    ibox('stair-nose', nose, 1.8, 0.03, 0.07, xf(-3.5, y0 + y + 0.04, z + 0.22))
  }
  ibox('stair-riser', riserM, 1.8, 0.75, LANDING.d, xf(-3.5, y0 + 0.375, LANDING.z))
  ibox('stair-tread', stepW, 1.8, 0.04, LANDING.d, xf(-3.5, y0 + 0.77, LANDING.z))
  // 직선 15단 (+x 방향) + 챌판 문구
  const riserTex = new Map<string, THREE.Texture>()
  for (let i = 0; i < 15; i++) {
    const x = -2.6 + i * 0.6 + 0.3, y = 0.75 + (i + 1) * 0.25
    ibox('stair-riser', riserM, 0.6, y, RUN.w, xf(x, y0 + y / 2, RUN.z))
    ibox('stair-tread', stepW, 0.6, 0.04, RUN.w, xf(x, y0 + y + 0.02, RUN.z))
    ibox('stair-nose', nose, 0.07, 0.03, RUN.w, xf(x - 0.27, y0 + y + 0.045, RUN.z))
    const txt = RISER[i]
    if (txt) {
      let t = riserTex.get(txt)
      if (!t) riserTex.set(txt, (t = T.riser(txt)))
      plane(1.7, 0.25, t, x - 0.301, y0 + y - 0.125, RUN.z, -Math.PI / 2).name = `riser:${txt}`
    }
  }
  // 계단실 벽: 바깥(z=-2) 흰 슬랫 + 액자 / 안쪽(z=0) 카페 포스터
  const slatM = k.texMat(T.slatLong(), { roughness: 0.8 })
  box(14.6, 7.8, 0.3, slatM, 0.3, y0 + 3.9, -2.15)
  box(1.4, 7.8, 0.3, white, 10.5, y0 + 3.9, -2.15)
  box(2.2, F2, 0.3, slatM, 8.7, y0 + F2 / 2, -2.15)
  box(2.2, 0.75, 0.3, white, 8.7, y0 + F2 + 2.95, -2.15)
  FRAME_WORDS.forEach((word, i) => {
    const x = -2 + i * 2, y = y0 + 1.9 + i * 0.85
    box(0.7, 0.85, 0.06, M(P.drFrameCream), x, y, -1.97)
    plane(0.56, 0.7, T.label(word, 0.56, 0.7, P.bookWhite, P.drVerseRed, 22, 700, "'Gowun Batang',serif"), x, y, -1.93).name = `frame:${word}`
  })
  plane(3.2, 1.1, T.cafePoster(), 3, y0 + 3.4, WELL_Z - 0.31, Math.PI).name = 'cafe-poster'
  plane(3.2, 1.1, T.cafePoster(), -0.4, y0 + 2.5, WELL_Z - 0.31, Math.PI)
  box(11, 0.12, 0.12, M(P.drHandrail, { metalness: 0.6 }), 1.9, y0 + 3.5, WELL_Z - 0.4).rotation.z = Math.atan2(3.75, 9)
  box(0.3, F2, 2 + WIDEN, white, -4.75, y0 + F2 / 2, (-2 + WELL_Z) / 2) // 계단 왼쪽 끝 막음
  // 계단 꼭대기 도착 로비 바닥 (시안은 비어 있던 곳) + 2F 천장 (계단실 위)
  k.floor(4.6, 2.3 + WIDEN, M(P.drCafeFloor, { roughness: 0.3 }), 8.7, y0 + F2 + 0.005, -0.85 + WIDEN / 2)
  box(16, 0.2, 2.6 + WIDEN, M(P.drCeiling), 3.2, y0 + F2 + H2 + 0.1, -1.1 + WIDEN / 2)
}

/** 이름 붙은 메시(사인·간판·대표 물체)는 합치지 않고 남긴다 — 단일 재질이라 합쳐도 draw call 은 같다 */
function named(S: THREE.Group) {
  const keep = new Set<THREE.Object3D>()
  S.traverse((o) => { if (o.name && o !== S) keep.add(o) })
  return keep
}

// =====================================================================
//  1F 서점
// =====================================================================
export function buildDuranno1F(): DurannoScene {
  const S = new THREE.Group()
  S.name = 'duranno-1f'
  const T = makeDurannoTextures()
  const k = kit(S, T, 1)
  const { M, box, plane, ibox, inst, tinted, rnd, pick, shelfUnit, person } = k
  const white = M(P.drWhite), black = M(P.drBlack)
  const glass = new THREE.MeshStandardMaterial({ color: hex(P.drGlass), transparent: true, opacity: 0.28, roughness: 0.05, depthWrite: false })
  lights(S, LIGHTS_1F, 0)

  // ---- 바닥 · 천장 슬래브 ----
  k.floor(22, 16, k.texMat(T.floor1(), { roughness: 0.35, metalness: 0.05 }), 0, 0, 8).name = 'floor-1f'
  box(22, 0.2, 16 - WIDEN, black, 0, 4.38, 8 + WIDEN / 2)
  box(6.25, 0.2, WIDEN, black, -7.875, 4.38, WIDEN / 2) // 굿즈벽 앞 (넓힌 계단실 왼쪽)
  // 천장 흰 소핏 밴드 + 트랙 조명
  box(22, 0.35, 1.2, white, 0, 4.12, 14.8)
  box(1.2, 0.35, 13, white, -5.5, 4.12, 8)
  box(1.2, 0.35, 13, white, 5.5, 4.12, 8)
  const lampM = new THREE.MeshBasicMaterial({ color: hex(P.drTrack) })
  for (let x = -9; x <= 9; x += 3) {
    ibox('track-rail', black, 0.06, 0.06, 13, xf(x, 4.27, 8))
    for (let z = 2.5; z < 14; z += 2.4) {
      inst('track-spot', () => new THREE.CylinderGeometry(0.07, 0.09, 0.22, 10), black, xf(x, 4.12, z, { rx: 0.4 }))
      inst('track-lamp', () => new THREE.CircleGeometry(0.07, 12), lampM, xf(x, 4.06, z + 0.05, { rx: Math.PI / 2 + 0.4 }))
    }
  }
  // ---- 벽: 왼쪽 흰 벽, 오른쪽 틸 벽 ----
  const wallM = M(P.drWall, { roughness: 0.9 })
  box(0.3, 4.5, 16, wallM, -11.15, 2.25, 8)
  box(0.3, 4.5, 16, M(P.drTeal), 11.15, 2.25, 8)
  // 앞벽: 좌측 우드 슬랫, 유리문
  box(7, 4.5, 0.3, k.texMat(T.wood(), { roughness: 0.7 }), -7.5, 2.25, 16.15)
  box(4.5, 4.5, 0.3, wallM, 8.75, 2.25, 16.15)
  box(10, 0.6, 0.3, wallM, 0, 4.1, 16.15)
  // 앞 유리: 입구 쪽 x -5..1 만 유리, 그 오른쪽 두 칸(x 1..6.5)은 벽 (사용자 요청)
  box(3.5, 3.8, 0.06, glass, -3.25, 1.9, 16.1).name = 'front-glass'
  for (const x of [-4, -1.5, 1]) ibox('front-mullion', black, 0.08, 3.8, 0.08, xf(x, 1.9, 16.1))
  // 출입문 칸(x -1.5..1)은 뚫린 자동 유리문: 유리 문짝 두 장이 양옆으로 열려 있다 + 위 문틀 상자·센서
  {
    const leaf = new THREE.MeshStandardMaterial({ color: hex(P.drGlass), transparent: true, opacity: 0.35, roughness: 0.05, depthWrite: false })
    // 자동 유리문 문짝: 매장 쪽(-z)을 보는 면에 매장 안이 비친다
    for (const [x, nm] of [[-2.0, 'auto-door'], [1.55, '']] as const) {
      const d = box(1.25, 2.6, 0.04, leaf, x, 1.3, 15.95)
      if (nm) d.name = nm
      const g = new THREE.Group()
      g.rotation.y = Math.PI
      d.add(g)
      addGlassReflection(g, 1.25, 2.6, { front: 0.02, opacity: 0.3 })
    }
    for (const x of [-2.6, -1.4, 0.95, 2.15]) box(0.04, 2.6, 0.05, black, x, 1.3, 15.95)
    box(2.6, 0.32, 0.3, black, -0.25, 2.76, 16.05) // 문 위 레일 상자
    box(0.28, 0.08, 0.08, M(P.drInk), -0.25, 2.56, 15.92) // 자동문 센서
  }
  box(5.5, 4.5, 0.3, wallM, 3.75, 2.25, 16.15)
  // 그 벽을 따라 높은 책장 2개 (책으로 가득, 매장 쪽을 본다)
  shelfUnit(4.2, 2.6, 0.45, 3.4, 0, 15.75, Math.PI, T.spines(5, false))
  shelfUnit(4.0, 2.6, 0.45, 7.7, 0, 15.75, Math.PI, T.spines(5, true))


  // ---- 뒤편 중앙: duranno 사인 & 계산대 ----
  box(7, 0.95, 0.25, M(P.drFascia), 2.3, 3.75, 1.6)
  plane(7, 0.95, T.fascia(), 2.3, 3.75, 1.73).name = 'duranno-sign'
  box(0.25, 3.3, 1.6 - WELL_Z, M(P.drFascia), -1.1, 1.65, (1.6 + WELL_Z) / 2)
  box(0.25, 3.3, 1.6 - WELL_Z, M(P.drFascia), 5.7, 1.65, (1.6 + WELL_Z) / 2)
  shelfUnit(6.6, 2.6, 0.4, 2.3, 0, WELL_Z + 0.25, 0, T.spines(4, false), P.drShelfLight)
  // 계산대: BoxGeometry 면 순서 +x, -x, +y, -y, +z(앞), -z
  const ctrM = M(P.drCounter)
  box(3.4, 1.05, 0.9, [ctrM, ctrM, M(P.drCounterTop), ctrM, k.texMat(T.counterFront(), { roughness: 0.8 }), ctrM], 2, 0.52, 3.4).name = 'counter'
  box(1, 0.06, 0.7, M(P.drConsole), 0.4, 0.88, 4.5) // 앤틱 콘솔
  box(1, 0.8, 0.6, M(P.drConsole), 0.4, 0.45, 4.5)

  // ---- 오른쪽: 틸 벽 + 높은 서가 + TV ----
  for (const z of TALL_SHELVES_Z) shelfUnit(4.2, 3.6, 0.5, 10.75, 0, z, -Math.PI / 2, T.spines(6, true))
  box(2.4, 1.4, 0.08, M(P.drTv), 8.5, 3.2, WELL_Z + 0.05)
  plane(2.25, 1.25, T.label('두란노 신간 소개', 2.25, 1.25, P.drNavy, P.bookWhite, 22), 8.5, 3.2, WELL_Z + 0.1).name = 'new-books-tv'
  shelfUnit(3.6, 2.4, 0.45, 8.5, 0, WELL_Z + 0.3, 0, T.spines(4, true))
  // 두란노 신간 테이블
  box(2.6, 0.9, 1.6, black, 6, 0.45, 9.8)
  box(2.7, 0.06, 1.7, M(P.drNewTop), 6, 0.93, 9.8)
  const newCols = [P.drBaseWhite, P.drLemon, P.flyerBlue, P.bookWhite, P.bookInk, P.pastryBerry]
  for (let i = 0; i < 14; i++) {
    const bx = 5.1 + (i % 7) * 0.3, bz = 9.3 + Math.floor(i / 7) * 0.8
    const n = 1 + Math.floor(rnd(0, 5))
    for (let j = 0; j < n; j++) ibox('book', tinted('book'), 0.24, 0.03, 0.34, xf(bx, 0.98 + j * 0.032, bz), pick(newCols))
  }
  box(0.9, 0.55, 0.04, M(P.drMint), 5.2, 1.35, 10.5)
  plane(0.86, 0.5, T.label('두란노 신간', 0.86, 0.5, P.drMint, P.drMintInk, 22), 5.2, 1.35, 10.53).name = 'new-books-sign'
  box(0.04, 0.5, 0.04, black, 5.2, 1.0, 10.5)

  // ---- 진열 테이블 (천 덮개 + 상품) ----
  const clothTex: Record<ClothTable['cloth'], () => THREE.Texture> = {
    gingham: T.gingham, white: T.plainCloth, floral: T.floral, grey: T.greyCloth,
  }
  const bookCols = [P.bookCream, P.cardBlue, P.cardYellow, P.cardLilac, P.cardGreen, P.bookInk, P.bookSand]
  const mugCols = [P.bookWhite, P.cardPink, P.cardBlue, P.clockCream, P.bookLilac]
  const tumblerCols = [P.bookLilac, P.cardPink, P.artSage, P.drBaseWhite, P.bookMustard]
  const giftCols = [P.bookWhite, P.drPoster, P.cardBlue]
  const r01 = () => rnd(0, 1)
  const clothTable = ({ x, z, w, d, cloth, darkBase }: ClothTable) => {
    // 7번째 흰 테이블(머그/모자)은 시안에서 순수 흰 천(#fff)
    const t = cloth === 'white' && x < -6 ? T.plainWhite() : clothTex[cloth]()
    const top = k.texMat(t, { roughness: 0.95 })
    box(w, 0.06, d, top, x, 0.88, z).name = `cloth-table:${cloth}`
    for (const dz of [d / 2, -d / 2]) plane(w, 0.35, t, x, 0.7, z + dz + (dz > 0 ? 0.005 : -0.005), dz > 0 ? 0 : Math.PI, { roughness: 0.95 })
    for (const dx of [w / 2, -w / 2]) plane(d, 0.35, t, x + dx + (dx > 0 ? 0.005 : -0.005), 0.7, z, dx > 0 ? Math.PI / 2 : -Math.PI / 2, { roughness: 0.95 })
    box(w - 0.2, 0.55, d - 0.2, M(darkBase ? P.drBaseDark : P.drBaseWhite), x, 0.27, z)
    const n = Math.round(w * d * 3.5)
    for (let i = 0; i < n; i++) {
      const px = x + rnd(-w / 2 + 0.2, w / 2 - 0.2), pz = z + rnd(-d / 2 + 0.2, d / 2 - 0.2), u = r01()
      if (u < 0.45) {
        const c = 1 + Math.floor(rnd(0, 3))
        for (let j = 0; j < c; j++) ibox('book', tinted('book'), rnd(0.22, 0.34), 0.035, rnd(0.3, 0.42), xf(px, 0.93 + j * 0.036, pz, { ry: rnd(-0.2, 0.2) }), pick(bookCols))
      } else if (u < 0.7) inst('mug', () => new THREE.CylinderGeometry(0.05, 0.045, 0.1, 10), tinted('book'), xf(px, 0.96, pz), pick(mugCols))
      else if (u < 0.85) inst('tumbler', () => new THREE.CylinderGeometry(0.04, 0.04, 0.24, 10), tinted('book'), xf(px, 1.03, pz), pick(tumblerCols))
      else ibox('gift-box', tinted('book'), 0.3, 0.22, 0.12, xf(px, 1.02, pz), pick(giftCols))
    }
  }
  CLOTH_TABLES.slice(0, 4).forEach(clothTable)

  // ---- 옷걸이 랙 + 에코백 ----
  const rack = M(P.drRack)
  box(2, 0.04, 0.04, rack, -4.6, 1.75, 7)
  for (const x of [-5.6, -3.6]) box(0.04, 1.75, 0.04, rack, x, 0.88, 7)
  const bagCols = [P.drBaseDark, P.bookWheat, P.bookTaupe, P.bookSage, P.bookSand]
  for (let i = 0; i < 7; i++) ibox('eco-bag', tinted('book'), 0.32, rnd(0.5, 0.75), 0.06, xf(-5.4 + i * 0.27, 1.3, 7, { ry: rnd(-0.3, 0.3) }), pick(bagCols))

  // ---- 입구 왼쪽: 카드 진열대 ----
  for (const [x, z] of CARD_STANDS) {
    box(1.1, 1.7, 0.4, white, x, 0.85, z)
    plane(1.05, 1.6, T.cards(), x, 0.88, z + 0.205).name = 'card-stand'
  }

  // ---- 좌측 뒤: 노란 액자 굿즈벽 + 성경커버 서가 + 카드 랙 ----
  const yel = M(P.drYellow)
  box(6, 3.6, 0.12, M(P.drGoods), -8, 1.8, 0.08)
  plane(5.9, 3.5, T.goodsWall(), -8, 1.8, 0.15).name = 'goods-wall'
  for (const x of [-11, -8, -5]) box(0.25, 3.7, 0.5, yel, x, 1.85, 0.3)
  box(6.3, 0.25, 0.5, yel, -8, 3.75, 0.3)
  box(6.3, 0.12, 0.5, yel, -8, 1.15, 0.35)
  for (const x of [-9.6, -8.9]) {
    box(0.08, 0.6, 0.04, M(P.bookWhite), x, 2.6, 0.2) // 십자가
    box(0.36, 0.08, 0.04, M(P.bookWhite), x, 2.72, 0.2)
  }
  shelfUnit(1.4, 2.6, 0.4, -11 + 0.25, 0, 1.6, Math.PI / 2, T.spines(5, true))
  box(0.3, 4.4, 1.8, white, -11, 2.2, 1.2)
  // 흰 테이블 (머그/모자) + 꽃무늬 테이블
  clothTable(CLOTH_TABLES[4])
  box(0.3, 0.14, 0.3, M(P.drCap), -7, 1.0, 3.1)
  box(0.3, 0.14, 0.3, M(P.drBaseWhite), -6.6, 1.0, 3.3)
  clothTable(CLOTH_TABLES[5])
  // 와이어 랙
  const wm = M(P.drSlat)
  const rackCols = [P.bookWhite, P.bookSand, P.bookLilac, P.cardPink, P.drLeaf]
  for (const [x, z, ry] of WIRE_RACKS) {
    const g = xf(x, 0, z, { ry })
    for (const dx of [-0.35, 0.35]) ibox('wire-post', wm, 0.04, 1.9, 0.04, mul(g, xf(dx, 0.95, 0.18)))
    for (let i = 0; i < 5; i++) {
      ibox('wire-shelf', wm, 0.74, 0.03, 0.4, mul(g, xf(0, 0.15 + i * 0.42, 0)))
      for (let j = 0; j < 3; j++) ibox('rack-goods', tinted('book'), 0.18, 0.14, 0.12, mul(g, xf(-0.22 + j * 0.22, 0.24 + i * 0.42, 0)), pick(rackCols))
    }
  }
  // 좌측 벽 서가
  shelfUnit(4, 3, 0.45, -10.8, 0, 9.5, Math.PI / 2, T.spines(5, true))

  // ---- WHY JESUS 계단실 + 그 위 (2F 유리난간 너머는 크림 벽) ----
  stairwell(k, 0)
  box(11.2, 1, 0.03, glass, 0.8, F2 + 0.52, RAIL_Z)
  box(11.2, 0.05, 0.05, M(P.drRack, { metalness: 0.5, roughness: 0.4 }), 0.8, F2 + 1.05, RAIL_Z)
  box(16, H2, 0.1, M(P.drLobbyWall), 3.2, F2 + H2 / 2, RAIL_Z + 0.2)
  box(0.3, H2, 2.6 + WIDEN, white, 11.15, F2 + H2 / 2, -1 + WIDEN / 2)
  box(0.55, 1.1, 1.3, M(P.drCounter), 10.75, F2 + 0.55, -0.6) // 반납하는 곳 (계단 위로 보인다)

  // ---- 크리스마스 장식 (원본 영상): 천장 밑 삼각 깃발 줄 · 리스 ----
  {
    const flagGeo = () => {
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute([-0.09, 0, 0, 0.09, 0, 0, 0, -0.2, 0], 3))
      g.computeVertexNormals()
      return g
    }
    const flagMat = tinted('flag', { side: THREE.DoubleSide, roughness: 0.9 })
    const cols = [P.drFlagRed, P.drFlagCream, P.drFlagGreen, P.drFlagMustard]
    for (const b of BUNTING) {
      const n = Math.round((b.x1 - b.x0) / 0.26)
      for (let i = 0; i <= n; i++) {
        const t = i / n
        const x = b.x0 + (b.x1 - b.x0) * t
        const sag = Math.sin(t * Math.PI) * 0.18
        inst('bunting-flag', flagGeo, flagMat, xf(x, b.y - sag, b.z), cols[i % cols.length])
      }
      // 줄
      ibox('bunting-string', M(P.drInk), b.x1 - b.x0, 0.008, 0.008, xf((b.x0 + b.x1) / 2, b.y - 0.09, b.z))
    }
    for (const [x, y, z] of WREATHS) {
      inst('wreath', () => new THREE.TorusGeometry(0.32, 0.1, 8, 20), M(P.drWreath, { roughness: 0.9 }), xf(x, y, z))
      ibox('wreath-bow', M(P.drBow, { roughness: 0.6 }), 0.22, 0.14, 0.06, xf(x, y - 0.3, z + 0.08))
    }
  }

  // ---- 1F 손님·직원 (시안 person) ----
  for (const [x, z, ry, top, bottom, long] of STANDING_1F) person(xf(x, 0, z, { ry }), P[top], P[bottom], false, long)

  k.flush()
  mergeStatic(S, named(S))
  const removePeople = k.addPeople()
  // 유리문 너머: 문을 나서면 바로 있는 '두란노 서점 앞' 길을 그대로 붙여 보인다 (그 방 좌표 → 이 방: 서점 입구가 앞 유리 바로 바깥)
  const view = buildPlaza({ asView: true })
  mergeStatic(view.root, new Set()) // 보이기만 하는 풍경이라 재질별로 합쳐 그리기 횟수를 줄인다 (자리 옮기기 전에)
  view.root.position.set(ENTRY_DOOR[0] - BOOK_DOOR[0], 0, 16.32 - FACADE_Z)
  view.root.name = 'plaza-view'
  // 그 방의 서점 쪽(광장 북쪽 돌바닥 등)이 서점 안으로 들어오지 않게 앞 유리 바깥만 그린다
  const outside = [new THREE.Plane(new THREE.Vector3(0, 0, 1), -16.32)]
  view.root.traverse((o) => {
    const m = (o as THREE.Mesh).material
    if (m) for (const x of Array.isArray(m) ? m : [m]) x.clippingPlanes = outside
  })
  S.add(view.root)
  return { root: S, dispose: () => (removePeople(), view.root.removeFromParent(), view.dispose(), disposeTree(S), T.dispose()) }
}

// =====================================================================
//  2F 카페 · 41 세미나실 (시안 y - 4.5)
// =====================================================================
export function buildDuranno2F(): DurannoScene {
  const S = new THREE.Group()
  S.name = 'duranno-2f'
  const T = makeDurannoTextures()
  const k = kit(S, T, 2)
  const { M, box, plane, ibox, inst, tinted, rnd, pick, shelfUnit, person } = k
  const white = M(P.drWhite), black = M(P.drBlack)
  const glass = new THREE.MeshStandardMaterial({ color: hex(P.drGlass), transparent: true, opacity: 0.28, roughness: 0.05, depthWrite: false })
  lights(S, LIGHTS_2F, -F2)

  // ---- 바닥 · 아래 계단실 ----
  // 1F 천장 슬래브 (보이드 가장자리) + 2F 바닥 — 넓힌 계단 보이드(유리난간 RAIL_Z 까지)는 비운다, 굿즈벽 위(x < -4.75)는 그대로
  box(22, 0.2, 16 - RAIL_Z, black, 0, -0.12, 8 + RAIL_Z / 2)
  k.floor(22, 16 - RAIL_Z, k.texMat(T.floor2(), { roughness: 0.3 }), 0, 0.005, 8 + RAIL_Z / 2).name = 'floor-2f'
  box(6.25, 0.2, RAIL_Z, black, -7.875, -0.12, RAIL_Z / 2)
  k.floor(6.25, RAIL_Z, k.texMat(T.floor2(), { roughness: 0.3 }), -7.875, 0.005, RAIL_Z / 2)
  stairwell(k, -F2)
  k.floor(22, 4, M(P.drFloor, { roughness: 0.35 }), 0, -F2, -0.5) // 계단 아래 1F 바닥

  // ---- 천장 · 라인 조명 · 다운라이트 · 에어컨 · CCTV ----
  box(22, 0.2, 18.4, M(P.drCeiling), 0, H2 + 0.1, 6.8)
  const spotM = new THREE.MeshBasicMaterial({ color: hex(P.drSpot) })
  const disc = () => new THREE.CircleGeometry(0.07, 14).rotateX(Math.PI / 2)
  for (const z of [-2, 3, 8, 13]) {
    ibox('line-rail', black, 19, 0.03, 0.16, xf(0, H2 - 0.01, z))
    for (let x = -8; x <= 8; x += 4) {
      ibox('line-fixture', M(P.drTv), 0.5, 0.035, 0.22, xf(x, H2 - 0.015, z))
      for (const o of [-0.12, 0.12]) inst('line-lamp', disc, spotM, xf(x + o, H2 - 0.04, z))
    }
  }
  const downs: [number, number][] = [[-6, 5.5], [0, 5.5], [6, 5.5], [-6, 10.5], [0, 10.5], [6, 10.5], [8.5, -0.8], [6, -4], [9, -4]]
  for (const [x, z] of downs) {
    inst('down-ring', () => new THREE.RingGeometry(0.07, 0.11, 16).rotateX(Math.PI / 2), M(P.drDownRing, { side: THREE.DoubleSide }), xf(x, H2 - 0.012, z))
    inst('down-lamp', disc, spotM, xf(x, H2 - 0.014, z))
  }
  box(1.1, 0.25, 1.1, M(P.drAc), -7.5, H2 - 0.12, 3)
  box(0.9, 0.02, 0.9, M(P.drAcGrille), -7.5, H2 - 0.25, 3)
  const cctv = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10, 0, 7, 0, 1.6), M(P.drAc))
  cctv.rotation.x = Math.PI
  cctv.position.set(9.6, H2 - 0.01, -1)
  S.add(cctv)

  // ---- 오른쪽(x=11) 창 + 블라인드 + 창밖 ----
  const wallM = M(P.drWall, { roughness: 0.9 })
  box(0.3, 0.9, 18.4, wallM, 11.15, 0.45, 6.8)
  box(0.3, 0.55, 18.4, wallM, 11.15, H2 - 0.27, 6.8)
  box(0.06, 1.85, 18.4, glass, 11.1, 1.83, 6.8)
  const blindM = k.texMat(T.blinds())
  for (let z = -1.6; z < 16; z += 1.8) {
    ibox('window-mullion', white, 0.1, 1.85, 0.08, xf(11.08, 1.83, z))
    inst('window-blind', () => new THREE.PlaneGeometry(1.6, 0.7), blindM, xf(10.98, 2.4, z + 0.9, { ry: -Math.PI / 2 }))
  }
  plane(18.4, 4, T.view(), 12.5, 1.6, 6.8, -Math.PI / 2, { emissive: 0xffffff, emissiveIntensity: 0.35, emissiveMap: T.view() }).name = 'window-view'
  box(0.3, H2, 16.4, wallM, -11.15, H2 / 2, 8)
  box(22, H2, 0.3, wallM, 0, H2 / 2, 16.15)

  // ---- 계단 보이드 유리난간 (z≈0.3) ----
  const rail = M(P.drRack, { metalness: 0.5, roughness: 0.4 })
  box(11.2, 0.05, 0.05, rail, 0.8, 1.05, RAIL_Z)
  box(11.2, 1, 0.03, glass, 0.8, 0.52, RAIL_Z)
  for (let x = -4.6; x <= 6.4; x += 1.4) ibox('rail-post', rail, 0.04, 1.05, 0.04, xf(x, 0.52, RAIL_Z))
  // 보이드 왼쪽 끝 (굿즈벽 위 바닥과 사이) 짧은 유리난간
  box(0.03, 1, RAIL_Z, glass, -4.78, 0.52, RAIL_Z / 2)
  box(0.05, 0.05, RAIL_Z, rail, -4.78, 1.05, RAIL_Z / 2)
  plane(0.6, 0.3, T.label('⚠', 0.6, 0.3, P.drWarn, P.drInk, 18), -1, 0.5, RAIL_Z + 0.03)

  // ---- 계단 도착 로비 & 세미나실 (z<-2) ----
  plane(4.1, H2, T.label('', 4.1, 1, P.drLobbyWall, P.bookInk, 10), 5.55, H2 / 2, -1.99)
  plane(1.35, H2, T.label('', 1.35, 1, P.drLobbyWall, P.bookInk, 10), 10.47, H2 / 2, -1.99)
  // 시계 아트갤러리 보드
  box(2.5, 2.5, 0.04, M(P.drGallery), 6.2, 1.55, -1.97)
  plane(2.4, 0.42, T.galleryTitle(), 6.2, 2.58, -1.945).name = 'art-gallery'
  const clockGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.07, 28)
  const clocks: [number, number, boolean][] = [[5.25, 2.05, true], [5.25, 1.3, false], [5.25, 0.5, true], [6.0, 1.85, false], [6.0, 1.08, false],
    [6.0, 0.35, true], [6.85, 2.15, false], [6.85, 1.4, false], [6.85, 0.62, false]]
  clocks.forEach(([x, y, wood], i) => {
    const c = new THREE.Mesh(clockGeo, [M(wood ? P.drClockWood : P.drBaseWhite), k.texMat(T.clockFace(i), { roughness: 0.8 }), M(P.bookWhite)])
    c.rotation.x = Math.PI / 2
    c.position.set(x, y + 0.25, -1.9)
    c.name = 'clock'
    S.add(c)
  })
  // 세미나실 사인
  box(0.32, 0.26, 0.04, M(P.drSign41), 7.95, 2.95, -1.97)
  plane(0.3, 0.24, T.label('41', 0.3, 0.24, P.drSign41, P.drSign41Ink, 16, 900), 7.95, 2.95, -1.945).name = 'sign-41'
  box(1.15, 0.26, 0.04, M(P.drSeminarBlue), 8.7, 2.95, -1.97)
  plane(1.12, 0.24, T.label('세미나실', 1.12, 0.24, P.drSeminarBlue, P.bookWhite, 15), 8.7, 2.95, -1.945).name = 'sign-seminar'
  // 검정 프레임 유리 미닫이문 + 바른도어 레일
  const fr2 = M(P.drDoorFrame)
  box(0.12, 2.6, 0.14, fr2, 7.62, 1.3, -2.1)
  box(0.12, 2.6, 0.14, fr2, 9.78, 1.3, -2.1)
  box(2.28, 0.14, 0.14, fr2, 8.7, 2.55, -2.1)
  const doorGlass = new THREE.MeshStandardMaterial({ color: hex(P.drDoorGlass), transparent: true, opacity: 0.22, roughness: 0.05, depthWrite: false })
  box(1.12, 2.4, 0.03, doorGlass, 8.16, 1.22, -1.98)
  box(0.04, 2.4, 0.06, fr2, 8.73, 1.22, -1.98)
  box(1.1, 0.04, 0.06, fr2, 9.25, 1.95, -2.06)
  box(1.1, 2.4, 0.03, doorGlass, 9.25, 1.22, -2.06)
  const barn = M(P.drBarnRail, { metalness: 0.8, roughness: 0.25 })
  box(3, 0.05, 0.05, barn, 8.7, 2.72, -1.93)
  for (const x of [7.95, 8.45, 9.4]) box(0.06, 0.25, 0.03, M(P.drBarnRail, { metalness: 0.8 }), x, 2.6, -1.93)
  // 문 유리 포스터들
  const SP = T.seminarPosters()
  plane(0.48, 0.46, SP.guide, 7.95, 1.62, -1.955).name = 'poster:guide'
  plane(0.36, 0.5, SP.near, 8.45, 1.62, -1.955).name = 'poster:near'
  plane(0.5, 0.42, SP.pay, 9.3, 1.66, -2.035).name = 'poster:pay'
  plane(0.42, 0.62, SP.promo, 8.45, 0.98, -1.955).name = 'poster:promo'
  // 세미나실 내부
  box(7.8, 0.2, 4.6, black, 7.25, -0.1, -4.35)
  k.floor(7.6, 4.4, k.texMat(T.floor2Seminar(), { roughness: 0.3 }), 7.25, 0.006, -4.35)
  box(7.8, H2, 0.3, M(P.drSeminarWall), 7.25, H2 / 2, -6.7)
  box(0.3, H2, 4.6, M(P.drSeminarWall), 3.35, H2 / 2, -4.35)
  box(0.3, H2, 4.6, white, 11.15, H2 / 2, -4.35)
  box(7.8, 0.2, 4.6, M(P.drCeiling), 7.25, H2 + 0.1, -4.35)
  // 벽걸이 선풍기
  {
    const fan = new THREE.Group()
    fan.position.set(3.55, 2.5, -3.2)
    fan.rotation.y = Math.PI / 2
    S.add(fan)
    fan.add(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.02, 8, 24), M(P.drFan)))
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 12), M(P.bookWhite))
    hub.rotation.x = Math.PI / 2
    fan.add(hub)
    const bladeGeo = new THREE.CircleGeometry(0.13, 10)
    for (let i = 0; i < 3; i++) {
      const bl = new THREE.Mesh(bladeGeo, M(P.drFanBlade, { side: THREE.DoubleSide }))
      bl.position.set(Math.cos(i * 2.1) * 0.13, Math.sin(i * 2.1) * 0.13, 0)
      fan.add(bl)
    }
    fan.name = 'wall-fan'
  }
  // 긴 테이블 2개 + 의자 + 사람
  const stbl = M(P.drCounter), legDark = M(P.drRack), seatWood = M(P.drChairWood)
  const semBooks = [P.bookWhite, P.bookCream, P.bookInk]
  LONG_TABLES.forEach(([x, z], t) => {
    const ppl: Seat[] = LONG_TABLE_PEOPLE[t]
    box(2.8, 0.05, 0.9, stbl, x, 0.75, z).name = 'long-table'
    for (const [a, b] of [[-1.25, -0.35], [1.25, -0.35], [-1.25, 0.35], [1.25, 0.35]]) ibox('long-leg', legDark, 0.05, 0.72, 0.05, xf(x + a, 0.37, z + b))
    for (let i = 0; i < 3; i++) [-0.7, 0.7].forEach((dz, j) => {
      const cx = x - 0.9 + i * 0.9, cz = z + dz
      ibox('seminar-seat', seatWood, 0.42, 0.04, 0.42, xf(cx, 0.45, cz))
      ibox('seminar-back', seatWood, 0.42, 0.45, 0.04, xf(cx, 0.7, cz + (dz > 0 ? 0.2 : -0.2)))
      const p = ppl[i * 2 + j]
      if (p) person(xf(cx, 0, cz, { ry: dz > 0 ? Math.PI : 0 }), P[p[0]], P.drPants, true, p[1])
    })
    for (let i = 0; i < 4; i++) ibox('book', tinted('book'), 0.24, 0.03, 0.32, xf(x - 1 + i * 0.65, 0.79, z + rnd(-0.2, 0.2)), pick(semBooks))
  })
  // 기타 케이스
  {
    const gc = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.05, 14), M(P.drGuitar))
    gc.position.set(3.75, 0.55, -5.6)
    gc.rotation.z = -0.15
    gc.name = 'guitar-case'
    S.add(gc)
  }
  // 반납하는 곳 (정면 창가)
  box(0.55, 1.1, 1.3, M(P.drCounter), 10.75, 0.55, -0.6).name = 'book-return'
  plane(0.6, 0.5, T.label('', 0.6, 0.5, P.drReturnBrown, P.bookWhite, 10), 10.46, 0.6, -0.9, -Math.PI / 2)
  plane(0.6, 0.5, T.label('', 0.6, 0.5, P.drReturnBlue, P.bookWhite, 10), 10.46, 0.6, -0.28, -Math.PI / 2)
  box(0.06, 0.32, 1.2, M(P.drReturnSign), 10.9, 1.5, -0.6)
  plane(1.15, 0.3, T.label('반납하는 곳 ⬇', 1.15, 0.3, P.drReturnSign, P.bookWhite, 18), 10.86, 1.5, -0.6, -Math.PI / 2).name = 'sign-return'
  {
    const ext = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.5, 12), M(P.drExtinguisher))
    ext.position.set(10.8, 0.25, 0.4)
    ext.name = 'extinguisher'
    S.add(ext)
  }
  plane(0.7, 0.32, T.leanSign(), 4.2, 0.85, RAIL_Z + 0.03).name = 'sign-lean'
  // 프로스트 유리 파티션 GOD is LOVE
  box(1.4, 2.4, 0.05, new THREE.MeshStandardMaterial({ color: hex(P.drFrost), transparent: true, opacity: 0.75 }), 7.1, 1.2, RAIL_Z + 0.15)
  plane(1.3, 0.9, T.godIsLove(), 7.1, 1.5, RAIL_Z + 0.18, 0, { transparent: true }).name = 'god-is-love'

  // ---- 카운터 · 메뉴보드 · 검정 프레임 선반 · 커피머신 · 서빙 로봇 ----
  // 사용자 요청: 왼쪽 벽(예전 나무문·머그 선반 자리)으로. 시안 좌표(뒤쪽 z 15.6, 앞이 -z)로 지은 뒤 통째로 돌려 놓는다:
  // 세계 = CAFE_COUNTER_T + R(-π/2)·시안 → 카운터 앞이 +x(매장 쪽)를 본다
  const counterG = new THREE.Group()
  counterG.position.set(CAFE_COUNTER_T.x, 0, CAFE_COUNTER_T.z)
  counterG.rotation.y = -Math.PI / 2
  counterG.updateMatrix()
  const CM = counterG.matrix
  const nBefore = S.children.length
  {
    const ibox = (key: string, mat: THREE.Material, w: number, h: number, d: number, m: THREE.Matrix4, c?: string) => k.ibox(key, mat, w, h, d, mul(CM, m), c)
  box(7, 1.05, 0.9, M(P.drCafeCounter), -1, 0.52, 14.3).name = 'cafe-counter'
  box(7.1, 0.05, 1, M(P.drCounter), -1, 1.07, 14.3)
  box(2.6, 0.55, 0.7, new THREE.MeshStandardMaterial({ color: hex(P.drShowcase), transparent: true, opacity: 0.5 }), 1.4, 1.37, 13.8).name = 'pastry-showcase'
  const pastry = [P.pastryGold, P.pastryBrown, P.pastryCream, P.pastryBerry]
  for (let i = 0; i < 8; i++) ibox('pastry', tinted('book'), 0.16, 0.08, 0.16, xf(0.4 + (i % 4) * 0.6, 1.2 + Math.floor(i / 4) * 0.22, 13.8), pick(pastry))
  box(0.5, 0.5, 0.5, M(P.drMachine, { metalness: 0.6 }), -2.5, 1.35, 14.4)
  box(0.25, 0.6, 0.25, black, -3.4, 1.4, 14.5)
  // 메뉴보드 & 검정 프레임 선반
  T.menu().forEach((t, i) => {
    box(1.3, 1.6, 0.04, M(P.drMenu), -1.4 + i * 1.35, 2.55, 14.9)
    plane(1.26, 1.55, t, -1.4 + i * 1.35, 2.55, 14.87, Math.PI).name = 'menu-board'
  })
  const fr = M(P.drDoorFrame)
  box(2.2, 0.04, 0.4, fr, -4, 2.3, 15.3)
  box(2.2, 0.04, 0.4, fr, -4, 2.9, 15.3)
  for (const x of [-5.1, -2.9]) box(0.04, 1.2, 0.04, fr, x, 2.6, 15.1)
  for (let i = 0; i < 4; i++) ibox('frame-shelf-item', M(P.drInk), 0.25, 0.3, 0.05, xf(-4.8 + i * 0.5, 2.48, 15.2))
  box(9, H2, 0.3, M(P.drBackWall), -1, H2 / 2, 15.85)
  // 서빙 로봇
  {
    const rb = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 1.2, 20), M(P.bookWhite, { roughness: 0.3 }))
    rb.position.set(-5.4, 0.6, 13.2)
    rb.name = 'serving-robot'
    const rh = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 14), M(P.bookWhite, { roughness: 0.3 }))
    rh.position.set(-5.4, 1.3, 13.2)
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.16, 20), M(P.drRobotFace, { emissive: hex(P.drRobotGlow) }))
    face.position.set(-5.4, 1.32, 13.45)
    S.add(rb, rh, face)
  }
  }
  for (const o of S.children.slice(nBefore)) counterG.add(o)
  S.add(counterG)
  // 카운터가 있던 뒤쪽 벽: 나무문 · 머그 선반 2개 · 아이비 커튼
  box(1.1, 2.3, 0.08, M(P.drDoorWood), -5, 1.15, 15.9)
  shelfUnit(3.4, 2.6, 0.4, -1.5, 0, 15.55, Math.PI, T.mugShelf(), P.drMugWood)
  shelfUnit(4.4, 2.8, 0.45, 6, 0, 15.55, Math.PI, T.mugShelf(), P.drMugWood)
  plane(1.4, H2 - 0.2, T.ivy(), 3.4, H2 / 2, 14.7, Math.PI / 2, { side: THREE.DoubleSide }).name = 'ivy-curtain'

  // 기도 벽 & 촛불대 (기능 없음: 초는 꺼져 있다)
  plane(4, 2, T.prayerBoard(), -10.98, 1.8, 4.5, Math.PI / 2).name = 'prayer-wall'
  plane(2.6, 0.4, T.label('기도 제목 나누는 곳', 2.6, 0.4, P.drPrayerSign, P.bookWhite, 18), -10.98, 3.05, 4.5, Math.PI / 2).name = 'sign-prayer'
  box(0.7, 0.9, 2.6, M(P.drReturnSign), -10.5, 0.45, 4.5)
  box(0.8, 0.05, 2.7, M(P.drCounter), -10.5, 0.92, 4.5)
  for (let rr = 0; rr < 3; rr++) for (let c = 0; c < 8; c++)
    inst('candle', () => new THREE.CylinderGeometry(0.04, 0.04, 0.14, 8), M(P.drWax), xf(-10.75 + rr * 0.24, 1.02, 3.45 + c * 0.3))

  // ---- 카페 테이블 (노란 의자) ----
  const tblTop = M(P.drTableTop), chairM = M(P.drChairYellow), legM = M(P.drRack), cupM = M(P.drCup)
  CAFE_TABLES.forEach(([x, z, ry], t) => {
    const g = xf(x, 0, z, { ry })
    ibox('cafe-top', tblTop, 1.3, 0.05, 0.8, mul(g, xf(0, 0.75, 0)))
    ibox('cafe-leg', legM, 0.06, 0.72, 0.06, mul(g, xf(0, 0.37, 0)))
    ibox('cafe-foot', legM, 0.6, 0.03, 0.5, mul(g, xf(0, 0.02, 0)))
    ;([[-0.95, Math.PI / 2], [0.95, -Math.PI / 2]] as const).forEach(([sx, rot], s) => {
      ibox('cafe-seat', chairM, 0.42, 0.04, 0.42, mul(g, xf(sx, 0.45, 0)))
      ibox('cafe-back', chairM, 0.04, 0.5, 0.4, mul(g, xf(sx + (sx < 0 ? -0.2 : 0.2), 0.72, 0)))
      for (const [a, b] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) ibox('cafe-chair-leg', legM, 0.03, 0.43, 0.03, mul(g, xf(sx + a, 0.22, b)))
      const p = CAFE_PEOPLE[t][s]
      if (p) person(mul(g, xf(sx, 0, 0, { ry: rot })), P[p[0]], P.drPants, true, p[1])
    })
    for (const [cx, cz] of [[-0.25, 0.1], [0.3, -0.12]])
      inst('cafe-cup', () => new THREE.CylinderGeometry(0.045, 0.038, 0.13, 10), cupM, mul(g, xf(cx, 0.84, cz)))
  })
  for (const [x, z, ry, top, bottom, long] of STANDING_2F) person(xf(x, 0, z, { ry }), P[top], P[bottom], false, long)

  k.flush()
  mergeStatic(S, named(S))
  const removePeople = k.addPeople()
  return { root: S, dispose: () => (removePeople(), disposeTree(S), T.dispose()) }
}
