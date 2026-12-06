/**
 * 화평홀 옆 계단실 건축 (영상 '화평홀에서 사랑홀 가는길'): 흰 벽 · 검은 걸레받이 · 베이지 돌 바닥 · 초록 단 끝 계단 · 스테인리스 난간 ·
 * 게시판 · 'B1 ↑ 1' 표지 · 유치부 층(노란 신발장 · 흰 문 · 유치1·2·3부 노란 팻말 · 접이식 탁자) · 1F 쉼 단 '1F 사랑홀 안내' 약도.
 */
import * as THREE from 'three'
import { PALETTE as P, hex } from '../../../../palette'
import { fillTextFit } from '../../../tex'
import { FLIGHT_Z0, FLIGHT_Z1, LEVEL, LOBBY_DOOR, OPENINGS, REGIONS, RISE, RUN, SHAFT, STEPS, WIND, WINDERS, windEnd } from './layout'

export interface HpScene { root: THREE.Group; dispose(): void }

export function buildHpStair(): HpScene {
  const S = new THREE.Group()
  S.name = 'hpstair'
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
    // 오르는 쪽(동) 밑은 B1 바닥 높이에서 막는다 + 내려가는 쪽과 사이 벽 (아래가 휑하게 보이지 않게)
    box(x1 + 2.9, 0.1, d, floorM, (x1 - 2.9) / 2, -0.05, cz)
    box(0.12, -y0, d, wall, -2.9, y0 / 2, cz)
    box(0.12, WINDERS.A.lo - 0.1, FLIGHT_Z0, wall, -2.9, (WINDERS.A.lo - 0.1) / 2, FLIGHT_Z0 / 2)
    box(0.12, -y0, z1 - FLIGHT_Z1, wall, -5.9, y0 / 2, (FLIGHT_Z1 + z1) / 2) // B1 입구 바닥 밑 (B2 쉼 단 쪽)
  }

  // ===== 층 바닥판 (쉼 단 · 유치부 층 · 1F) + 바닥 둘레 검은 걸레받이 =====
  const slab = (key: 'E' | 'A' | 'M' | 'B' | 'T' | 'C' | 'Z', y: number) => {
    const r = REGIONS[key]
    const x0 = Math.max(SHAFT.x0, r.x0 - 0.3), x1 = Math.min(SHAFT.x1, r.x1 + (key === 'E' ? 0 : 0.3))
    const z0 = Math.max(SHAFT.z0, r.z0 - 0.3), z1 = Math.min(SHAFT.z1, r.z1 + 0.3)
    if (y > LEVEL.D) box(x1 - x0, 0.25, z1 - z0, floorM, (x0 + x1) / 2, y - 0.125, (z0 + z1) / 2)
    else box(x1 - x0, 0.02, z1 - z0, floorM, (x0 + x1) / 2, 0.01, (z0 + z1) / 2)
    // 걸레받이: 바깥 벽에 닿는 변만
    if (x0 <= SHAFT.x0 + 0.01) box(0.03, 0.12, z1 - z0, base, SHAFT.x0 + 0.015, y + 0.06, (z0 + z1) / 2)
    if (x1 >= SHAFT.x1 - 0.01) box(0.03, 0.12, z1 - z0, base, SHAFT.x1 - 0.015, y + 0.06, (z0 + z1) / 2)
    if (z0 <= SHAFT.z0 + 0.01) box(x1 - x0, 0.12, 0.03, base, (x0 + x1) / 2, y + 0.06, SHAFT.z0 + 0.015)
    if (z1 >= SHAFT.z1 - 0.01) box(x1 - x0, 0.12, 0.03, base, (x0 + x1) / 2, y + 0.06, SHAFT.z1 - 0.015)
  }
  slab('E', LEVEL.E)
  slab('M', LEVEL.M)
  slab('T', LEVEL.T)
  slab('Z', LEVEL.D)

  // ===== 돌음 계단 (사용자 그림): 꺾이는 곳의 평평한 쉼 단 대신, 가운데 기둥을 중심으로 부채꼴 단 WIND 개가 반 바퀴 돈다 =====
  const winder = (w: (typeof WINDERS)[keyof typeof WINDERS], bottom: number) => {
    const r = REGIONS[w.region]
    const [px, pz] = w.pivot
    // 부채꼴이 닿는 바깥 사각형 (쉼 단 자리, 바깥 벽까지)
    const X0 = Math.max(SHAFT.x0, r.x0 - 0.3), X1 = Math.min(SHAFT.x1, r.x1 + 0.3), Z0 = SHAFT.z0
    // 각도 θ 의 방향 (들어오는 쪽 0 → 북 π/2 → 나가는 쪽 π)
    const dir = (t: number): [number, number] => [w.from * Math.cos(t), -Math.sin(t)]
    // 기둥에서 θ 방향으로 사각형 둘레(서·북·동 변)에 닿는 점
    const hit = (t: number): [number, number] => {
      const [dx, dz] = dir(t)
      let k = Infinity
      if (dx < -1e-6) k = Math.min(k, (X0 - px) / dx)
      if (dx > 1e-6) k = Math.min(k, (X1 - px) / dx)
      if (dz < -1e-6) k = Math.min(k, (Z0 - pz) / dz)
      return [px + dx * k, pz + dz * k]
    }
    // 사각형 북쪽 두 모서리의 각도 (부채꼴이 모서리를 지나면 그 점을 넣는다)
    const cornerAt = (cx: number): number => Math.atan2(pz - Z0, (cx - px) * w.from)
    const corners: [number, [number, number]][] = [[cornerAt(X0), [X0, Z0]], [cornerAt(X1), [X1, Z0]]]
    for (let k = 0; k < WIND; k++) {
      const t0 = (k * Math.PI) / WIND, t1 = ((k + 1) * Math.PI) / WIND
      const pts: [number, number][] = [[px, pz], hit(t0)]
      for (const [ct, cp] of corners.sort((a, b) => a[0] - b[0])) if (ct > t0 && ct < t1) pts.push(cp)
      pts.push(hit(t1))
      const top = w.lo + w.dir * (k + 1) * RISE
      const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)))
      const g = new THREE.ExtrudeGeometry(sh, { depth: top - bottom, bevelEnabled: false })
      g.rotateX(-Math.PI / 2).translate(0, bottom, 0)
      const m = new THREE.Mesh(g, [tread, under])
      m.name = `winder-${w.region}-${k}`
      S.add(m)
      // 단 끝 (오를 때 앞에 오는 변 = 올라가면 θ 가 작은 쪽, 내려가면 큰 쪽): 기둥에서 바깥으로 초록 띠
      const [ex, ez] = hit(w.dir > 0 ? t0 : t1)
      const len = Math.hypot(ex - px, ez - pz)
      const nb = new THREE.Mesh(new THREE.BoxGeometry(len, 0.025, 0.06), nose)
      nb.position.set((px + ex) / 2, top + 0.013, (pz + ez) / 2)
      nb.rotation.y = -Math.atan2(ez - pz, ex - px)
      S.add(nb)
    }
    // 가운데 기둥 (스테인리스 둥근 기둥, 돌음 계단 꼭대기 위로 손잡이 높이까지)
    const hi = Math.max(w.lo, windEnd(w)) + 1.0, lo = Math.min(w.lo, windEnd(w)) - 0.3
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, hi - lo, 16), steel)
    post.position.set(px, (hi + lo) / 2, pz)
    S.add(post)
  }
  winder(WINDERS.A, LEVEL.E - 0.05)
  winder(WINDERS.B, LEVEL.M - 0.3)
  winder(WINDERS.C, LEVEL.D)

  // ===== 계단 4개: 디딤판(베이지) · 초록 단 끝 · 밑은 흰 덩어리 =====
  const flight = (key: 'F1' | 'F2' | 'F3' | 'F4', y0: number, north: boolean) => {
    const r = REGIONS[key]
    const x0 = r.x0 - 0.05, x1 = key === 'F4' ? SHAFT.x1 : r.x1 + 0.05
    const w = x1 - x0, cx = (x0 + x1) / 2
    for (let i = 0; i < STEPS; i++) {
      const top = y0 + (i + 1) * RISE
      // north: 남(z 큰 쪽)에서 북으로 오른다 → i 번째 단은 FLIGHT_Z1 - RUN*(i+0.5)
      const zc = north ? FLIGHT_Z1 - RUN * (i + 0.5) : FLIGHT_Z0 + RUN * (i + 0.5)
      const h = Math.min(top - y0 + 0.35, top + 0.0001)
      box(w, h, RUN + 0.01, under, cx, top - h / 2, zc)
      box(w, 0.02, RUN, tread, cx, top + 0.01, zc)
      const edge = north ? zc + RUN / 2 - 0.03 : zc - RUN / 2 + 0.03
      box(w, 0.025, 0.06, nose, cx, top + 0.015, edge)
    }
  }
  flight('F1', LEVEL.E, true)
  flight('F2', windEnd(WINDERS.A), false)
  flight('F3', LEVEL.M, true)
  flight('F4', windEnd(WINDERS.B), false)
  // 내려가는 계단 2개: 디딤판 밑은 B2 바닥까지 흰 덩어리
  const downFlight = (key: 'D1' | 'D2', y0: number, north: boolean) => {
    const r = REGIONS[key]
    const x0 = key === 'D2' ? SHAFT.x0 : r.x0 - 0.05, x1 = r.x1 + 0.05
    const w = x1 - x0, cx = (x0 + x1) / 2
    for (let i = 0; i < STEPS; i++) {
      const top = y0 - (i + 1) * RISE
      const zc = north ? FLIGHT_Z1 - RUN * (i + 0.5) : FLIGHT_Z0 + RUN * (i + 0.5)
      const h = top - LEVEL.D + 0.01
      box(w, h, RUN + 0.01, under, cx, top - h / 2, zc)
      box(w, 0.02, RUN, tread, cx, top + 0.01, zc)
      const edge = north ? zc + RUN / 2 - 0.03 : zc - RUN / 2 + 0.03
      box(w, 0.025, 0.06, nose, cx, top + 0.015, edge)
    }
  }
  downFlight('D1', LEVEL.E, true)
  downFlight('D2', windEnd(WINDERS.C), false)

  // ===== 스테인리스 난간: 구역 사이 틈(x -0, 3, 6)을 따라 계단 기울기대로 + 세로살 =====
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
  rail(0, FLIGHT_Z1, LEVEL.E, FLIGHT_Z0, WINDERS.A.lo) // 계단 1 ↔ 2 사이
  rail(-2.9, FLIGHT_Z1, LEVEL.E, FLIGHT_Z0, WINDERS.A.lo) // 올라가는 계단 1 ↔ 내려가는 계단 1 사이 (사진: 가운데 스테인리스 난간)
  rail(-5.9, FLIGHT_Z1, LEVEL.E, FLIGHT_Z0, WINDERS.C.lo) // 내려가는 계단 1 ↔ 2 사이
  rail(-5.9, FLIGHT_Z0, windEnd(WINDERS.C), FLIGHT_Z1, LEVEL.D)
  rail(-5.9, FLIGHT_Z1, LEVEL.E, SHAFT.z1, LEVEL.E) // B1 입구 끝 (아래 B2 쉼 단)
  rail(0, FLIGHT_Z0, windEnd(WINDERS.A), FLIGHT_Z1, LEVEL.M)
  rail(3, FLIGHT_Z0, windEnd(WINDERS.A), FLIGHT_Z1, LEVEL.M) // 계단 2 ↔ 3 사이
  rail(3, FLIGHT_Z1, LEVEL.M, FLIGHT_Z0, WINDERS.B.lo)
  rail(6, FLIGHT_Z1, LEVEL.M, FLIGHT_Z0, WINDERS.B.lo) // 계단 3 ↔ 4 사이
  rail(6, FLIGHT_Z0, windEnd(WINDERS.B), FLIGHT_Z1, LEVEL.T)
  // 층 가장자리 난간 (유치부 층 · 1F 쉼 단이 아래로 트인 쪽)
  rail(0, FLIGHT_Z1, LEVEL.M, SHAFT.z1, LEVEL.M)
  rail(6, FLIGHT_Z1, LEVEL.T, SHAFT.z1, LEVEL.T)
  rail(3, 0.05, WINDERS.B.lo + RISE, FLIGHT_Z0, WINDERS.B.lo + RISE) // 돌음 계단 2 첫 단 가장자리 (아래 돌음 계단 1 쪽으로 트임)
  // 벽 손잡이 (바깥 벽 따라)
  rod(new THREE.Vector3(SHAFT.x0 + 0.06, windEnd(WINDERS.C) + 0.9, FLIGHT_Z0), new THREE.Vector3(SHAFT.x0 + 0.06, LEVEL.D + 0.9, FLIGHT_Z1), 0.025, steel) // 내려가는 계단 2 벽 손잡이
  rod(new THREE.Vector3(SHAFT.x1 - 0.06, windEnd(WINDERS.B) + 0.9, FLIGHT_Z0), new THREE.Vector3(SHAFT.x1 - 0.06, LEVEL.T + 0.9, FLIGHT_Z1), 0.025, steel)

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
  opening(OPENINGS.B1, 'B1 화평홀 · 기쁨홀 로비', { floor: P.graniteLight, wall: P.graniteLight, back: P.woodLight, slats: true, double: true, doors: [[0.8, '화평홀 / Hwapyeong Hall']] })
  opening(OPENINGS.B2, 'B2 시온홀 · 충성홀 · JDS홀', { floor: P.graniteLight, wall: P.hpWall, back: P.hpWall, doors: [[-3.6, '시온홀'], [0, '충성홀'], [3.6, 'JDS홀']] })
  // 내려가는 쪽 쉼 단 게시판 · 'B2' 층 표지
  plane(2.4, 1.5, basic(poster(1)), -6, LEVEL.C + 1.7, SHAFT.z0 + 0.02)
  plane(0.5, 0.6, basic(sign(['B2', '↓'], P.hpWall, P.dark, 200, 240)), -8.2, LEVEL.C + 2.2, SHAFT.z0 + 0.03)
  // B1 입구: 올라가는 길 안내 (영상: 보라색 안내판)
  // B1 입구: 오르는 길 · 내려가는 길 안내 (영상·사진: 보라색 안내판), 각 계단 첫 단 위에 매달림
  plane(1.8, 0.5, basic(sign(['↗ 1F 꿈아이홀 · 사랑홀'], P.posterPurple, P.white, 640, 180)), (REGIONS.F1.x0 + REGIONS.F1.x1) / 2, 2.7, FLIGHT_Z1 + 0.1)
  plane(1.8, 0.5, basic(sign(['↘ B2 JDS홀 · 충성홀 · 시온홀'], P.posterPurple, P.white, 640, 180)), (REGIONS.D1.x0 + REGIONS.D1.x1) / 2, 2.7, FLIGHT_Z1 + 0.1)
  // 쉼 단 게시판 (포스터 액자)
  plane(2.4, 1.5, basic(poster(0)), -0.5, LEVEL.A + 1.7, SHAFT.z0 + 0.02)
  plane(2.4, 1.5, basic(poster(3)), 6, LEVEL.B + 1.7, SHAFT.z0 + 0.02)
  // 'B1 ↑ 1' 층 표지
  plane(0.5, 0.6, basic(sign(['1', 'B1 ↑'], P.hpWall, P.dark, 200, 240)), 8.2, LEVEL.B + 2.2, SHAFT.z0 + 0.03)
  // 1F 쉼 단: '1F 사랑홀 안내' 약도 + 초록 안내판
  plane(1.2, 1.5, basic(sign(['1F 사랑홀 안내', '', '꿈아이홀 ↗', '사랑홀 로비 →'], P.hpWall, P.posterPurple, 320, 400)), SHAFT.x1 - 0.02, LEVEL.T + 1.6, 7.0, -Math.PI / 2)
  plane(1.0, 1.6, basic(sign(['교회 소식', '', '· 예배 안내', '· 새가족 환영'], P.posterGreen, P.white, 260, 420)), SHAFT.x1 - 0.02, LEVEL.T + 1.6, 3.2, -Math.PI / 2)

  // ===== 유치부 층: 노란 신발장 · 흰 신발 선반 · 흰 문 + 유치1·2·3부 노란 팻말 · 접이식 탁자 =====
  {
    const y = LEVEL.M
    const yellow = M(P.lockerYellow, { roughness: 0.5 })
    for (let i = 0; i < 4; i++) box(0.6, 1.8, 0.45, yellow, 0.6 + i * 0.62, y + 0.9, SHAFT.z1 - 0.25)
    box(1.6, 0.9, 0.4, M(P.white, { roughness: 0.6 }), 4.2, y + 0.45, SHAFT.z1 - 0.22)
    door(5.0, y, SHAFT.z1 - 0.05, Math.PI, ['유치부'])
    const kids = ['유치1부', '유치2부', '유치3부']
    kids.forEach((k, i) => plane(0.7, 0.24, basic(sign([k], P.lockerYellow, P.dark, 280, 96)), 5.75, y + 1.9 - i * 0.3, 7.8, -Math.PI / 2))
    box(1.4, 0.04, 0.6, M(P.white), 1.6, y + 0.74, 6.2)
    for (const sx of [-0.6, 0.6]) box(0.04, 0.74, 0.04, steel, 1.6 + sx, y + 0.37, 6.2)
    for (const cx of [1.1, 2.1]) {
      box(0.42, 0.04, 0.42, M(P.bandBlack), cx, y + 0.45, 6.75)
      box(0.42, 0.45, 0.04, M(P.bandBlack), cx, y + 0.7, 6.96)
    }
  }

  return {
    root: S,
    dispose() {
      S.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose() })
      mats.forEach((m) => m.dispose())
      own.forEach((t) => t.dispose())
    },
  }
}
