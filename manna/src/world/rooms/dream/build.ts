/**
 * B2 드림홀 건축 — 드림홀.mp4 재현.
 * 짙은 원목 마루, 둘레 긴 흰 커튼, 크림 원기둥, 격자 조명 빛 천장 + 원형 트랙 조명 + 빔프로젝터,
 * 동쪽 원목 강단(대·소 강대상 2 · 흡음 판넬 · 캐비닛 · 화이트보드) + 강단 옆 바닥 그랜드피아노,
 * 원탁 10개 + 회색 메쉬 회전 의자 + 흰 주름 다과 테이블 + 파란 LED 벽시계.
 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { PALETTE as P, hex } from '../../palette'
import { placeCrowd, type RoomPerson } from '../b2/roomKit'
import {
  BUFFET_TABLE, CEIL, DOORS, DREAM_TABLES, FLOOR_R, PIANO, PILLARS, PILLAR_R, PILLAR_RING, PODIUMS, PROJECTOR,
  SPEAKERS, STAGE, STAGE_STEP, TABLE_H, TABLE_R, TVS, polar,
} from './layout'
import { PLANK_M, SLAT_M, makeDreamTextures } from './textures'

export interface DreamScene {
  root: THREE.Group
  update(t: number): void
  dispose(): void
}

const rad = (d: number) => (d * Math.PI) / 180
const faceIn = (b: number) => -rad(b)

export function buildDream(): DreamScene {
  const S = new THREE.Group()
  S.name = 'dream'
  const T = makeDreamTextures()
  const disposables: THREE.Texture[] = []

  const mc = new Map<string, THREE.MeshStandardMaterial>()
  const M = (c: string, o?: THREE.MeshStandardMaterialParameters) => {
    const k = c + (o ? JSON.stringify(o) : '')
    let m = mc.get(k)
    if (!m) mc.set(k, (m = new THREE.MeshStandardMaterial({ color: hex(c), roughness: 0.75, ...o })))
    return m
  }
  const add = <O extends THREE.Object3D>(o: O, p: THREE.Object3D = S) => (p.add(o), o)
  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, ry = 0) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.rotation.y = ry
    return add(m)
  }
  const box = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, ry = 0) =>
    mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, ry)
  const plane = (w: number, h: number, mat: THREE.Material, x: number, y: number, z: number, ry = 0) =>
    mesh(new THREE.PlaneGeometry(w, h), mat, x, y, z, ry)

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
  const rep = (t: THREE.Texture, rx: number, ry: number) => {
    const c = t.clone()
    c.needsUpdate = true
    c.repeat.set(rx, ry)
    disposables.push(c)
    return c
  }
  const arcGeo = (r: number, b0: number, b1: number, y0: number, y1: number) => {
    const n = Math.max(2, Math.ceil(Math.abs(b1 - b0) / 3))
    const pos: number[] = [], uv: number[] = [], idx: number[] = []
    for (let i = 0; i <= n; i++) {
      const t = i / n
      const [x, z] = polar(b0 + (b1 - b0) * t, r)
      pos.push(x, y0, z, x, y1, z)
      uv.push(t, 0, t, 1)
      if (i > 0) {
        const a = (i - 1) * 2, b = a + 1, c = a + 2, d = a + 3
        idx.push(a, c, d, a, d, b)
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.setIndex(idx)
    g.computeVertexNormals()
    return g
  }

  const creamWall = M(P.cream, { roughness: 0.9, emissive: hex(P.woodLight), emissiveIntensity: 0.16, toneMapped: false })
  const ceilMat = M(P.cream, { roughness: 0.95, emissive: hex(P.glowSoft), emissiveIntensity: 0.25, toneMapped: false })
  const cofferBeamMat = M(P.stone, { roughness: 0.72, emissive: hex(P.cream), emissiveIntensity: 0.2 })
  const wood = M(P.wood, { roughness: 0.5 })
  const woodLight = M(P.woodLight, { roughness: 0.45 })
  const steel = M(P.steel, { metalness: 0.7, roughness: 0.3 })
  const dark = M(P.dark, { roughness: 0.7 })

  // ===== 바닥: 짙은 원목 마루 =====
  {
    T.plank.repeat.set((2 * FLOOR_R) / PLANK_M, (2 * FLOOR_R) / PLANK_M)
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(FLOOR_R, 96),
      new THREE.MeshStandardMaterial({ map: T.plank, roughness: 0.28, metalness: 0.06 }),
    )
    floor.rotation.x = -Math.PI / 2
    floor.name = 'dream-floor'
    add(floor)
  }

  // ===== 둘레 벽 + 흰 주름 커튼 + 강단 흡음 판넬 + 가로 나무 띠 =====
  {
    const curtainSpans: [number, number][] = [
      [10, 62],
      [118, 170],
      [190, 260],
      [280, 350],
    ]
    add(new THREE.Mesh(arcGeo(FLOOR_R, 0, 360, 0, CEIL.out), creamWall))
    for (const [b0, b1] of curtainSpans) {
      const len = rad(b1 - b0) * (FLOOR_R - 0.12)
      const mat = new THREE.MeshStandardMaterial({ map: rep(T.curtain, len / 2.2, 1), roughness: 0.85, emissive: hex(P.cream), emissiveIntensity: 0.12 })
      add(new THREE.Mesh(arcGeo(FLOOR_R - 0.12, b0, b1, 0.04, CEIL.out - 0.15), mat)).name = 'dream-curtain'
    }
    // 강단 뒤 베이지 흡음 판넬(70..112°) + 양옆 가로 나무 띠(62..70°, 112..118°)
    const acMat = new THREE.MeshStandardMaterial({ map: rep(T.acoustic, 4.5, 2), roughness: 0.82 })
    add(new THREE.Mesh(arcGeo(FLOOR_R - 0.08, 70, 112, 0.3, CEIL.out), acMat))
    const slatMat = new THREE.MeshStandardMaterial({ map: rep(T.slat, 3, CEIL.out / SLAT_M), roughness: 0.55 })
    for (const [b0, b1] of [[62, 70], [112, 118]] as const) add(new THREE.Mesh(arcGeo(FLOOR_R - 0.08, b0, b1, 0, CEIL.out), slatMat))

    // 강단 뒤·둘레 예비 의자/접이식 테이블 (드림홀.mp4 frame_05)
    for (const b of [146, 154, 198]) {
      const [tx, tz] = polar(b, FLOOR_R - 0.75)
      box(1.5, 0.72, 0.55, M(P.stone, { roughness: 0.6 }), tx, 0.36, tz, faceIn(b))
    }
  }

  // ===== 출입문 3곳 (미세요 목문 + 초록 유도등 + 파란 명패, 반사 없음) =====
  for (const d of DOORS) {
    const b = d.wallBearing
    const [dx, dz] = polar(b, FLOOR_R - 0.14)
    const ry = faceIn(b)
    box(2.5, 2.55, 0.16, M(P.woodDeep, { roughness: 0.55 }), dx, 1.28, dz, ry)
    plane(2.3, 2.4, new THREE.MeshBasicMaterial({ map: T.glassDoor }), dx - Math.sin(rad(b)) * 0.09, 1.2, dz + Math.cos(rad(b)) * 0.09, ry).name = `door-${d.pair}`
    plane(0.45, 0.2, M(P.exitGreen, { emissive: hex(P.exitGreen), emissiveIntensity: 0.6 }), dx - Math.sin(rad(b)) * 0.1, 2.74, dz + Math.cos(rad(b)) * 0.1, ry)
    const [px, pz] = polar(b + 8, FLOOR_R - 0.16)
    plane(0.5, 0.2, new THREE.MeshBasicMaterial({ map: T.plaque }), px, 1.65, pz, faceIn(b + 8))
  }

  // ===== 천장: 우물 격자 빛 천장 + 다각형 흰 코퍼 빔 + 원형 트랙 조명 + 빔프로젝터 =====
  {
    const ring = new THREE.RingGeometry(8.5, FLOOR_R, 96).rotateX(Math.PI / 2).translate(0, CEIL.out, 0)
    add(new THREE.Mesh(ring, ceilMat))
    T.skylightGrid.repeat.set(4, 4)
    const drum = new THREE.CircleGeometry(8.5, 64).rotateX(Math.PI / 2).translate(0, CEIL.inner, 0)
    add(new THREE.Mesh(drum, new THREE.MeshBasicMaterial({ map: T.skylightGrid, toneMapped: false }))).name = 'dream-skylight'
    add(new THREE.Mesh(arcGeo(8.5, 0, 360, CEIL.out, CEIL.inner), ceilMat))

    // 넓은 크림/회백색 우물 코퍼 보 (방사형 + 삼각·육각 패턴 — 드림홀.mp4 frame_06 / frame_12)
    const beams: THREE.BufferGeometry[] = []
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2
      beams.push(new THREE.BoxGeometry(0.28, 0.24, 16.8).rotateY(a).translate(0, CEIL.inner - 0.12, 0))
      const [x1, z1] = [Math.sin(a) * 5.8, Math.cos(a) * 5.8]
      const [x2, z2] = [Math.sin(a + Math.PI / 3) * 5.8, Math.cos(a + Math.PI / 3) * 5.8]
      const len = Math.hypot(x2 - x1, z2 - z1)
      const ang = Math.atan2(x2 - x1, z2 - z1)
      beams.push(new THREE.BoxGeometry(0.26, 0.22, len).rotateY(ang).translate((x1 + x2) / 2, CEIL.inner - 0.11, (z1 + z2) / 2))
    }
    for (const r of [3.4, 8.45]) {
      beams.push(new THREE.TorusGeometry(r, 0.14, 6, 48).rotateX(Math.PI / 2).translate(0, CEIL.inner - 0.12, 0))
    }
    const mergedBeams = mergeGeometries(beams)!
    add(new THREE.Mesh(mergedBeams, cofferBeamMat)).name = 'skylight-grid'
    beams.forEach((g) => g.dispose())

    // 둘레 원형 트랙 조명 레일 + 스포트라이트
    const track = new THREE.TorusGeometry(11.6, 0.035, 6, 96).rotateX(Math.PI / 2).translate(0, CEIL.out - 0.14, 0)
    add(new THREE.Mesh(track, M(P.tvBezel, { roughness: 0.4 })))
    const can = new THREE.CylinderGeometry(0.055, 0.065, 0.16, 10).rotateX(0.4)
    const cans: Item[] = []
    for (let b = 0; b < 360; b += 18) {
      const [x, z] = polar(b, 11.6)
      cans.push({ p: [x, CEIL.out - 0.24, z], ry: faceIn(b) })
    }
    instanced(can, M(P.tvBezel, { roughness: 0.4 }), cans)

    // 천장 빔프로젝터 (드림홀.mp4 frame_10)
    box(0.55, 0.22, 0.48, M(P.white, { roughness: 0.4 }), PROJECTOR.x, PROJECTOR.y, PROJECTOR.z)
    box(0.06, 0.32, 0.06, steel, PROJECTOR.x, CEIL.out - 0.16, PROJECTOR.z)
  }

  // ===== 크림 원기둥 8개 + PA 스피커 + 기둥 전면 검은 TV + LED 벽시계 =====
  {
    const colGeo = new THREE.CylinderGeometry(PILLAR_R, PILLAR_R, CEIL.out, 28).translate(0, CEIL.out / 2, 0)
    instanced(colGeo, M(P.cream, { roughness: 0.65, emissive: hex(P.woodLight), emissiveIntensity: 0.1 }), PILLARS.map(([x, z]) => ({ p: [x, 0, z] }))).name = 'dream-pillars'
    const baseGeo = new THREE.CylinderGeometry(PILLAR_R + 0.03, PILLAR_R + 0.03, 0.12, 28).translate(0, 0.06, 0)
    instanced(baseGeo, dark, PILLARS.map(([x, z]) => ({ p: [x, 0, z] })))

    for (const [sx, sz] of SPEAKERS) {
      box(0.52, 0.68, 0.44, M(P.tvBezel, { roughness: 0.45 }), sx, CEIL.out - 0.55, sz, -Math.PI / 2)
    }
    for (const tv of TVS) {
      const [tx, tz] = polar(tv.bearing, tv.r)
      const g = add(new THREE.Group())
      g.position.set(tx, 3.1, tz)
      g.rotation.y = faceIn(tv.bearing)
      g.rotation.x = 0.16
      add(new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.86, 0.08), M(P.tvBezel, { roughness: 0.4 })), g)
      const scr = add(new THREE.Mesh(new THREE.PlaneGeometry(1.34, 0.76), new THREE.MeshBasicMaterial({ map: T.tvScreen })), g)
      scr.position.z = 0.045
    }
    // 파란 LED 벽시계 (남서 다과 테이블 위 기둥 — 드림홀.mp4 frame_05)
    const [cx, cz] = polar(204, PILLAR_RING - PILLAR_R - 0.05)
    plane(0.46, 0.46, new THREE.MeshBasicMaterial({ map: T.clock, transparent: true }), cx, 3.25, cz, faceIn(204))
  }

  // ===== 동쪽 강단 (원목 단 + 계단 + 대·소 강대상 2 + 화이트보드 · 캐비닛) + 왼쪽 바닥 그랜드피아노 =====
  {
    const w = STAGE.x1 - STAGE.x0, d = STAGE.z1 - STAGE.z0
    box(w, STAGE.h, d, wood, (STAGE.x0 + STAGE.x1) / 2, STAGE.h / 2, 0).name = 'dream-stage'
    const sw = STAGE_STEP.x1 - STAGE_STEP.x0, sd = STAGE_STEP.z1 - STAGE_STEP.z0
    box(sw, STAGE_STEP.h, sd, M(P.woodDeep, { roughness: 0.5 }), (STAGE_STEP.x0 + STAGE_STEP.x1) / 2, STAGE_STEP.h / 2, 0)

    for (const pod of PODIUMS) {
      const g = add(new THREE.Group())
      g.position.set(pod.x, STAGE.h, pod.z)
      g.rotation.y = -Math.PI / 2
      add(new THREE.Mesh(new THREE.BoxGeometry(0.52 * pod.scale, 1.05 * pod.scale, 0.34 * pod.scale), woodLight), g).position.y = 0.525 * pod.scale
      const top = add(new THREE.Mesh(new THREE.BoxGeometry(0.68 * pod.scale, 0.06, 0.46 * pod.scale), woodLight), g)
      top.position.set(0, 1.06 * pod.scale, 0)
      top.rotation.x = 0.14
    }

    // 검은 그랜드피아노 (강단 왼쪽 바닥 y=0 — 드림홀.mp4 frame_10)
    const pg = add(new THREE.Group())
    pg.name = 'dream-piano'
    pg.position.set(PIANO.x, 0, PIANO.z)
    pg.rotation.y = -Math.PI * 0.62
    const pianoMat = M(P.pianoBlack, { roughness: 0.25, metalness: 0.1 })
    add(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.26, 1.9), pianoMat), pg).position.y = 0.85
    for (const [lx, lz] of [[-0.62, -0.78], [0.62, -0.78], [0, 0.8]]) {
      const leg = add(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.72, 8), pianoMat), pg)
      leg.position.set(lx, 0.36, lz)
    }
    const keys = add(new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.04, 0.28), M(P.white, { roughness: 0.3 })), pg)
    keys.position.set(0, 0.74, -0.92)

    // 강단 뒤 스탠드 화이트보드 + 원목 캐비닛 (frame_10)
    box(0.08, 1.4, 2.0, M(P.white, { roughness: 0.4 }), 13.7, STAGE.h + 1.05, 1.8)
    box(0.7, 1.15, 1.2, woodLight, 13.6, STAGE.h + 0.575, 3.2)
  }

  // ===== 남서쪽 흰 주름 천 다과 테이블 (드림홀.mp4 frame_05) =====
  {
    const b = BUFFET_TABLE
    const skirtMat = new THREE.MeshStandardMaterial({ map: rep(T.curtain, 3.2, 1), roughness: 0.85, emissive: hex(P.cream), emissiveIntensity: 0.15 })
    box(b.w, b.h, b.d, skirtMat, b.x, b.h / 2, b.z, b.ry).name = 'dream-buffet'
    box(b.w + 0.04, 0.04, b.d + 0.04, M(P.white, { roughness: 0.7 }), b.x, b.h, b.z, b.ry)
  }

  // ===== 둥근 원목 테이블 10개 + 회색 메쉬 회전 의자 40석 =====
  {
    const tops = DREAM_TABLES.map((t): Item => ({ p: [t.x, TABLE_H, t.z] }))
    instanced(new THREE.CylinderGeometry(TABLE_R, TABLE_R, 0.045, 28), wood, tops).name = 'dream-tables'
    const tableLegs = mergeGeometries([
      [-0.36, -0.36], [0.36, -0.36], [-0.36, 0.36], [0.36, 0.36],
    ].map(([lx, lz]) => new THREE.CylinderGeometry(0.024, 0.02, TABLE_H - 0.02, 8).translate(lx, (TABLE_H - 0.02) / 2, lz)))!
    instanced(tableLegs, wood, DREAM_TABLES.map((t) => ({ p: [t.x, 0, t.z] })))

    const chairSeat = mergeGeometries([
      new THREE.BoxGeometry(0.46, 0.06, 0.44).translate(0, 0.46, 0),
    ])!
    const chairBack = mergeGeometries([
      new THREE.BoxGeometry(0.44, 0.4, 0.05).translate(0, 0.7, -0.21),
    ])!
    const chairArms = mergeGeometries([
      new THREE.BoxGeometry(0.04, 0.22, 0.32).translate(-0.23, 0.56, -0.02),
      new THREE.BoxGeometry(0.04, 0.22, 0.32).translate(0.23, 0.56, -0.02),
    ])!
    const chairBase = mergeGeometries([
      new THREE.CylinderGeometry(0.025, 0.025, 0.43, 8).translate(0, 0.22, 0),
      new THREE.BoxGeometry(0.5, 0.03, 0.04).translate(0, 0.04, 0),
      new THREE.BoxGeometry(0.04, 0.03, 0.5).translate(0, 0.04, 0),
    ])!
    const chairs: Item[] = DREAM_TABLES.flatMap((t) =>
      t.seats.map(([sx, sz]): Item => ({ p: [sx, 0, sz], ry: Math.atan2(t.x - sx, t.z - sz) })),
    )
    instanced(chairSeat, M(P.foldSeat, { roughness: 0.7 }), chairs)
    instanced(chairBack, M(P.swivelGrey, { roughness: 0.65 }), chairs).name = 'dream-chairs'
    instanced(chairArms, M(P.tvBezel, { roughness: 0.6 }), chairs)
    instanced(chairBase, M(P.foldSteel, { metalness: 0.7, roughness: 0.3 }), chairs)
  }

  // ===== 드림홀 내 8명 (강단 무대 앞 1 · 원탁 7곳 자유 착석 7 — 자리마다 팔·몸짓·시선을 달리해 자연스럽게) =====
  const dreamSeatPoses: { arms: [[number, number], [number, number]]; head: { tilt: number; roll: number }; lean: number }[] = [
    { arms: [[-0.86, 0.28], [-0.46, 0.16]], head: { tilt: 0.04, roll: -0.06 }, lean: 0.06 },
    { arms: [[-0.42, 0.18], [-0.88, 0.34]], head: { tilt: -0.02, roll: 0.07 }, lean: -0.04 },
    { arms: [[-0.78, 0.16], [-0.74, 0.24]], head: { tilt: 0.06, roll: 0.04 }, lean: 0.08 },
    { arms: [[-0.32, 0.12], [-0.84, 0.26]], head: { tilt: 0.0, roll: -0.08 }, lean: 0.02 },
    { arms: [[-0.88, 0.32], [-0.52, 0.18]], head: { tilt: -0.03, roll: 0.05 }, lean: 0.05 },
    { arms: [[-0.58, 0.2], [-0.35, 0.12]], head: { tilt: 0.03, roll: -0.05 }, lean: -0.06 },
    { arms: [[-0.82, 0.26], [-0.8, 0.22]], head: { tilt: 0.05, roll: 0.06 }, lean: 0.07 },
  ]
  const dreamPeople: RoomPerson[] = [
    { x: 9.1, z: 0.2, ry: -Math.PI / 2, sit: false, long: false, top: P.wearIndigo, bottom: P.wearCharcoal },
    ...(
      [
        [0, 1, P.wearOat, true],
        [1, 0, P.wearDenim, false],
        [2, 2, P.wearWine, true],
        [3, 3, P.wearBeige, false],
        [4, 1, P.wearSage, true],
        [7, 0, P.wearNavy, false],
        [8, 2, P.wearMocha, true],
      ] as const
    ).map(([ti, si, top, long], idx): RoomPerson => {
      const t = DREAM_TABLES[ti]
      const [sx, sz] = t.seats[si]
      const sp = dreamSeatPoses[idx]
      return { x: sx, z: sz, ry: Math.atan2(t.x - sx, t.z - sz), sit: true, long, top, ...sp }
    }),
  ]
  const { crowd, dispose: disposePeople } = placeCrowd(S, dreamPeople, 'dream')

  return {
    root: S,
    update(t: number) {
      // 무대 앞 진행자 (0번): 손짓·시선 교류
      crowd.pose(
        0,
        { tilt: Math.sin(t * 1.4) * 0.05, roll: Math.sin(t * 0.85) * 0.08 },
        [[-0.32 + Math.sin(t * 1.6) * 0.14, 0.18], [-0.72 + Math.cos(t * 2.1) * 0.24, 0.24 + Math.sin(t * 1.5) * 0.08]],
      )
      // 원탁 착석자 (1~7번): 고개 끄덕임·시선 돌리기·팔 살짝 움직임
      for (let idx = 0; idx < dreamSeatPoses.length; idx++) {
        const i = idx + 1
        const ph = i * 1.65
        const base = dreamSeatPoses[idx]
        const mode = idx % 3
        if (mode === 0) {
          // 대화하며 한 손 살짝 제스처
          crowd.pose(
            i,
            { tilt: base.head.tilt + Math.sin(t * 1.6 + ph) * 0.07, roll: base.head.roll + Math.sin(t * 0.95 + ph) * 0.1 },
            [
              [base.arms[0][0] + Math.sin(t * 2.1 + ph) * 0.22, base.arms[0][1] + Math.cos(t * 1.7 + ph) * 0.08],
              [base.arms[1][0] + Math.sin(t * 0.9 + ph) * 0.05, base.arms[1][1]],
            ],
          )
        } else if (mode === 1) {
          // 경청·가끔 끄덕이며 양손 편히 움직임
          const nod = Math.max(0, Math.sin(t * 0.85 + ph)) * Math.abs(Math.sin(t * 4.2 + ph)) * 0.11
          crowd.pose(
            i,
            { tilt: base.head.tilt + nod, roll: base.head.roll + Math.sin(t * 0.7 + ph) * 0.08 },
            [
              [base.arms[0][0] + Math.sin(t * 1.0 + ph) * 0.06, base.arms[0][1]],
              [base.arms[1][0] + Math.cos(t * 1.3 + ph) * 0.14, base.arms[1][1] + Math.sin(t * 1.1 + ph) * 0.05],
            ],
          )
        } else {
          // 여유롭게 둘러보며 테이블 위 손 움직임
          crowd.pose(
            i,
            { tilt: base.head.tilt + Math.sin(t * 1.1 + ph) * 0.06, roll: base.head.roll + Math.sin(t * 0.65 + ph) * 0.1 },
            [
              [base.arms[0][0] + Math.sin(t * 1.2 + ph) * 0.1, base.arms[0][1]],
              [base.arms[1][0] + Math.cos(t * 1.4 + ph) * 0.12, base.arms[1][1]],
            ],
          )
        }
      }
      crowd.commit()
    },
    dispose() {
      disposePeople()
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
