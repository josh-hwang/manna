/**
 * 사랑홀 건축 — docs/reference/sarang_hall.html 의 build() 이식 (사람들 제외: crowd.ts).
 * 좌표·크기는 레퍼런스 그대로. 2차 Task 7: 흰색·천장·몰딩 색만 크림(palette.ts) 쪽으로 살짝 데움. 정적 메시는 마지막에 재질별로 합쳐 draw call 을 줄인다.
 */
import * as THREE from 'three'
import { PALETTE as P, hex } from '../../palette'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { BACK_DOOR_X, BAL, PEWS, PILLARS, PILLAR_R, SCREENS, SIDE_BALCONY_Z0, SIDE_RAIL_Z1, SIDE_STAIR, SIDE_WALL_X, BALCONY_WALL_X, SIDE_FRONT_X, JOG_Z, STAGE_FRONT, STAGE_H, STAGE_STAIR, zf } from './layout'
import { SIDE_EXIT, SLAB_Y, balconyY } from './balcony'
import { buildBalcony } from './balconyBuild'
import { clockCanvas, makeTextures, screenCanvas, type Screen } from './textures'

const rnd = (a: number, b: number) => a + Math.random() * (b - a)
const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)]
type Mat = THREE.Material | THREE.Material[]

export interface SarangHallScene {
  root: THREE.Group
  screens: Screen[]
  clock: ReturnType<typeof clockCanvas>
  dispose(): void
}

export function buildSarangHall(): SarangHallScene {
  const S = new THREE.Group()
  S.name = 'sarang-hall'
  const T = makeTextures()
  /** 합치면 안 되는 메시 (캔버스가 매번 바뀌는 스크린·시계) */
  const dynamic = new Set<THREE.Object3D>()

  // ---------- 헬퍼 (레퍼런스 M/Bm/box/plane) ----------
  const mc: Record<string, THREE.MeshStandardMaterial> = {}
  const M = (c: number, o?: THREE.MeshStandardMaterialParameters) => {
    const k = c + (o ? JSON.stringify(o) : '')
    return (mc[k] ??= new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o }))
  }
  const Bm = (c: number) => new THREE.MeshBasicMaterial({ color: c })
  const box = (w: number, h: number, d: number, mat: Mat, x: number, y: number, z: number, o: { ry?: number; p?: THREE.Object3D } = {}) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)
    m.position.set(x, y, z)
    if (o.ry) m.rotation.y = o.ry
    ;(o.p || S).add(m)
    return m
  }
  const plane = (w: number, h: number, t: THREE.Texture, x: number, y: number, z: number, ry = 0,
    o: { basic?: boolean; transparent?: boolean } & THREE.MeshStandardMaterialParameters = {}) => {
    const { basic, transparent, ...std } = o
    const mat = basic
      ? new THREE.MeshBasicMaterial({ map: t, transparent: !!transparent })
      : new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, ...std })
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat)
    m.position.set(x, y, z)
    m.rotation.y = ry
    S.add(m)
    return m
  }
  const o3 = new THREE.Object3D()
  const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number) => {
    const m = new THREE.InstancedMesh(geo, mat, n)
    m.frustumCulled = false // 인스턴스가 방 전체에 퍼져 있다
    return m
  }

  const white = M(0xf6eee0), dark = M(0x1a1714)
  const hallW = SIDE_WALL_X * 2 + 0.2 // 바닥·천장·강단 뒤 벽 폭
  // 바닥
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(hallW, 46), new THREE.MeshStandardMaterial({ map: T.carpet, roughness: 0.95 }))
  fl.rotation.x = -Math.PI / 2
  fl.position.set(0, 0, 9)
  S.add(fl)
  // 메인 천장 & 벽
  box(hallW, 0.3, 46, M(0x40342a), 0, 17, 9)
  for (let i = 0; i < 5; i++) box(40 - i * 4, 0.15, 0.6, M(0xdfd0b6), 0, 16.8, -6 + i * 4) // 천장 몰딩
  plane(hallW, 17, T.facet(16, true), 0, 8.5, -13.9) // 강단 뒤 파셋벽
  // 옆벽: 앞쪽(흰 계단·2층 옆문, z -14 ~ JOG_Z)은 밖으로, 뒤쪽은 예전 자리. 무늬는 46m 한 장이었을 때처럼 이어지게 UV 를 자른다
  const frontLen = JOG_Z + 14, rearLen = 32 - JOG_Z, rearMid = (JOG_Z + 32) / 2, frontMid = JOG_Z - frontLen / 2
  const slice = (t: THREE.Texture, len: number, off: number) => {
    const c = t.clone()
    c.repeat.set(len / 46, 1)
    c.offset.set(off / 46, 0)
    c.needsUpdate = true
    return c
  }
  const towerM = M(0xcbb592, { roughness: 0.7 })
  const lampM = Bm(0xfff6dc), glassBack = M(0x2a2825, { roughness: 0.25, metalness: 0.3 })
  const bulb = new THREE.CircleGeometry(0.24, 20)
  for (const s of [-1, 1]) {
    const ry = (-s * Math.PI) / 2
    const frontOff = s > 0 ? 0 : rearLen, rearOff = s > 0 ? frontLen : 0
    // 2층 옆문 자리는 뚫는다
    const lz0 = s > 0 ? SIDE_EXIT.z - SIDE_EXIT.w / 2 - frontMid : frontMid - (SIDE_EXIT.z + SIDE_EXIT.w / 2)
    const facet = T.facet(18, true)
    const fm = new THREE.Mesh(holedPlane(frontLen, 10.6, lz0, lz0 + SIDE_EXIT.w, Math.max(-5.29, SLAB_Y + SIDE_EXIT.y - 11.7), SLAB_Y + SIDE_EXIT.y + 2.7 - 11.7),
      new THREE.MeshStandardMaterial({ map: slice(facet, frontLen, frontOff), roughness: 0.85 }))
    fm.position.set(s * SIDE_WALL_X, 11.7, frontMid)
    fm.rotation.y = ry
    S.add(fm)
    plane(frontLen, 6, slice(T.stone, frontLen, frontOff), s * SIDE_WALL_X, 3, frontMid, ry)
    plane(rearLen, 10.6, slice(facet, rearLen, rearOff), s * BALCONY_WALL_X, 11.7, rearMid, ry)
    plane(rearLen, 6, slice(T.stone, rearLen, rearOff), s * BALCONY_WALL_X, 3, rearMid, ry)
    // 벽이 꺾이는 면 (발코니 아래)
    const jog = SIDE_WALL_X - BALCONY_WALL_X
    plane(jog, 6, slice(T.stone, jog, 0), s * (BALCONY_WALL_X + jog / 2), 3, JOG_Z, Math.PI)
    // 튀어나온 벽(탑) + 앞 면 조명 창 (등 2×4)
    const inX = 23.2, tw = SIDE_WALL_X - inX
    box(tw, 11.2, 3, towerM, s * (inX + tw / 2), 11.5, JOG_Z + 1.5)
    const wx = s * (inX + tw / 2), wy = 10.4
    box(1.9, 3.7, 0.08, dark, wx, wy, JOG_Z - 0.03)
    box(1.65, 3.45, 0.06, glassBack, wx, wy, JOG_Z - 0.06)
    for (let i = 0; i < 4; i++)
      for (const dx of [-0.4, 0.4]) {
        const m = new THREE.Mesh(bulb, lampM)
        m.position.set(wx + dx, wy + 1.2 - i * 0.8, JOG_Z - 0.1)
        m.rotation.y = Math.PI
        S.add(m)
      }
  }
  plane(48, BAL + 0.1, T.lavender, 0, BAL / 2, 31.9, Math.PI)
  plane(48, 11, T.facet(16, false), 0, 11.5, 31.9, Math.PI)
  // 측벽 상단 검정 스피커 줄
  for (const s of [-1, 1]) for (let z = -10; z < 14; z += 3.2) box(0.25, 0.7, 0.7, dark, s * (SIDE_WALL_X - 0.2), 9.8, z)
  for (let x = -20; x <= 20; x += 4) if (Math.abs(x) > 9) box(0.7, 0.7, 0.25, dark, x, 9.5, -13.7)

  // ===== 강단 =====
  const stM = new THREE.MeshStandardMaterial({ map: T.stageWood, roughness: 0.55 })
  const UP = STAGE_H - 1.1 // 강단을 높인 만큼 강단 위 물건도 올린다
  // 강단 앞면 (사용자 사진): 회색 판넬 (강단 조명을 정면으로 받아 밝게 보이므로 조금 어둡게) + 판넬 사이 이음 줄, 윗모서리 원목 띠
  const panelM = M(0x6a665f, { roughness: 0.9 }), seamM = M(0x3e3b37), trimM = M(0x4a2e18, { roughness: 0.55 })
  box(36, STAGE_H, STAGE_FRONT + 13.1, [M(0xbfa47c), M(0xbfa47c), stM, M(0xbfa47c), panelM, M(0xbfa47c)], 0, STAGE_H / 2, (STAGE_FRONT - 13.1) / 2)
  for (let x = -18 + 1.8; x < 18 - 0.1; x += 1.8)
    if (Math.abs(Math.abs(x) - (STAGE_STAIR.x0 + STAGE_STAIR.x1) / 2) > 1.8) box(0.03, STAGE_H - 0.12, 0.01, seamM, x, (STAGE_H - 0.12) / 2, STAGE_FRONT + 0.005)
  box(36, 0.12, 0.08, trimM, 0, STAGE_H - 0.06, STAGE_FRONT + 0.04)
  // 강단 오르는 계단 (사용자 사진): 앞 양쪽 끝에서 강단 쪽으로 오른다 — 회색 돌 디딤판 · 밝은 회색 챌판 · 단 끝 원목 띠 ·
  // 계단 양옆 면에 단 모양을 따라 지그재그로 꺾이는 원목 띠. 강단 바로 앞 단이 가장 높고, 회중석 쪽으로 한 단씩 낮아진다
  {
    const { x0, x1, z0, n, run } = STAGE_STAIR
    const riserM = M(0x64605a, { roughness: 0.9 }), treadM = M(0x3d3a36, { roughness: 0.95 })
    const rise = STAGE_H / (n + 1)
    for (const s of [-1, 1]) {
      const cx = (s * (x0 + x1)) / 2, w = x1 - x0
      for (let i = 0; i < n; i++) {
        const h = rise * (n - i), zc = z0 + run * (i + 0.5)
        box(w, h, run + 0.01, riserM, cx, h / 2, zc)
        box(w - 0.02, 0.03, run, treadM, cx, h + 0.015, zc)
        box(w, 0.04, 0.05, trimM, cx, h + 0.02, z0 + run * (i + 1) - 0.025) // 단 끝
        // 양옆 면 지그재그 원목 띠: 디딤판 높이 가로 줄 + 챌판 세로 줄
        for (const sx of [cx - w / 2 - 0.005, cx + w / 2 + 0.005]) {
          box(0.03, 0.09, run + 0.04, trimM, sx, h - 0.045, zc)
          box(0.03, rise + 0.04, 0.09, trimM, sx, h - rise / 2, z0 + run * (i + 1) - 0.045)
        }
      }
    }
  }
  // 성가대 단 (4단)
  for (let i = 0; i < 4; i++)
    box(16 - i * 1.2, 0.3, 1, new THREE.MeshStandardMaterial({ map: T.lightWood, roughness: 0.6 }), 0, STAGE_H + 0.15 + i * 0.3, -5.2 - i * 0.95)
  // 흰 접이식 패널(그림)
  for (let i = 0; i < 8; i++) plane(2, 2.6, T.panels, -7 + i * 2, 2.75 + 1.2 + UP, -9.2, i % 2 ? 0.18 : -0.18)
  box(17, 2.6, 0.3, new THREE.MeshStandardMaterial({ map: T.lightWood }), 0, STAGE_H + 1.3, -9.7)
  // 강단 뒤 원목 벽 (오르간 하부)
  box(30, 3.2, 0.4, new THREE.MeshStandardMaterial({ map: T.lightWood, roughness: 0.6 }), 0, STAGE_H + 1.6, -12.6)

  // ===== 파이프 오르간 =====
  const caseM = M(0xa8652e, { roughness: 0.55 }), caseDark = M(0x5b3a1e), gold = M(0xd2ad5c, { metalness: 0.6, roughness: 0.35 })
  box(18, 11, 0.6, caseDark, 0, 9.2, -13.3) // 배경
  for (let i = 0; i <= 8; i++) box(0.35, 11, 0.7, caseM, -8 + i * 2, 9.2, -12.9)
  for (const y of [4, 8.6, 14.4]) box(16.6, 0.35, 0.75, caseM, 0, y, -12.85)
  for (let i = 0; i < 8; i++) {
    const x = -7 + i * 2
    box(1.6, 0.6, 0.7, caseM, x, 13.4 + (i % 2 ? 0.3 : 0), -12.85)
    box(0.5, 0.9, 0.7, caseM, x, 14.9, -12.85)
  }
  // 파이프 (인스턴스)
  const pipes: [number, number, number, number, number][] = []
  for (let t = 0; t < 8; t++) {
    const cx = -7 + t * 2, n = 7
    for (let k = 0; k < n; k++) {
      const off = (k - (n - 1) / 2) * 0.24, lenBase = t === 0 || t === 7 ? 7.2 : t === 3 || t === 4 ? 5.4 : 6.3
      const len = lenBase - Math.abs(k - (n - 1) / 2) * (t % 2 ? 0.35 : -0.25)
      pipes.push([cx + off, 4.3, -12.6, 0.095, len])
    }
    for (let k = 0; k < 9; k++) pipes.push([cx + (k - 4) * 0.18, 9.0, -12.6, 0.06, 2.6 - Math.abs(k - 4) * 0.15])
  }
  const pg = new THREE.CylinderGeometry(1, 1, 1, 12)
  pg.translate(0, 0.5, 0)
  const pipeM = M(0xc4c9cc, { metalness: 0.65, roughness: 0.35 })
  const pim = inst(pg, pipeM, pipes.length)
  pipes.forEach((p, i) => { o3.position.set(p[0], p[1], p[2]); o3.scale.set(p[3], p[4], p[3]); o3.updateMatrix(); pim.setMatrixAt(i, o3.matrix) })
  S.add(pim)
  // 파이프 입(마우스) 표시
  const mouths = inst(new THREE.PlaneGeometry(0.12, 0.18), Bm(0x2a2a2a), pipes.length)
  pipes.forEach((p, i) => { o3.position.set(p[0], p[1] + 0.35, p[2] + p[3] + 0.005); o3.scale.set(p[3] / 0.1, 1, 1); o3.updateMatrix(); mouths.setMatrixAt(i, o3.matrix) })
  S.add(mouths)
  // 수평 트럼펫 파이프(엔 샤마드)
  const trumpet = new THREE.CylinderGeometry(0.05, 0.11, 2.2, 8)
  for (let i = 0; i < 14; i++) {
    const c = new THREE.Mesh(trumpet, pipeM)
    c.rotation.x = Math.PI / 2 - 0.12
    c.rotation.z = (i - 6.5) * 0.07
    c.position.set(-1.6 + i * 0.25, 7.3, -11.6)
    S.add(c)
  }
  box(4, 0.18, 0.5, caseM, 0, 7.0, -12.2)
  // 좌우 격자 타워
  for (const s of [-1, 1]) {
    plane(2.2, 11, T.lattice, s * 9.6, 9.2, -12.95)
    box(0.3, 11.4, 0.7, gold, s * 8.4, 9.2, -12.9)
    box(0.3, 11.4, 0.7, gold, s * 10.8, 9.2, -12.9)
    for (let k = 0; k < 5; k++) {
      const c = new THREE.Mesh(pg, pipeM)
      c.position.set(s * (11.8 + k * 0.28), 4.2, -13.1)
      c.scale.set(0.08, 8.5 - k * 0.5, 0.08)
      S.add(c)
    }
  }
  // 배너
  box(9.6, 1.6, 0.06, M(0xe6dfd6, { roughness: 0.85 }), 1.6, 11.1, -12.0)
  plane(9.6, 1.56, T.banner, 1.6, 11.1, -11.96, 0, { roughness: 0.92 })
  // LED 스크린 (레퍼런스 makeScreen)
  const screens: Screen[] = SCREENS.map(([w, h, x, y, z]) => {
    const s = screenCanvas(w, h)
    box(w + 0.2, h + 0.2, 0.25, M(0x111111), x, y, z - 0.14)
    dynamic.add(plane(w, h, s.t, x, y, z, 0, { basic: true }))
    return s
  })
  // 그랜드 피아노
  const pia = new THREE.Group()
  pia.position.set(-11, STAGE_H, -4.5)
  pia.rotation.y = 0.5
  S.add(pia)
  const pb = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.35, 24, 1, false, 0, Math.PI), M(0x0c0c0d, { roughness: 0.2, metalness: 0.2 }))
  pb.position.y = 0.85
  pb.scale.set(1, 1, 1.6)
  pia.add(pb)
  box(2.2, 0.35, 0.6, M(0x0c0c0d, { roughness: 0.2 }), 0, 0.85, -0.2, { p: pia })
  box(2.0, 0.05, 0.25, M(0xf5f5f5), 0, 1.04, -0.45, { p: pia })
  const lid = new THREE.Mesh(new THREE.CircleGeometry(1.1, 24, 0, Math.PI), M(0x0c0c0d, { side: THREE.DoubleSide, roughness: 0.15 }))
  lid.rotation.x = -Math.PI / 2 + 0.75
  lid.position.set(0, 1.05, 0)
  lid.scale.set(1, 1.6, 1)
  pia.add(lid)
  for (const [a, b] of [[-0.8, 0], [0.8, 0], [0, 1.3]]) box(0.12, 0.7, 0.12, M(0x0c0c0d), a, 0.35, b, { p: pia })
  // 꽃
  // (드럼 부스·드럼·건반 받침·기타는 feat/sojeong/band.ts 찬양팀 밴드로 옮겼다 — 사용자 사진 IMG_7591)
  // (강단 앞 바닥 모니터 스피커 8개는 사용자 요청으로 없앴다)
  for (let i = 0; i < 14; i++) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(rnd(0.18, 0.3), 10, 8), M(pick([0xf2a03d, 0xf7d156, 0xe8743b, 0xffffff, 0x9cc070])))
    f.position.set(12.5 + rnd(-0.6, 0.6), 1.4 + UP + rnd(0, 0.5), -2.6 + rnd(-0.4, 0.4))
    S.add(f)
  }
  // 마이크 스탠드
  for (let i = 0; i < 10; i++) box(0.03, 1.5, 0.03, M(0x222222), -5 + i * 1.1, 1.85 + UP, -3.2)

  // ===== 발코니 (뒤 + 양옆) =====
  const shape = new THREE.Shape()
  // 옆 발코니는 SIDE_BALCONY_Z0 부터 (그 앞 옆 발코니 자리는 1층으로 내려가는 흰 계단)
  const zs = SIDE_BALCONY_Z0
  shape.moveTo(-hallW / 2, zs); shape.lineTo(-SIDE_FRONT_X, zs); shape.lineTo(-SIDE_FRONT_X, zf(-SIDE_FRONT_X))
  for (let x = -SIDE_FRONT_X; x <= SIDE_FRONT_X; x += 0.5) shape.lineTo(x, zf(x))
  shape.lineTo(SIDE_FRONT_X, zs); shape.lineTo(hallW / 2, zs); shape.lineTo(hallW / 2, 32); shape.lineTo(-hallW / 2, 32); shape.lineTo(-hallW / 2, zs)
  const slab = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.6, bevelEnabled: false }), white)
  slab.rotation.x = Math.PI / 2
  slab.position.y = 6
  S.add(slab)
  // 하부 천장 띠(곡선 밴드)
  // 옆 발코니 앞선은 1m 마다 끊어 (뒤로 갈수록 단이 올라가 난간도 같이 올라간다)
  const edge: [number, number][] = []
  for (let z = SIDE_BALCONY_Z0; z < zf(-SIDE_FRONT_X); z += 1) edge.push([-SIDE_FRONT_X, z])
  for (let x = -SIDE_FRONT_X; x <= SIDE_FRONT_X; x += 1) edge.push([x, zf(x)])
  for (let z = zf(SIDE_FRONT_X) - 1; z >= SIDE_BALCONY_Z0; z -= 1) edge.push([SIDE_FRONT_X, z])
  edge.push([SIDE_FRONT_X, SIDE_BALCONY_Z0])
  const polyline = (pts: [number, number][], fn: (x: number, z: number, len: number, a: number) => void) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], len = Math.hypot(x1 - x0, z1 - z0)
      if (len < 0.01) continue
      fn((x0 + x1) / 2, (z0 + z1) / 2, len, Math.atan2(x1 - x0, z1 - z0))
    }
  }
  // 난간 (흰 패러핏 + 원목 핸드레일) — 뒤 단 높이만큼 올라간다 (계단식 발코니, balcony.ts)
  polyline(edge, (x, z, len, a) => {
    const h = balconyY(x + Math.sign(x) * 0.3, z + 0.3)
    box(0.25, 1.1 + h, len + 0.02, white, x, 6 + (1.1 + h) / 2, z, { ry: a })
    box(0.32, 0.08, len + 0.04, M(0x8a5a2e, { roughness: 0.5 }), x, 7.13 + h, z, { ry: a })
    box(0.3, 0.6, len + 0.02, white, x, 5.1, z, { ry: a })
  })
  for (const off of [3, 6.5]) {
    const pts: [number, number][] = []
    for (let x = -17; x <= 17; x += 1) { const zz = zf(x) + off; if (zz < 31) pts.push([x, zz]) }
    polyline(pts, (x, z, len, a) => box(0.6, 0.18, len + 0.05, M(0xf8f0e2), x, BAL - 0.1, z, { ry: a }))
  }
  // 다운라이트 & 원형 디퓨저
  const dl: [number, number][] = [], df: [number, number][] = []
  for (let i = 0; i < 700; i++) {
    const x = rnd(-23, 23), z = rnd(-5, 31.5)
    const inside = (Math.abs(x) > SIDE_FRONT_X + 0.3 && z > SIDE_BALCONY_Z0 + 0.3) || z > zf(x) + 0.3
    if (!inside) continue
    ;(Math.random() < 0.7 ? dl : df).push([x, z])
  }
  const dlm = inst(new THREE.CircleGeometry(0.07, 10), Bm(0xfff4d6), dl.length)
  const dfm = inst(new THREE.RingGeometry(0.12, 0.24, 16), M(0xc4b7a2, { side: THREE.DoubleSide }), df.length)
  o3.rotation.set(Math.PI / 2, 0, 0)
  o3.scale.set(1, 1, 1)
  dl.forEach(([x, z], i) => { o3.position.set(x, BAL - 0.005, z); o3.updateMatrix(); dlm.setMatrixAt(i, o3.matrix) })
  df.forEach(([x, z], i) => { o3.position.set(x, BAL - 0.006, z); o3.updateMatrix(); dfm.setMatrixAt(i, o3.matrix) })
  S.add(dlm, dfm)
  // 메인 천장 조명
  const ml = inst(new THREE.CircleGeometry(0.12, 10), Bm(0xfff4d6), 80)
  for (let i = 0; i < 80; i++) { o3.position.set(rnd(-17, 17), 16.84, rnd(-12, zf(0) - 1)); o3.updateMatrix(); ml.setMatrixAt(i, o3.matrix) }
  S.add(ml)

  // ===== 양쪽 옆 계단 (옆 발코니 자리: 2층 옆 장의자 → 1층 강단 옆 바닥까지 쭉, 걸어서 오르내린다) =====
  // 위 2층 발코니 단과 같은 재질로 자연스럽게 이어지게 (사용자 요청): 짙은 원목 챌판 · 카펫 디딤판 · 금속 단 끝 · 원목 손잡이
  const stairM = M(hex(P.balRiser), { roughness: 0.55 }), railGold = M(hex(P.balHandrail), { roughness: 0.45 })
  const stairCarpet = new THREE.MeshStandardMaterial({ map: T.carpet, roughness: 0.95 })
  const stairNose = M(hex(P.balNose), { metalness: 0.5, roughness: 0.35 })
  const glassM = new THREE.MeshStandardMaterial({ color: 0xe8f0f2, transparent: true, opacity: 0.22, depthWrite: false })
  {
    const { x: cx, w, z0, z1, n, top } = SIDE_STAIR
    const run = (z1 - z0) / n, rise = top / n
    for (const s of [-1, 1]) {
      const x = s * cx
      for (let i = 0; i < n; i++) {
        const y = (i + 1) * rise, z = z0 + i * run + run / 2
        box(w, y, run + 0.02, stairM, x, y / 2, z)
        box(w, 0.02, run + 0.02, stairCarpet, x, y + 0.01, z)
        box(w, 0.03, 0.06, stairNose, x, y + 0.02, z - run / 2 + 0.03) // 단 끝
      }
      // 안쪽(회중석 쪽) 유리 난간 + 금색 손잡이, 계단을 따라 비스듬히
      const len = Math.hypot(z1 - z0, top), ang = Math.atan2(top, z1 - z0)
      const rx = s * (cx - w / 2 - 0.06)
      box(0.1, 0.1, len, railGold, rx, top / 2 + 1, (z0 + z1) / 2).rotation.x = -ang
      box(0.04, 0.9, len, glassM, rx, top / 2 + 0.5, (z0 + z1) / 2).rotation.x = -ang
      // 계단참 (z1 ~ 발코니 앞): 계단 쪽은 바닥까지, 통로 위는 판만 걸쳐 밑으로 지나다닌다
      const d = SIDE_BALCONY_Z0 - z1, mz = z1 + d / 2, inX = cx - w / 2, over = inX - SIDE_FRONT_X
      box(w, top, d, stairM, x, top / 2, mz)
      box(w, 0.02, d, stairCarpet, x, top + 0.01, mz)
      box(over, 0.6, d, white, s * (SIDE_FRONT_X + over / 2), top - 0.3, mz)
      box(over, 0.02, d, stairCarpet, s * (SIDE_FRONT_X + over / 2), top + 0.01, mz)
      // 계단참 난간: 통로 쪽 앞과 회중석 쪽 옆
      box(over, 0.1, 0.1, railGold, s * (SIDE_FRONT_X + over / 2), top + 1, z1)
      box(over, 0.9, 0.04, glassM, s * (SIDE_FRONT_X + over / 2), top + 0.5, z1)
      box(0.1, 0.1, d, railGold, s * (SIDE_FRONT_X + 0.05), top + 1, mz)
      box(0.04, 0.9, d, glassM, s * (SIDE_FRONT_X + 0.05), top + 0.5, mz)
    }
  }

  // ===== 기둥 =====
  const colM = M(0xcdbb9c, { roughness: 0.6 })
  const colG = new THREE.CylinderGeometry(PILLAR_R, PILLAR_R, BAL, 20)
  for (const [x, z] of PILLARS) {
    const c = new THREE.Mesh(colG, colM)
    c.position.set(x, BAL / 2, z)
    S.add(c)
  }

  // ===== 뒤쪽 벽: 금색 문 + 빨간 디지털 시계 =====
  for (const x of BACK_DOOR_X) {
    box(2.2, 3, 0.1, M(0xc9a24a, { metalness: 0.5, roughness: 0.4 }), x, 1.5, 31.85)
    box(1.8, 2.7, 0.12, M(0xe4d2a0, { roughness: 0.5 }), x, 1.38, 31.82)
    box(0.06, 0.5, 0.08, M(0x8a6a2a, { metalness: 0.6 }), x + 0.5, 1.3, 31.75)
  }
  for (const s of [-1, 1]) {
    box(0.1, 3, 2.2, M(0xc9a24a, { metalness: 0.5, roughness: 0.4 }), s * 23.85, 1.5, 25)
    box(0.12, 2.7, 1.8, M(0xe4d2a0), s * 23.82, 1.38, 25)
  }
  const clock = clockCanvas()
  box(1.9, 0.55, 0.15, M(0x111111), 3, 4.4, 31.8)
  dynamic.add(plane(1.8, 0.45, clock.t, 3, 4.4, 31.72, Math.PI, { basic: true }))
  // 비상구 표시
  const exitM = Bm(0x2fbf5f)
  for (const x of [-12, 12]) box(0.7, 0.28, 0.06, exitM, x, 4.9, 31.8)

  // ===== 장의자 (인스턴스) =====
  const pewM = M(0x4e2f1d, { roughness: 0.55 }), pg2 = new THREE.BoxGeometry(1, 1, 1)
  const seat = inst(pg2, pewM, PEWS.length), back = inst(pg2, pewM, PEWS.length), endp = inst(pg2, M(0x3f2516, { roughness: 0.5 }), PEWS.length * 2)
  o3.rotation.set(0, 0, 0)
  PEWS.forEach(([x0, x1, z], i) => {
    const w = x1 - x0, cx = (x0 + x1) / 2
    o3.position.set(cx, 0.45, z); o3.scale.set(w, 0.08, 0.45); o3.updateMatrix(); seat.setMatrixAt(i, o3.matrix)
    o3.position.set(cx, 0.75, z + 0.26); o3.scale.set(w, 0.62, 0.07); o3.updateMatrix(); back.setMatrixAt(i, o3.matrix)
    ;[x0, x1].forEach((xx, k) => { o3.position.set(xx, 0.5, z + 0.05); o3.scale.set(0.07, 1, 0.62); o3.updateMatrix(); endp.setMatrixAt(i * 2 + k, o3.matrix) })
  })
  S.add(seat, back, endp)
  // 측면 통로 놋쇠 난간
  const brass = M(0xc9a24a, { metalness: 0.7, roughness: 0.3 })
  // 마지막 의자 줄까지만 (뒤 가로 통로는 옆 통로와 터 있다)
  const railLen = SIDE_RAIL_Z1 - 14.5, railMid = (14.5 + SIDE_RAIL_Z1) / 2
  for (const s of [-1, 1]) {
    for (let z = 14.5; z <= SIDE_RAIL_Z1 + 0.01; z += railLen / Math.round(railLen / 2)) box(0.05, 0.9, 0.05, brass, s * 19.2, 0.45, z)
    box(0.06, 0.06, railLen, brass, s * 19.2, 0.92, railMid)
    box(0.08, 0.75, railLen, M(0x5a3a22), s * 19.05, 0.38, railMid)
  }

  // ===== 2층·3층 발코니 (계단식 단·장의자·주황 의자·돌기둥·계단실·물결 천장·매단 TV) =====
  buildBalcony(S, T)

  mergeStatic(S, dynamic)
  return {
    root: S,
    screens,
    clock,
    dispose() {
      disposeTree(S)
      for (const t of Object.values(T)) if (t instanceof THREE.Texture) t.dispose()
    },
  }
}

/** 가운데 (0,0) w×h 세운 평면에 사각 구멍 (로컬 x hx0..hx1, y hy0..hy1). UV 는 판 전체 기준 0..1 */
function holedPlane(w: number, h: number, hx0: number, hx1: number, hy0: number, hy1: number) {
  const sh = new THREE.Shape()
  sh.moveTo(-w / 2, -h / 2); sh.lineTo(w / 2, -h / 2); sh.lineTo(w / 2, h / 2); sh.lineTo(-w / 2, h / 2); sh.closePath()
  const hole = new THREE.Path()
  hole.moveTo(hx0, hy0); hole.lineTo(hx0, hy1); hole.lineTo(hx1, hy1); hole.lineTo(hx1, hy0); hole.closePath()
  sh.holes.push(hole)
  const g = new THREE.ShapeGeometry(sh)
  const pos = g.attributes.position, uv = g.attributes.uv
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + w / 2) / w, (pos.getY(i) + h / 2) / h)
  return g
}

/**
 * 같은 재질을 쓰는 정적 메시를 하나로 합친다 (수백 개 box → 재질 수만큼의 draw call).
 * 모양·위치는 그대로(월드 행렬을 기하에 굽는다). 배열 재질·투명·인스턴스·비인덱스 기하는 그대로 둔다.
 */
export function mergeStatic(root: THREE.Group, skip: Set<THREE.Object3D>) {
  root.updateMatrixWorld(true)
  const buckets = new Map<THREE.Material, THREE.BufferGeometry[]>()
  const merged: THREE.Mesh[] = []
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o instanceof THREE.InstancedMesh || skip.has(o)) return
    const mat = o.material
    if (Array.isArray(mat) || mat.transparent || !o.geometry.index) return
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld)
    g.clearGroups()
    let list = buckets.get(mat)
    if (!list) buckets.set(mat, (list = []))
    list.push(g)
    merged.push(o)
  })
  const old = new Set<THREE.BufferGeometry>()
  for (const m of merged) {
    m.removeFromParent()
    old.add(m.geometry)
  }
  // 남은 메시(인스턴스 파이프 등)가 같이 쓰는 기하는 남긴다
  root.traverse((o) => { if (o instanceof THREE.Mesh) old.delete(o.geometry) })
  for (const g of old) g.dispose()
  for (const [mat, geos] of buckets) {
    const g = mergeGeometries(geos, false)
    for (const x of geos) x.dispose()
    if (!g) continue
    root.add(new THREE.Mesh(g, mat))
  }
}

/** 그룹 아래 모든 기하·재질·텍스처 정리 */
export function disposeTree(root: THREE.Object3D) {
  const geos = new Set<THREE.BufferGeometry>(), mats = new Set<THREE.Material>(), texs = new Set<THREE.Texture>()
  root.traverse((o) => {
    if (o instanceof THREE.InstancedMesh) o.dispose()
    if (!(o instanceof THREE.Mesh)) return
    geos.add(o.geometry)
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      mats.add(m)
      const map = (m as THREE.MeshStandardMaterial).map
      if (map) texs.add(map)
    }
  })
  geos.forEach((g) => g.dispose())
  mats.forEach((m) => m.dispose())
  texs.forEach((t) => t.dispose())
}
