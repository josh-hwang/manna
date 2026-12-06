/**
 * 화평홀 옆 계단실 건축 (영상 '화평홀에서 사랑홀 가는길'): 흰 벽 · 검은 걸레받이 · 베이지 돌 바닥 · 초록 단 끝 계단 · 스테인리스 난간 ·
 * 게시판 · 'B1 ↑ 1' 표지 · 유치부 층(노란 신발장 · 흰 문 · 유치1·2·3부 노란 팻말 · 접이식 탁자) · 1F 쉼 단 '1F 사랑홀 안내' 약도.
 */
import * as THREE from 'three'
import { PALETTE as P, hex } from '../../../../palette'
import { fillTextFit } from '../../../tex'
import { CARPET_M, CONCRETE_M, SLAT_M, makeFoyerTextures } from '../../../foyer/textures'
import { FLIGHT_Z0, FLIGHT_Z1, FLOORS, FOYER_OFFSET, HALVES, KIDS_ROOM, LEVEL, LOBBY_DOOR, OPENINGS, REGIONS, RISE, RUN, SHAFT, STEPS } from './layout'

export interface HpScene { root: THREE.Group; dispose(): void }

export function buildHpStair(): HpScene {
  const S = new THREE.Group()
  S.name = 'hpstair'
  const own: THREE.Texture[] = []
  const FT = makeFoyerTextures() // 로비와 같은 재질 (B1 입구 너머)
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
  /** 세운 판 (ry 0 = +z 를 본다) */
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
      // 긴 안내(↘ B2 JDS홀 · 충성홀 · 시온홀)는 판 폭에 맞춰 글자를 줄인다
      fillTextFit(g, l, W / 2, (H * (i + 0.8)) / (lines.length + 0.6), W * 0.9)
    })
  })
  const poster = (seed: number) => tex(512, 320, (g, W, H) => {
    g.fillStyle = P.hpWall
    g.fillRect(0, 0, W, H)
    const cols = [P.posterGreen, P.posterPurple, P.bandRed, P.lockerYellow, P.passSignBlue, P.dark]
    for (let i = 0; i < 8; i++) {
      const c = i % 4, r = Math.floor(i / 4)
      g.fillStyle = cols[(i + seed) % cols.length]
      g.fillRect(14 + c * 124, 14 + r * 152, 110, 140)
      g.fillStyle = P.white
      g.fillRect(24 + c * 124, 100 + r * 152, 90, 8)
    }
  })

  const wall = M(P.hpWall, { roughness: 0.85, side: THREE.DoubleSide })
  const floorM = M(P.hpFloor, { roughness: 0.35, metalness: 0.05 })
  const tread = M(P.hpTread, { roughness: 0.6 })
  const nose = M(P.hpNose, { roughness: 0.4 })
  const base = M(P.hpBase, { roughness: 0.5 })
  const steel = M(P.bandSteel, { metalness: 0.75, roughness: 0.28 })
  const under = M(P.hpWall, { roughness: 0.9 })

  // ===== 바깥 벽 (높은 계단실) =====
  {
    const { x0, x1, z0, z1, y0, h } = SHAFT
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, H = h - y0, cy = (h + y0) / 2
    plane(w, H, wall, cx, cy, z0)
    // 남쪽 벽: B1 · B2 입구 자리를 뚫는다 (사용자 요청: 문 없이 뚫린 입구)
    {
      const sh = new THREE.Shape()
      sh.moveTo(x0, y0)
      sh.lineTo(x1, y0)
      sh.lineTo(x1, h)
      sh.lineTo(x0, h)
      sh.closePath()
      for (const o of Object.values(OPENINGS)) {
        const hole = new THREE.Path()
        hole.moveTo(o.x0, o.y)
        hole.lineTo(o.x0, o.y + o.h)
        hole.lineTo(o.x1, o.y + o.h)
        hole.lineTo(o.x1, o.y)
        hole.closePath()
        sh.holes.push(hole)
      }
      const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), wall)
      m.position.z = z1
      S.add(m)
    }
    plane(d, H, wall, x0, cy, cz, Math.PI / 2)
    plane(d, H, wall, x1, cy, cz, -Math.PI / 2)
    box(w, 0.1, d, under, cx, h, cz) // 천장
    box(w, 0.1, d, floorM, cx, y0 - 0.05, cz) // 맨 아래 바닥 (B2)
  }

  // ===== 층 바닥(남쪽: B2 · B1 · 유치부 · 1F) · 반층 쉼 단(북쪽) — 모두 같은 자리에 위로 겹친다 + 벽 둘레 검은 걸레받이 =====
  const slab = (z0: number, z1: number, y: number, bottom: boolean) => {
    const { x0, x1 } = SHAFT
    if (!bottom) box(x1 - x0, 0.25, z1 - z0, floorM, (x0 + x1) / 2, y - 0.125, (z0 + z1) / 2)
    box(0.03, 0.12, z1 - z0, base, x0 + 0.015, y + 0.06, (z0 + z1) / 2)
    box(0.03, 0.12, z1 - z0, base, x1 - 0.015, y + 0.06, (z0 + z1) / 2)
    const zw = z0 <= SHAFT.z0 + 0.01 ? SHAFT.z0 + 0.015 : SHAFT.z1 - 0.015
    box(x1 - x0, 0.12, 0.03, base, (x0 + x1) / 2, y + 0.06, zw)
  }
  FLOORS.forEach((y, i) => slab(FLIGHT_Z1, SHAFT.z1, y, i === 0))
  HALVES.forEach((y) => slab(SHAFT.z0, FLIGHT_Z0, y, false))

  // ===== 계단 (사용자 그림: 두 줄 U자 계단이 층마다 겹친다) — 디딤판(베이지) · 초록 단 끝 · 톱니 단 밑 비스듬한 계단 판 (아래는 트여 위층 계단 밑이 보인다) =====
  /** north: 남→북으로 오른다 */
  const slabFlight = (x0: number, x1: number, y0: number, north: boolean) => {
    const w = x1 - x0, cx = (x0 + x1) / 2
    for (let i = 0; i < STEPS; i++) {
      const top = y0 + (i + 1) * RISE
      const zc = north ? FLIGHT_Z1 - RUN * (i + 0.5) : FLIGHT_Z0 + RUN * (i + 0.5)
      const h = RISE + 0.16 // 단 하나만큼 (아래는 계단 판)
      box(w, h, RUN + 0.01, under, cx, top - h / 2, zc)
      box(w, 0.02, RUN, tread, cx, top + 0.01, zc)
      const edge = north ? zc + RUN / 2 - 0.03 : zc - RUN / 2 + 0.03
      box(w, 0.025, 0.06, nose, cx, top + 0.015, edge)
    }
    // 비스듬한 계단 판 (단들 밑을 잇는다)
    const zs = north ? FLIGHT_Z1 : FLIGHT_Z0, ze = north ? FLIGHT_Z0 : FLIGHT_Z1
    const v = new THREE.Vector3(0, STEPS * RISE, ze - zs)
    const sl = new THREE.Mesh(new THREE.BoxGeometry(w, 0.18, v.length()), under)
    sl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), v.normalize())
    sl.position.set(cx, y0 + (STEPS * RISE) / 2 - 0.2, (zs + ze) / 2)
    S.add(sl)
  }
  const W = REGIONS.W, E = REGIONS.E
  // 동 줄(층에서 보면 오른편): 층 바닥(B2 · B1 · 유치부)에서 북쪽으로 반층 쉼 단까지 / 서 줄: 반층 쉼 단에서 남쪽으로 위층 바닥까지
  for (const f of [LEVEL.D, LEVEL.E, LEVEL.M]) slabFlight(E.x0 - 0.05, SHAFT.x1, f, true)
  for (const hh of HALVES) slabFlight(SHAFT.x0, W.x1 + 0.05, hh, false)

  // ===== 스테인리스 난간: 두 줄 사이 틈(x 0)을 따라 계단 기울기대로 + 세로살 · 벽 손잡이 =====
  const rail = (x: number, za: number, ya: number, zb: number, yb: number) => {
    rod(new THREE.Vector3(x, ya + 0.95, za), new THREE.Vector3(x, yb + 0.95, zb), 0.03, steel)
    rod(new THREE.Vector3(x, ya + 0.5, za), new THREE.Vector3(x, yb + 0.5, zb), 0.015, steel)
    const n = 8
    for (let k = 0; k <= n; k++) {
      const t = k / n
      const y = ya + (yb - ya) * t, z = za + (zb - za) * t
      rod(new THREE.Vector3(x, y, z), new THREE.Vector3(x, y + 0.95, z), 0.012, steel)
    }
  }
  for (const f of [LEVEL.D, LEVEL.E, LEVEL.M]) {
    rail(0.12, FLIGHT_Z1, f, FLIGHT_Z0, f + STEPS * RISE)
    rod(new THREE.Vector3(SHAFT.x1 - 0.06, f + 0.9, FLIGHT_Z1), new THREE.Vector3(SHAFT.x1 - 0.06, f + STEPS * RISE + 0.9, FLIGHT_Z0), 0.025, steel)
  }
  for (const hh of HALVES) {
    rail(-0.12, FLIGHT_Z0, hh, FLIGHT_Z1, hh + STEPS * RISE)
    rod(new THREE.Vector3(SHAFT.x0 + 0.06, hh + 0.9, FLIGHT_Z0), new THREE.Vector3(SHAFT.x0 + 0.06, hh + STEPS * RISE + 0.9, FLIGHT_Z1), 0.025, steel)
  }
  // 맨 위(1F) 바닥 가장자리: 아래로 트인 계단 쪽 난간
  { const y = LEVEL.T, z = FLIGHT_Z1 - 0.05
    rod(new THREE.Vector3(0.12, y + 0.95, z), new THREE.Vector3(SHAFT.x1 - 0.1, y + 0.95, z), 0.03, steel)
    for (let x = 0.12; x < SHAFT.x1; x += 0.35) rod(new THREE.Vector3(x, y, z), new THREE.Vector3(x, y + 0.95, z), 0.012, steel) }

  // ===== 문 · 표지 · 게시판 =====
  const doorM = M(P.hpWall, { roughness: 0.6 })
  const frameM = M(P.woodLight, { roughness: 0.6 })
  const door = (x: number, y: number, z: number, ry: number, label: string[]) => {
    const g = new THREE.Group()
    g.position.set(x, y, z)
    g.rotation.y = ry
    S.add(g)
    const f = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.3, 0.08), frameM)
    f.position.y = 1.15
    g.add(f)
    const d = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.15), doorM)
    d.position.set(0, 1.08, 0.05)
    g.add(d)
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.7), M(P.skylight, { roughness: 0.1 }))
    win.position.set(0.25, 1.45, 0.06)
    g.add(win)
    const s = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.42), basic(sign(label, P.posterPurple, P.white, 640, 150)))
    s.position.set(0, 2.62, 0.06)
    g.add(s)
  }
  door(LOBBY_DOOR[0], LEVEL.T, SHAFT.z1 - 0.05, Math.PI, ['1F 사랑홀 로비'])
  // 뚫린 입구 (B1 로비 · B2 로비): 나무 틀 + 너머로 짧은 통로와 그 끝 로비 벽, 위에 보라색 안내판 하나씩
  // 너머는 짧은 벽 두께 통로 → 가로로 긴 로비 복도 (밝은 천장 등 · 벽 · 문들) 가 보인다 (사용자 요청: 벽 뚫어 내부가 보이게)
  const opening = (o: { x0: number; x1: number; y: number; h: number }, label: string, look: { floor: string; wall: string; back: string; doors: [number, string][]; slats?: boolean; double?: boolean }) => {
    const ow = o.x1 - o.x0, ocx = (o.x0 + o.x1) / 2, z = SHAFT.z1, t = 0.6, d = 4.2, H = 3.2, X0 = ocx - 6, X1 = ocx + 6
    for (const x of [o.x0, o.x1]) box(0.12, o.h, 0.18, frameM, x, o.y + o.h / 2, z)
    box(ow + 0.24, 0.14, 0.18, frameM, ocx, o.y + o.h + 0.07, z)
    // 벽 두께 통로
    box(ow, 0.02, t, M(look.floor, { roughness: 0.6 }), ocx, o.y + 0.01, z + t / 2)
    for (const x of [o.x0, o.x1]) plane(t, o.h, wall, x, o.y + o.h / 2, z + t / 2, x === o.x0 ? Math.PI / 2 : -Math.PI / 2)
    box(ow, 0.05, t, under, ocx, o.y + o.h, z + t / 2)
    // 가로 복도: 바닥 · 천장(밝은 등 판) · 뒷벽 · 양끝 벽 · 앞벽(계단실 쪽, 입구 양옆)
    const cz = z + t + d / 2
    box(X1 - X0, 0.02, d, M(look.floor, { roughness: 0.5 }), ocx, o.y + 0.01, cz)
    box(X1 - X0, 0.05, d, M(P.white, { roughness: 0.9 }), ocx, o.y + H, cz)
    const lamp = new THREE.MeshBasicMaterial({ color: hex(P.white) })
    mats.push(lamp)
    for (let x = X0 + 1.5; x < X1; x += 3) box(1.2, 0.02, 0.6, lamp, x, o.y + H - 0.04, cz)
    const wallC = M(look.wall, { roughness: 0.85, emissive: hex(look.wall), emissiveIntensity: 0.35 })
    // 뒷벽: B1 은 화평홀 덩어리 북쪽 면 (가로 나무 띠, 로비에서 보이는 그대로)
    const backMat = look.slats
      ? (() => {
          const tx = tex(256, 256, (g, W, Hh) => {
            for (let i = 0; i < 32; i++) {
              g.fillStyle = i % 2 ? P.woodLight : P.woodDeep
              g.fillRect(0, (i * Hh) / 32, W, Hh / 32 - (i % 2 ? 0 : 2))
            }
          })
          tx.wrapS = tx.wrapT = THREE.RepeatWrapping
          tx.repeat.set((X1 - X0) / 3, H / 3)
          const m = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.6, emissive: hex(P.woodDeep), emissiveIntensity: 0.15 })
          mats.push(m)
          return m
        })()
      : M(look.back, { roughness: 0.85, emissive: hex(look.back), emissiveIntensity: 0.35 })
    plane(X1 - X0, H, backMat, ocx, o.y + H / 2, z + t + d, Math.PI)
    for (const [x, ry] of [[X0, Math.PI / 2], [X1, -Math.PI / 2]] as const) plane(d, H, wallC, x, o.y + H / 2, cz, ry)
    for (const [a, b] of [[X0, o.x0], [o.x1, X1]]) plane(b - a, H, wallC, (a + b) / 2, o.y + H / 2, z + t + 0.01)
    box(X1 - X0, 0.1, 0.03, M(P.hpBase), ocx, o.y + 0.05, z + t + d - 0.02)
    // 뒷벽 문 + 금속 글자
    for (const [dx, name] of look.doors) {
      const fx = ocx + dx, fz = z + t + d - 0.04
      const dw = look.double ? 2.0 : 1.1
      box(dw + 0.2, 2.3, 0.06, frameM, fx, o.y + 1.15, fz)
      plane(dw, 2.15, M(P.woodLight, { roughness: 0.5 }), fx, o.y + 1.08, fz - 0.035, Math.PI)
      if (look.double) box(0.03, 2.15, 0.02, M(P.woodDeep), fx, o.y + 1.08, fz - 0.05)
      plane(Math.max(1.6, name.length * 0.16), 0.34, basic(sign([name], look.slats ? P.woodLight : look.back, P.dark, 640, 100)), fx, o.y + 2.65, fz - 0.03, Math.PI)
    }
    const s = plane(Math.min(ow, 3.2), 0.42, basic(sign([label], P.posterPurple, P.white, 640, 150)), ocx, o.y + o.h + 0.45, z - 0.03, Math.PI)
    s.name = `opening-${label}`
  }
  // B1 입구 너머 = 진짜 로비 북쪽 복도를 같은 치수 · 같은 재질로 (사용자 요청: 로비에서 보이는 화평홀처럼, 문을 지날 때 끊기지 않게)
  // 로비 좌표 = 계단실 좌표 + FOYER_OFFSET: 북쪽 벽(z 8.8) → 화평홀 북쪽 면(로비 z -13 → 여기 z 17.8), 천장 5m, 화평홀 나무 양문(로비 x -10.9 → 여기 3.6)
  {
    const o = OPENINGS.B1, ocx = (o.x0 + o.x1) / 2, ow = o.x1 - o.x0, z = SHAFT.z1
    const toHere = (fx: number, fz: number): [number, number] => [fx - FOYER_OFFSET.x, fz - FOYER_OFFSET.z]
    const [X0] = toHere(-24, 0), [X1] = toHere(-4, 0), [, ZB] = toHere(0, -13) // 로비 서쪽 벽 · 화평홀 덩어리 동쪽 끝 · 화평홀 북쪽 면
    const H = 5, D = ZB - z
    const tile = (t: THREE.Texture, w: number, h: number, mw: number, mh: number) => {
      const c = t.clone()
      c.wrapS = c.wrapT = THREE.RepeatWrapping
      c.repeat.set(w / mw, h / mh)
      c.needsUpdate = true
      own.push(c)
      return c
    }
    const lit = (map: THREE.Texture, k = 0.18) => {
      const m = new THREE.MeshStandardMaterial({ map, roughness: 0.7, emissive: hex(P.white), emissiveMap: map, emissiveIntensity: k })
      mats.push(m)
      return m
    }
    // 바닥: 로비 회색 카펫
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, D).rotateX(-Math.PI / 2), lit(tile(FT.carpet, X1 - X0, D, CARPET_M, CARPET_M), 0.12))
    fl.position.set((X0 + X1) / 2, o.y + 0.005, z + D / 2)
    S.add(fl)
    // 천장 (5m) + 매입등 — 바로 위층 유치부 교실 자리(계단실 폭 · 남쪽 벽에서 KIDS_ROOM.d)만 교실 바닥 밑면으로 조금 낮다
    const ceilM = M(P.cream, { roughness: 0.95, emissive: hex(P.cream), emissiveIntensity: 0.25 })
    const kz1 = z + KIDS_ROOM.d
    box(X1 - X0, 0.05, ZB - kz1, ceilM, (X0 + X1) / 2, o.y + H, (kz1 + ZB) / 2)
    for (const [a, b] of [[X0, KIDS_ROOM.x0], [KIDS_ROOM.x1, X1]]) box(b - a, 0.05, kz1 - z, ceilM, (a + b) / 2, o.y + H, (z + kz1) / 2)
    box(KIDS_ROOM.x1 - KIDS_ROOM.x0, 0.05, kz1 - z, ceilM, 0, LEVEL.M - 0.32, (z + kz1) / 2)
    for (const x of [KIDS_ROOM.x0, KIDS_ROOM.x1]) box(0.05, o.y + H - (LEVEL.M - 0.32), kz1 - z, ceilM, x, (o.y + H + LEVEL.M - 0.32) / 2, (z + kz1) / 2)
    box(KIDS_ROOM.x1 - KIDS_ROOM.x0, o.y + H - (LEVEL.M - 0.32), 0.05, ceilM, 0, (o.y + H + LEVEL.M - 0.32) / 2, kz1)
    const lamp = new THREE.MeshBasicMaterial({ color: hex(P.light) })
    mats.push(lamp)
    for (let x = X0 + 1.2; x < X1; x += 2.4) for (const zz of [z + 1.2, z + 3.6, z + 6]) {
      const c = new THREE.Mesh(new THREE.CircleGeometry(0.11, 16).rotateX(Math.PI / 2), lamp)
      c.position.set(x, o.y + H - 0.03, zz)
      S.add(c)
    }
    // 뒷벽: 화평홀 북쪽 면 — 가로 나무 살 (로비와 같은 무늬 · 1.2m 마다)
    plane(X1 - X0, H, lit(tile(FT.slat, X1 - X0, H, SLAT_M, SLAT_M), 0.12), (X0 + X1) / 2, o.y + H / 2, ZB, Math.PI)
    box(X1 - X0, 0.1, 0.03, M(P.hpBase), (X0 + X1) / 2, o.y + 0.05, ZB - 0.015)
    // 화평홀 북쪽 나무 양문 (로비와 같은 문 · 틀 · 금속 글자)
    {
      const [dx] = toHere(-10.9, 0), dw = 2.3, dh = 2.6
      box(dw + 0.24, dh + 0.12, 0.1, M(P.woodDeep, { roughness: 0.6 }), dx, o.y + (dh + 0.12) / 2, ZB - 0.05)
      plane(dw, dh, lit(FT.hallDoor, 0.12), dx, o.y + dh / 2, ZB - 0.11, Math.PI)
      // 문 위 금속 글자 (로비와 같은 색 · 굵기 · 살짝 뜬 그림자)
      const lt = tex(768, 96, (g, W, Hh) => {
        g.clearRect(0, 0, W, Hh)
        g.fillStyle = P.letterMetal
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        g.font = `600 ${Math.floor(Hh * 0.7)}px sans-serif`
        g.shadowColor = 'rgba(0,0,0,.25)'
        g.shadowOffsetX = 2
        g.shadowOffsetY = 3
        g.shadowBlur = 3
        fillTextFit(g, '화평홀 / Hwapyeong Hall', W / 2, Hh / 2 + 2, W * 0.9)
      })
      const lm = new THREE.MeshBasicMaterial({ map: lt, transparent: true, depthWrite: false })
      mats.push(lm)
      plane(2.2, 0.28, lm, dx, o.y + dh + 0.42, ZB - 0.04, Math.PI)
    }
    // 옆벽 · 계단실 쪽 앞벽(로비 북쪽 벽, 입구 양옆): 로비 노출 콘크리트
    const conc = (w: number) => lit(tile(FT.concrete, w, H, CONCRETE_M.w, CONCRETE_M.h), 0.12)
    plane(D, H, conc(D), X0, o.y + H / 2, z + D / 2, Math.PI / 2)
    plane(D, H, conc(D), X1, o.y + H / 2, z + D / 2, -Math.PI / 2)
    for (const [a, b] of [[X0, o.x0], [o.x1, X1]]) plane(b - a, H, conc(b - a), (a + b) / 2, o.y + H / 2, z + 0.01)
    plane(ow, H - o.h, conc(ow), ocx, o.y + (o.h + H) / 2, z + 0.01)
    // 입구 나무 틀 + 위 보라색 안내판 (계단실 쪽)
    for (const x of [o.x0, o.x1]) box(0.12, o.h, 0.18, frameM, x, o.y + o.h / 2, z)
    box(ow + 0.24, 0.14, 0.18, frameM, ocx, o.y + o.h + 0.07, z)
    plane(3.2, 0.42, basic(sign(['B1 화평홀 · 기쁨홀 로비'], P.posterPurple, P.white, 640, 150)), ocx, o.y + o.h + 0.45, z - 0.03, Math.PI).name = 'opening-B1 화평홀 · 기쁨홀 로비'
  }
  opening(OPENINGS.B2, 'B2 시온홀 · 충성홀 · JDS홀', { floor: P.graniteLight, wall: P.hpWall, back: P.hpWall, doors: [[-3.6, '시온홀'], [0, '충성홀'], [3.6, 'JDS홀']] })
  // 반층 쉼 단 북쪽 벽 게시판 (포스터 액자) + 층 표지
  HALVES.forEach((hh, i) => plane(2.4, 1.5, basic(poster(i)), 0, hh + 1.7, SHAFT.z0 + 0.02))
  plane(0.5, 0.6, basic(sign(['B2', '↓'], P.hpWall, P.dark, 200, 240)), 2.4, LEVEL.C + 2.2, SHAFT.z0 + 0.03)
  plane(0.5, 0.6, basic(sign(['1', 'B1 ↑'], P.hpWall, P.dark, 200, 240)), -2.4, LEVEL.B + 2.2, SHAFT.z0 + 0.03)
  // B1 바닥: 오르는 길(오른편 동 줄) · 내려가는 길(왼편 서 줄) 안내 (보라색 안내판), 각 계단 첫 단 위에 매달림
  plane(2.2, 0.5, basic(sign(['↗ 1F 꿈아이홀 · 사랑홀'], P.posterPurple, P.white, 640, 180)), (E.x0 + E.x1) / 2, LEVEL.E + 2.6, FLIGHT_Z1 + 0.1)
  plane(2.2, 0.5, basic(sign(['↙ B2 JDS홀 · 충성홀 · 시온홀'], P.posterPurple, P.white, 640, 180)), (W.x0 + W.x1) / 2, LEVEL.E + 2.6, FLIGHT_Z1 + 0.1)
  // 1F 쉼 단: '1F 사랑홀 안내' 약도 + 초록 안내판
  plane(1.2, 1.5, basic(sign(['1F 사랑홀 안내', '', '꿈아이홀 ↗', '사랑홀 로비 →'], P.hpWall, P.posterPurple, 320, 400)), SHAFT.x1 - 0.02, LEVEL.T + 1.6, 7.0, -Math.PI / 2)
  plane(1.0, 1.6, basic(sign(['교회 소식', '', '· 예배 안내', '· 새가족 환영'], P.posterGreen, P.white, 260, 420)), SHAFT.x0 + 0.02, LEVEL.T + 1.6, 7.0, Math.PI / 2)

  // ===== 유치부 층 (남쪽 바닥): 노란 신발장 · 흰 신발 선반 · 흰 문 '유치부' + 유치1·2·3부 노란 팻말 =====
  {
    const y = LEVEL.M
    const yellow = M(P.lockerYellow, { roughness: 0.5 })
    for (let i = 0; i < 3; i++) box(0.6, 1.8, 0.45, yellow, -2.4 + i * 0.62, y + 0.9, SHAFT.z1 - 0.25)
    box(1.0, 0.9, 0.4, M(P.white, { roughness: 0.6 }), -0.2, y + 0.45, SHAFT.z1 - 0.22)
    // '유치부' 문 자리는 뚫려 있고 (사용자 요청) 너머로 유치부 교실이 보인다
    {
      const o = OPENINGS.KIDS, ocx = (o.x0 + o.x1) / 2, ow = o.x1 - o.x0, wz = SHAFT.z1
      for (const x of [o.x0, o.x1]) box(0.1, o.h, 0.2, frameM, x, y + o.h / 2, wz)
      box(ow + 0.2, 0.1, 0.2, frameM, ocx, y + o.h + 0.05, wz)
      const s = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.42), basic(sign(['유치부'], P.posterPurple, P.white, 640, 150)))
      s.position.set(ocx, y + o.h + 0.42, wz - 0.06)
      s.rotation.y = Math.PI
      S.add(s)
      const K = KIDS_ROOM, kz0 = wz, kz1 = wz + K.d, kcx = (K.x0 + K.x1) / 2, kw = K.x1 - K.x0
      const glow = (c: string, k = 0.3) => M(c, { roughness: 0.85, emissive: hex(c), emissiveIntensity: k })
      // 바닥: 알록달록 퍼즐 매트
      const mat = tex(256, 256, (g) => {
        const cols = [P.kidsYellow, P.kidsSky, P.kidsGreen, P.kidsCoral, P.kidsOrange, P.kidsBlue]
        for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
          g.fillStyle = cols[(i * 3 + j * 5) % cols.length]
          g.fillRect(i * 64, j * 64, 64, 64)
          g.fillStyle = 'rgba(255,255,255,.35)'
          g.beginPath(); g.arc(i * 64 + 32, j * 64, 9, 0, Math.PI); g.fill()
        }
      })
      mat.wrapS = mat.wrapT = THREE.RepeatWrapping
      mat.repeat.set(kw / 1.6, K.d / 1.6)
      const matM = new THREE.MeshStandardMaterial({ map: mat, roughness: 0.9, emissive: hex(P.white), emissiveMap: mat, emissiveIntensity: 0.15 })
      mats.push(matM)
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(kw, K.d).rotateX(-Math.PI / 2), matM)
      fl.position.set(kcx, y + 0.01, (kz0 + kz1) / 2)
      S.add(fl)
      box(kw, 0.3, K.d, M(P.hpWall), kcx, y - 0.15, (kz0 + kz1) / 2) // 바닥 판
      // 벽: 하늘색 · 노란 띠 · 천장
      plane(kw, K.h, glow(P.kidsBlue), kcx, y + K.h / 2, kz1, Math.PI)
      plane(K.d, K.h, glow(P.kidsBlue), K.x0, y + K.h / 2, (kz0 + kz1) / 2, Math.PI / 2)
      plane(K.d, K.h, glow(P.kidsBlue), K.x1, y + K.h / 2, (kz0 + kz1) / 2, -Math.PI / 2)
      box(kw, 0.18, 0.02, glow(P.kidsYellow, 0.4), kcx, y + 1.0, kz1 - 0.02)
      box(kw, 0.05, K.d, glow(P.white, 0.4), kcx, y + K.h, (kz0 + kz1) / 2)
      // 뒷벽 무지개 그림 + 십자가
      const rb = tex(512, 256, (g, W, H) => {
        g.clearRect(0, 0, W, H)
        ;[P.kidsCoral, P.kidsOrange, P.kidsYellow, P.kidsGreen, P.kidsSky].forEach((c, i) => {
          g.strokeStyle = c
          g.lineWidth = 22
          g.beginPath(); g.arc(W / 2, H, H * 0.9 - i * 22, Math.PI, 0); g.stroke()
        })
        g.fillStyle = P.white
        for (const [cx, r] of [[W * 0.18, 34], [W * 0.82, 34]] as const) { g.beginPath(); g.arc(cx, H - 20, r, 0, Math.PI * 2); g.fill() }
      })
      const rbM = new THREE.MeshBasicMaterial({ map: rb, transparent: true })
      mats.push(rbM)
      plane(2.4, 1.2, rbM, ocx - 1.4, y + 1.9, kz1 - 0.03, Math.PI)
      box(0.08, 0.5, 0.03, glow(P.woodLight, 0.3), ocx + 1.0, y + 2.1, kz1 - 0.03)
      box(0.3, 0.08, 0.03, glow(P.woodLight, 0.3), ocx + 1.0, y + 2.2, kz1 - 0.03)
      // 낮은 둥근 탁자 + 작은 의자들
      const tx = ocx - 0.2, tz = kz0 + 1.9
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.04, 24), glow(P.white, 0.2))
      top.position.set(tx, y + 0.5, tz)
      S.add(top)
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.48, 10), glow(P.kidsOrange, 0.3))
      leg.position.set(tx, y + 0.24, tz)
      S.add(leg)
      ;[P.kidsCoral, P.kidsGreen, P.kidsYellow, P.kidsSky].forEach((c, i) => {
        const a = (i * Math.PI) / 2 + 0.4
        const cx = tx + Math.cos(a) * 0.85, cz = tz + Math.sin(a) * 0.85
        box(0.3, 0.04, 0.3, glow(c, 0.3), cx, y + 0.3, cz)
        for (const [dx, dz] of [[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]]) box(0.03, 0.3, 0.03, glow(c, 0.3), cx + dx, y + 0.15, cz + dz)
      })
      // 장난감 선반 (옆벽) + 알록달록 상자
      box(0.35, 0.9, 1.6, glow(P.woodLight, 0.2), K.x1 - 0.2, y + 0.45, kz0 + 2.2)
      ;[P.kidsCoral, P.kidsYellow, P.kidsGreen, P.kidsSky, P.kidsOrange, P.kidsBlue].forEach((c, i) =>
        box(0.28, 0.22, 0.3, glow(c, 0.35), K.x1 - 0.22, y + 0.25 + Math.floor(i / 3) * 0.42, kz0 + 1.65 + (i % 3) * 0.5))
    }
    const kids = ['유치1부', '유치2부', '유치3부']
    kids.forEach((k, i) => plane(0.7, 0.24, basic(sign([k], P.lockerYellow, P.dark, 280, 96)), SHAFT.x1 - 0.02, y + 1.9 - i * 0.3, 7.6, -Math.PI / 2))
  }

  return {
    root: S,
    dispose() {
      S.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose() })
      mats.forEach((m) => m.dispose())
      own.forEach((t) => t.dispose())
      FT.dispose()
    },
  }
}
