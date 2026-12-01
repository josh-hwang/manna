/**
 * 화평홀 옆 계단실 건축 (영상 '화평홀에서 사랑홀 가는길'): 흰 벽 · 검은 걸레받이 · 베이지 돌 바닥 · 초록 단 끝 계단 · 스테인리스 난간 ·
 * 게시판 · 'B1 ↑ 1' 표지 · 유치부 층(노란 신발장 · 흰 문 · 유치1·2·3부 노란 팻말 · 접이식 탁자) · 1F 쉼 단 '1F 사랑홀 안내' 약도.
 */
import * as THREE from 'three'
import { PALETTE as P, hex } from '../../../../palette'
import { FLIGHT_Z0, FLIGHT_Z1, FOYER_DOOR, LEVEL, LOBBY_DOOR, REGIONS, RISE, RUN, SHAFT, STEPS } from './layout'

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
      g.font = `700 ${(H / (lines.length + 0.6)) * 0.62}px sans-serif`
      g.fillText(l, W / 2, (H * (i + 0.8)) / (lines.length + 0.6))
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
    const { x0, x1, z0, z1, h } = SHAFT
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2
    plane(w, h, wall, cx, h / 2, z0)
    plane(w, h, wall, cx, h / 2, z1, Math.PI)
    plane(d, h, wall, x0, h / 2, cz, Math.PI / 2)
    plane(d, h, wall, x1, h / 2, cz, -Math.PI / 2)
    box(w, 0.1, d, under, cx, h, cz) // 천장
    box(w, 0.1, d, floorM, cx, -0.05, cz) // 맨 아래 바닥
  }

  // ===== 층 바닥판 (쉼 단 · 유치부 층 · 1F) + 바닥 둘레 검은 걸레받이 =====
  const slab = (key: 'E' | 'A' | 'M' | 'B' | 'T', y: number) => {
    const r = REGIONS[key]
    const x0 = Math.max(SHAFT.x0, r.x0 - 0.3), x1 = Math.min(SHAFT.x1, r.x1 + (key === 'E' ? 0 : 0.3))
    const z0 = Math.max(SHAFT.z0, r.z0 - 0.3), z1 = Math.min(SHAFT.z1, r.z1 + 0.3)
    if (y > 0) box(x1 - x0, 0.25, z1 - z0, floorM, (x0 + x1) / 2, y - 0.125, (z0 + z1) / 2)
    else box(x1 - x0, 0.02, z1 - z0, floorM, (x0 + x1) / 2, 0.01, (z0 + z1) / 2)
    // 걸레받이: 바깥 벽에 닿는 변만
    if (x0 <= SHAFT.x0 + 0.01) box(0.03, 0.12, z1 - z0, base, SHAFT.x0 + 0.015, y + 0.06, (z0 + z1) / 2)
    if (x1 >= SHAFT.x1 - 0.01) box(0.03, 0.12, z1 - z0, base, SHAFT.x1 - 0.015, y + 0.06, (z0 + z1) / 2)
    if (z0 <= SHAFT.z0 + 0.01) box(x1 - x0, 0.12, 0.03, base, (x0 + x1) / 2, y + 0.06, SHAFT.z0 + 0.015)
    if (z1 >= SHAFT.z1 - 0.01) box(x1 - x0, 0.12, 0.03, base, (x0 + x1) / 2, y + 0.06, SHAFT.z1 - 0.015)
  }
  slab('E', LEVEL.E)
  slab('A', LEVEL.A)
  slab('M', LEVEL.M)
  slab('B', LEVEL.B)
  slab('T', LEVEL.T)

  // ===== 계단 4개: 디딤판(베이지) · 초록 단 끝 · 밑은 흰 덩어리 =====
  const flight = (key: 'F1' | 'F2' | 'F3' | 'F4', y0: number, north: boolean) => {
    const r = REGIONS[key]
    const x0 = key === 'F1' ? SHAFT.x0 : r.x0 - 0.05, x1 = key === 'F4' ? SHAFT.x1 : r.x1 + 0.05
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
  flight('F2', LEVEL.A, false)
  flight('F3', LEVEL.M, true)
  flight('F4', LEVEL.B, false)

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
  rail(0, FLIGHT_Z1, LEVEL.E, FLIGHT_Z0, LEVEL.A) // 계단 1 ↔ 2 사이
  rail(0, FLIGHT_Z0, LEVEL.A, FLIGHT_Z1, LEVEL.M)
  rail(3, FLIGHT_Z0, LEVEL.A, FLIGHT_Z1, LEVEL.M) // 계단 2 ↔ 3 사이
  rail(3, FLIGHT_Z1, LEVEL.M, FLIGHT_Z0, LEVEL.B)
  rail(6, FLIGHT_Z1, LEVEL.M, FLIGHT_Z0, LEVEL.B) // 계단 3 ↔ 4 사이
  rail(6, FLIGHT_Z0, LEVEL.B, FLIGHT_Z1, LEVEL.T)
  // 층 가장자리 난간 (유치부 층 · 1F 쉼 단이 아래로 트인 쪽)
  rail(0, FLIGHT_Z1, LEVEL.M, SHAFT.z1, LEVEL.M)
  rail(6, FLIGHT_Z1, LEVEL.T, SHAFT.z1, LEVEL.T)
  rail(3, 0.05, LEVEL.B, FLIGHT_Z0, LEVEL.B)
  // 벽 손잡이 (바깥 벽 따라)
  rod(new THREE.Vector3(SHAFT.x0 + 0.06, LEVEL.E + 0.9, FLIGHT_Z1), new THREE.Vector3(SHAFT.x0 + 0.06, LEVEL.A + 0.9, FLIGHT_Z0), 0.025, steel)
  rod(new THREE.Vector3(SHAFT.x1 - 0.06, LEVEL.B + 0.9, FLIGHT_Z0), new THREE.Vector3(SHAFT.x1 - 0.06, LEVEL.T + 0.9, FLIGHT_Z1), 0.025, steel)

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
  door(FOYER_DOOR[0], LEVEL.E, SHAFT.z1 - 0.05, Math.PI, ['B1 화평홀 · 기쁨홀 로비'])
  door(LOBBY_DOOR[0], LEVEL.T, SHAFT.z1 - 0.05, Math.PI, ['1F 사랑홀 로비'])
  // B1 입구: 올라가는 길 안내 (영상: 보라색 안내판)
  plane(1.6, 0.6, basic(sign(['↑ 1F 사랑홀 · 꿈아이홀'], P.posterPurple, P.white, 640, 200)), SHAFT.x0 + 0.02, 2.0, 6.4, Math.PI / 2)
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
