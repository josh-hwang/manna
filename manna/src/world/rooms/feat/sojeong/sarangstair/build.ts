/**
 * 사랑홀 1층 로비 가는 계단 (남) 건축 — 영상 IMG_7888: 흰 벽 · 검은 걸레받이 · 회색 돌 디딤판 + 짙은 단 끝 · 스테인리스 난간 ·
 * 쉼 단마다 게시판 · '사랑홀 ↗' · 'B1 ↑ 1' 표지 · 꼭대기 문간 너머 1층 로비 빛.
 * peek: B1 로비 남벽 입구 너머로 이 계단실을 보여 줄 때 (로비 쪽 복도 · 1층 문간 너머는 빼고) — 로비가 180° 돌려 붙인다.
 */
import * as THREE from 'three'
import { PALETTE as P, hex } from '../../../../palette'
import { fillTextFit } from '../../../tex'
import { CARPET_M, CONCRETE_M, SLAT_M, makeFoyerTextures } from '../../../foyer/textures'
import { FLOOR_TILE_M, makeLobbyTextures } from '../../../lobby/textures'
import { FLIGHT_Z0, FLIGHT_Z1, FLOORS, HALVES, LEVEL, OPENINGS, REGIONS, RISE, RUN, SHAFT, STEPS, toFoyer } from './layout'

export interface SsScene { root: THREE.Group; dispose(): void }

export function buildSarangStair(opts: { peek?: boolean } = {}): SsScene {
  const S = new THREE.Group()
  S.name = 'sarang-stair'
  const own: THREE.Texture[] = []
  const mats: THREE.Material[] = []
  const M = (c: string, o?: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial({ color: hex(c), roughness: 0.7, ...o })
    mats.push(m)
    return m
  }
  const tex = (w: number, h: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void) => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    draw(c.getContext('2d')!, w, h)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    own.push(t)
    return t
  }
  const basic = (map: THREE.Texture) => {
    const m = new THREE.MeshBasicMaterial({ map, transparent: true })
    mats.push(m)
    return m
  }
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)
    o.position.set(x, y, z)
    S.add(o)
    return o
  }
  const plane = (w: number, h: number, m: THREE.Material, x: number, y: number, z: number, ry = 0) => {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m)
    o.position.set(x, y, z)
    o.rotation.y = ry
    S.add(o)
    return o
  }
  const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material) => {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 8), m)
    o.position.copy(a).add(b).multiplyScalar(0.5)
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())
    S.add(o)
  }
  const sign = (lines: string[], bg: string, fg: string, w = 512, h = 160) => tex(w, h, (g, W, H) => {
    g.fillStyle = bg
    g.fillRect(0, 0, W, H)
    g.fillStyle = fg
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    lines.forEach((l, i) => {
      if (!l) return
      g.font = `700 ${(H / (lines.length + 0.6)) * 0.62}px sans-serif`
      fillTextFit(g, l, W / 2, (H * (i + 0.8)) / (lines.length + 0.6), W * 0.9)
    })
  })
  /** 게시판 (액자 속 알림 · 포스터) */
  const board = (seed: number) => tex(512, 320, (g, W, H) => {
    g.fillStyle = P.hpWall
    g.fillRect(0, 0, W, H)
    g.fillStyle = P.bandSteel
    g.fillRect(0, 0, W, 8); g.fillRect(0, H - 8, W, 8); g.fillRect(0, 0, 8, H); g.fillRect(W - 8, 0, 8, H)
    const cols = [P.posterGreen, P.posterPurple, P.passSignBlue, P.lockerYellow, P.white, P.bandRed]
    for (let i = 0; i < 8; i++) {
      const c = i % 4, r = Math.floor(i / 4)
      g.fillStyle = cols[(i + seed) % cols.length]
      g.fillRect(20 + c * 120, 20 + r * 146, 108, 132)
      g.fillStyle = 'rgba(60,50,40,.35)'
      for (let k = 0; k < 4; k++) g.fillRect(30 + c * 120, 98 + r * 146 + k * 10, 80 - k * 12, 4)
    }
  })

  const wall = M(P.hpWall, { roughness: 0.85, side: THREE.DoubleSide })
  const floorM = M(P.hpFloor, { roughness: 0.35, metalness: 0.05 })
  const tread = M(P.hpTread, { roughness: 0.6 })
  const nose = M(P.hpNose, { roughness: 0.4 })
  const base = M(P.hpBase, { roughness: 0.5 })
  const steel = M(P.bandSteel, { metalness: 0.75, roughness: 0.28 })
  const under = M(P.hpWall, { roughness: 0.9 })
  const frameM = M(P.woodLight, { roughness: 0.6 })
  let FT: ReturnType<typeof makeFoyerTextures> | null = null
  let LT: ReturnType<typeof makeLobbyTextures> | null = null

  // ===== 바깥 벽 (높은 계단실) · 남쪽 벽은 B1 입구 · 1F 문간 자리를 뚫는다 =====
  {
    const { x0, x1, z0, z1, y0, h } = SHAFT
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, H = h - y0, cy = (h + y0) / 2
    plane(w, H, wall, cx, cy, z0)
    const sh = new THREE.Shape()
    sh.moveTo(x0, y0); sh.lineTo(x1, y0); sh.lineTo(x1, h); sh.lineTo(x0, h); sh.closePath()
    for (const o of Object.values(OPENINGS)) {
      const hole = new THREE.Path()
      hole.moveTo(o.x0, o.y); hole.lineTo(o.x0, o.y + o.h); hole.lineTo(o.x1, o.y + o.h); hole.lineTo(o.x1, o.y); hole.closePath()
      sh.holes.push(hole)
    }
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), wall)
    m.position.z = z1 - 0.05 // 로비 콘크리트 벽(같은 면)과 겹쳐 깜빡이지 않게 살짝 안쪽
    S.add(m)
    plane(d, H, wall, x0, cy, cz, Math.PI / 2)
    plane(d, H, wall, x1, cy, cz, -Math.PI / 2)
    box(w, 0.1, d, under, cx, h, cz)
    box(w, 0.1, d, floorM, cx, y0 - 0.05, cz)
  }

  // ===== 층 바닥(남) · 반층 쉼 단(북) + 걸레받이 =====
  const slab = (z0: number, zEnd: number, y: number, bottom: boolean) => {
    const { x0, x1 } = SHAFT
    // 남쪽 끝은 벽(로비 콘크리트 벽과 같은 면)에서 살짝 띄운다 — 로비에서 입구 위 벽에 판 모서리가 비쳐 보이지 않게
    const z1 = Math.min(zEnd, SHAFT.z1 - 0.06)
    if (!bottom) box(x1 - x0, 0.25, z1 - z0, floorM, (x0 + x1) / 2, y - 0.125, (z0 + z1) / 2)
    box(0.03, 0.12, z1 - z0, base, x0 + 0.015, y + 0.06, (z0 + z1) / 2)
    box(0.03, 0.12, z1 - z0, base, x1 - 0.015, y + 0.06, (z0 + z1) / 2)
    const zw = z0 <= SHAFT.z0 + 0.01 ? SHAFT.z0 + 0.015 : SHAFT.z1 - 0.065
    box(x1 - x0, 0.12, 0.03, base, (x0 + x1) / 2, y + 0.06, zw)
  }
  FLOORS.forEach((y, i) => slab(FLIGHT_Z1, SHAFT.z1, y, i === 0))
  HALVES.forEach((y) => slab(SHAFT.z0, FLIGHT_Z0, y, false))

  // ===== 두 줄 계단 (톱니 단 + 비스듬한 계단 판, 아래는 트임) =====
  const slabFlight = (x0: number, x1: number, y0: number, north: boolean) => {
    const w = x1 - x0, cx = (x0 + x1) / 2
    for (let i = 0; i < STEPS; i++) {
      const top = y0 + (i + 1) * RISE
      const zc = north ? FLIGHT_Z1 - RUN * (i + 0.5) : FLIGHT_Z0 + RUN * (i + 0.5)
      const h = RISE + 0.16
      box(w, h, RUN + 0.01, under, cx, top - h / 2, zc)
      box(w, 0.02, RUN, tread, cx, top + 0.01, zc)
      const edge = north ? zc + RUN / 2 - 0.03 : zc - RUN / 2 + 0.03
      box(w, 0.025, 0.06, nose, cx, top + 0.015, edge)
    }
    const zs = north ? FLIGHT_Z1 : FLIGHT_Z0, ze = north ? FLIGHT_Z0 : FLIGHT_Z1
    const v = new THREE.Vector3(0, STEPS * RISE, ze - zs)
    const sl = new THREE.Mesh(new THREE.BoxGeometry(w, 0.18, v.length()), under)
    sl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), v.normalize())
    sl.position.set(cx, y0 + (STEPS * RISE) / 2 - 0.2, (zs + ze) / 2)
    S.add(sl)
  }
  const W = REGIONS.W, E = REGIONS.E
  // 이 계단은 B1 로비에서 보면 오르는 계단이 왼편 (사용자 요청 — 화평홀 옆 계단과 거울 모양)
  for (const f of [LEVEL.E, LEVEL.M]) slabFlight(SHAFT.x0, W.x1 + 0.05, f, true) // 왼편(서) 줄: 층에서 북쪽으로 오름
  for (const hh of HALVES) slabFlight(E.x0 - 0.05, SHAFT.x1, hh, false) // 동 줄: 반층 쉼 단에서 남쪽으로 오름

  // ===== 스테인리스 난간 · 벽 손잡이 =====
  const rail = (x: number, za: number, ya: number, zb: number, yb: number) => {
    rod(new THREE.Vector3(x, ya + 0.95, za), new THREE.Vector3(x, yb + 0.95, zb), 0.03, steel)
    rod(new THREE.Vector3(x, ya + 0.5, za), new THREE.Vector3(x, yb + 0.5, zb), 0.015, steel)
    for (let k = 0; k <= 8; k++) {
      const t = k / 8, y = ya + (yb - ya) * t, z = za + (zb - za) * t
      rod(new THREE.Vector3(x, y, z), new THREE.Vector3(x, y + 0.95, z), 0.012, steel)
    }
  }
  for (const f of [LEVEL.E, LEVEL.M]) {
    rail(-0.12, FLIGHT_Z1, f, FLIGHT_Z0, f + STEPS * RISE)
    rod(new THREE.Vector3(SHAFT.x0 + 0.06, f + 0.9, FLIGHT_Z1), new THREE.Vector3(SHAFT.x0 + 0.06, f + STEPS * RISE + 0.9, FLIGHT_Z0), 0.025, steel)
  }
  for (const hh of HALVES) {
    rail(0.12, FLIGHT_Z0, hh, FLIGHT_Z1, hh + STEPS * RISE)
    rod(new THREE.Vector3(SHAFT.x1 - 0.06, hh + 0.9, FLIGHT_Z0), new THREE.Vector3(SHAFT.x1 - 0.06, hh + STEPS * RISE + 0.9, FLIGHT_Z1), 0.025, steel)
  }
  { const y = LEVEL.T, z = FLIGHT_Z1 - 0.05
    rod(new THREE.Vector3(SHAFT.x0 + 0.1, y + 0.95, z), new THREE.Vector3(-0.12, y + 0.95, z), 0.03, steel)
    for (let x = -0.12; x > SHAFT.x0; x -= 0.35) rod(new THREE.Vector3(x, y, z), new THREE.Vector3(x, y + 0.95, z), 0.012, steel) }

  // ===== 게시판 · 표지 (영상) =====
  HALVES.forEach((hh, i) => plane(2.4, 1.5, basic(board(i * 3)), 0, hh + 1.6, SHAFT.z0 + 0.02))
  plane(2.0, 1.3, basic(board(5)), SHAFT.x0 + 0.02, LEVEL.M + 1.6, 7.0, Math.PI / 2) // 가운데 쉼 바닥 옆벽 게시판
  plane(0.9, 0.28, basic(sign(['↖ 사랑홀'], P.steelDark, P.white, 360, 112)), SHAFT.x1 - 0.02, LEVEL.M + 2.1, 6.4, -Math.PI / 2)
  plane(0.5, 0.6, basic(sign(['1', 'B1 ↑'], P.hpWall, P.dark, 200, 240)), -2.4, LEVEL.B + 2.2, SHAFT.z0 + 0.03)
  // ('↗ 1층 사랑홀 로비' 안내판은 B1 로비 쪽 바깥 벽, 입구 위로 옮겼다 — 원형커피숍 계단 사인과 같은 갈색 · foyer/build.ts)
  // 비상구 등 (초록)
  for (const y of [LEVEL.E, LEVEL.M]) box(0.36, 0.14, 0.04, M(P.exitGreen, { emissive: hex(P.exitGreen), emissiveIntensity: 0.6 }), 1.9, y + 0.45, SHAFT.z1 - 0.03)

  // ===== 1F 문간 (→ 1층 사랑홀 로비 남쪽 계단실): 나무 틀 + 초록 비상구 표시, 너머로 로비 계단 몇 단과 따뜻한 빛 =====
  {
    const o = OPENINGS.T, ocx = (o.x0 + o.x1) / 2, ow = o.x1 - o.x0, z = SHAFT.z1
    for (const x of [o.x0, o.x1]) box(0.1, o.h, 0.2, frameM, x, o.y + o.h / 2, z)
    box(ow + 0.2, 0.1, 0.2, frameM, ocx, o.y + o.h + 0.05, z)
    box(0.5, 0.2, 0.04, M(P.exitGreen, { emissive: hex(P.exitGreen), emissiveIntensity: 0.6 }), ocx, o.y + o.h + 0.3, z - 0.04)
    plane(1.8, 0.42, basic(sign(['1층 사랑홀 로비'], P.dark, P.light, 640, 150)), ocx, o.y + o.h + 0.72, z - 0.04, Math.PI)
    if (!opts.peek) {
      // 문간 너머 = 1층 사랑홀 로비 (계단 없이 같은 높이): 로비와 같은 대리석 마름모 바닥 · 나무 판 벽 · 크림 천장 · 등 · 게시판 · 주보 꽂이
      LT = makeLobbyTextures()
      const VW = 10, VD = 7, VH = 4.4, vx = ocx, vz0 = z + 0.05
      const rep = (t: THREE.Texture, rx: number, ry: number) => {
        const c = t.clone()
        c.wrapS = c.wrapT = THREE.RepeatWrapping
        c.repeat.set(rx, ry)
        c.needsUpdate = true
        own.push(c)
        return c
      }
      const litM = (map: THREE.Texture, k = 0.18, rough = 0.5) => {
        const m = new THREE.MeshStandardMaterial({ map, roughness: rough, emissive: hex(P.white), emissiveMap: map, emissiveIntensity: k })
        mats.push(m)
        return m
      }
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(VW, VD).rotateX(-Math.PI / 2), litM(rep(LT.floor, VW / FLOOR_TILE_M, VD / FLOOR_TILE_M), 0.2, 0.32))
      fl.position.set(vx, o.y + 0.005, vz0 + VD / 2)
      S.add(fl)
      box(VW, 0.05, VD, M(P.cream, { roughness: 0.9, emissive: hex(P.cream), emissiveIntensity: 0.35 }), vx, o.y + VH, vz0 + VD / 2)
      const lamp = new THREE.MeshBasicMaterial({ color: hex(P.light) })
      mats.push(lamp)
      for (let x = vx - VW / 2 + 1.5; x < vx + VW / 2; x += 2.5) for (const zz of [vz0 + 1.5, vz0 + 4]) {
        const c = new THREE.Mesh(new THREE.CircleGeometry(0.12, 16).rotateX(Math.PI / 2), lamp)
        c.position.set(x, o.y + VH - 0.03, zz)
        S.add(c)
      }
      // 나무 판 벽 (안쪽 벽 · 양옆) + 검은 걸레받이
      plane(VW, VH, litM(rep(LT.panel, VW / 1.2, 1), 0.15, 0.6), vx, o.y + VH / 2, vz0 + VD, Math.PI)
      for (const s of [-1, 1]) plane(VD, VH, litM(rep(LT.panel, VD / 1.2, 1), 0.15, 0.6), vx + (s * VW) / 2, o.y + VH / 2, vz0 + VD / 2, -s * Math.PI / 2)
      box(VW, 0.1, 0.03, base, vx, o.y + 0.05, vz0 + VD - 0.015)
      // 바깥 벽 안쪽 면 (문간 양옆, 로비 쪽에서 본 계단실 벽): 나무 판
      for (const s of [-1, 1]) {
        const w = VW / 2 - ow / 2
        plane(w, VH, litM(rep(LT.panel, w / 1.2, 1), 0.15, 0.6), vx + s * (ow / 2 + w / 2), o.y + VH / 2, vz0 + 0.01)
      }
      plane(ow, VH - o.h, litM(rep(LT.panel, ow / 1.2, 1), 0.15, 0.6), vx, o.y + (o.h + VH) / 2, vz0 + 0.01)
      // 안쪽 벽: 게시판 · 주보 꽂이 두 개 (사진 속 1층 로비)
      plane(1.8, 1.2, litM(LT.bulletin, 0.3), vx - 2.2, o.y + 1.6, vz0 + VD - 0.03, Math.PI)
      for (const dx of [1.6, 2.4]) {
        box(0.7, 1.4, 0.3, M(P.woodLight, { roughness: 0.6 }), vx + dx, o.y + 0.7, vz0 + VD - 0.2)
        plane(0.62, 1.3, litM(LT.brochures, 0.25), vx + dx, o.y + 0.75, vz0 + VD - 0.36, Math.PI)
      }
    }
  }

  // ===== B1 입구 너머 = 진짜 로비 남쪽 복도 (같은 치수 · 재질, 180° 돌려 붙인 자리) — peek 일 때는 로비가 직접 보인다 =====
  if (!opts.peek) {
    FT = makeFoyerTextures()
    const o = OPENINGS.B1, ocx = (o.x0 + o.x1) / 2, ow = o.x1 - o.x0, z = SHAFT.z1
    // 로비 x → 이 방 x (180° 돌림): 로비 서쪽 벽 -24 → 8 · 화평홀 덩어리 동쪽 끝 -4 → -12 · 화평홀 남쪽 면(로비 z 13) → 17.8
    const here = (fx: number, fz: number) => toFoyer(fx, fz) // 같은 식이 거꾸로도 성립 (180° 돌림은 제 역)
    const [XA] = here(-24, 0), [XB] = here(-4, 0), [, ZB] = here(0, 13)
    const X0 = Math.min(XA, XB), X1 = Math.max(XA, XB)
    const H = 5, D = ZB - z
    const tile = (t: THREE.Texture, w: number, h: number, mw: number, mh: number) => {
      const c = t.clone()
      c.wrapS = c.wrapT = THREE.RepeatWrapping
      c.repeat.set(w / mw, h / mh)
      c.needsUpdate = true
      own.push(c)
      return c
    }
    const lit = (map: THREE.Texture, k = 0.12) => {
      const m = new THREE.MeshStandardMaterial({ map, roughness: 0.7, emissive: hex(P.white), emissiveMap: map, emissiveIntensity: k })
      mats.push(m)
      return m
    }
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, D).rotateX(-Math.PI / 2), lit(tile(FT.carpet, X1 - X0, D, CARPET_M, CARPET_M)))
    fl.position.set((X0 + X1) / 2, o.y + 0.005, z + D / 2)
    S.add(fl)
    box(X1 - X0, 0.05, D, M(P.cream, { roughness: 0.95, emissive: hex(P.cream), emissiveIntensity: 0.25 }), (X0 + X1) / 2, o.y + H, z + D / 2)
    const lamp = new THREE.MeshBasicMaterial({ color: hex(P.light) })
    mats.push(lamp)
    for (let x = X0 + 1.2; x < X1; x += 2.4) for (const zz of [z + 1.2, z + 3.6, z + 6]) {
      const c = new THREE.Mesh(new THREE.CircleGeometry(0.11, 16).rotateX(Math.PI / 2), lamp)
      c.position.set(x, o.y + H - 0.03, zz)
      S.add(c)
    }
    // 화평홀 남쪽 면: 가로 나무 살 + 남쪽 나무 양문(로비 x -10.9) + 금속 글자
    plane(X1 - X0, H, lit(tile(FT.slat, X1 - X0, H, SLAT_M, SLAT_M)), (X0 + X1) / 2, o.y + H / 2, ZB, Math.PI)
    box(X1 - X0, 0.1, 0.03, base, (X0 + X1) / 2, o.y + 0.05, ZB - 0.015)
    {
      const [dx] = here(-10.9, 0), dw = 2.3, dh = 2.6
      box(dw + 0.24, dh + 0.12, 0.1, M(P.woodDeep, { roughness: 0.6 }), dx, o.y + (dh + 0.12) / 2, ZB - 0.05)
      plane(dw, dh, lit(FT.hallDoor), dx, o.y + dh / 2, ZB - 0.11, Math.PI)
      const lt = tex(768, 96, (g, Wd, Hh) => {
        g.clearRect(0, 0, Wd, Hh)
        g.fillStyle = P.letterMetal
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        g.font = `600 ${Math.floor(Hh * 0.7)}px sans-serif`
        g.shadowColor = 'rgba(0,0,0,.25)'
        g.shadowOffsetX = 2; g.shadowOffsetY = 3; g.shadowBlur = 3
        fillTextFit(g, '화평홀 / Hwapyeong Hall', Wd / 2, Hh / 2 + 2, Wd * 0.9)
      })
      const lm = new THREE.MeshBasicMaterial({ map: lt, transparent: true, depthWrite: false })
      mats.push(lm)
      plane(2.2, 0.28, lm, dx, o.y + dh + 0.42, ZB - 0.04, Math.PI)
    }
    // 옆벽 · 앞벽(로비 남벽, 입구 양옆): 노출 콘크리트
    const conc = (w: number) => lit(tile(FT.concrete, w, H, CONCRETE_M.w, CONCRETE_M.h))
    plane(D, H, conc(D), X0, o.y + H / 2, z + D / 2, Math.PI / 2)
    plane(D, H, conc(D), X1, o.y + H / 2, z + D / 2, -Math.PI / 2)
    for (const [a, b] of [[X0, o.x0], [o.x1, X1]]) plane(b - a, H, conc(b - a), (a + b) / 2, o.y + H / 2, z + 0.01)
    plane(ow, H - o.h, conc(ow), ocx, o.y + (o.h + H) / 2, z + 0.01)
    // 로비 남벽 1인 소파 (로비 쪽과 같은 자리 · 같은 모양, 화평홀 쪽을 본다)
    const sofaBody = M(P.sofaFabric, { roughness: 0.95 }), sofaCush = M(P.sofaCushion, { roughness: 0.95 })
    for (const [fx, fz] of [...[0, 1, 2, 3, 4].map((i) => [-11.5 + i * 1.8, 22 - 0.65]), ...[0, 1, 2, 3, 4].map((i) => [-11.5 + 0.9 + i * 1.8, 22 - 2.9])]) {
      const [sx, sz] = here(fx, fz)
      if (sx < X0 + 0.6 || sx > X1 - 0.6) continue
      box(1.0, 0.3, 0.95, sofaBody, sx, o.y + 0.27, sz)
      box(1.0, 0.62, 0.18, sofaBody, sx, o.y + 0.62, sz - 0.95 / 2 + 0.09)
      for (const s of [-1, 1]) box(0.14, 0.32, 0.95, sofaBody, sx + s * 0.43, o.y + 0.56, sz)
      box(0.7, 0.12, 0.69, sofaCush, sx, o.y + 0.48, sz + 0.04)
    }
    // 입구 나무 틀 (계단실 쪽)
    for (const x of [o.x0, o.x1]) box(0.12, o.h, 0.18, frameM, x, o.y + o.h / 2, z)
    box(ow + 0.24, 0.14, 0.18, frameM, ocx, o.y + o.h + 0.07, z)
  }
  // B1 입구 위 안내판 (계단실 쪽)
  plane(2.6, 0.42, basic(sign(['B1 화평홀 · 기쁨홀 로비'], P.dark, P.light, 640, 150)), 0, LEVEL.E + OPENINGS.B1.h + 0.45, SHAFT.z1 - 0.03, Math.PI)

  return {
    root: S,
    dispose() {
      S.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose() })
      mats.forEach((m) => m.dispose())
      own.forEach((t) => t.dispose())
      FT?.dispose()
      LT?.dispose()
    },
  }
}
