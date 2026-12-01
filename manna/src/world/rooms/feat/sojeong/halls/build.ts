/**
 * B1 온유홀 · 믿음홀 · 꿈누리홀 건축 (영상 '온유홀, 믿음홀, 꿈누리홀 내부'). 좌표는 layout.ts, 색은 palette.ts.
 */
import * as THREE from 'three'
import { PALETTE as P, hex } from '../../../../palette'
import {
  KUM, KUM_BENCH, KUM_BENCHES, MIDEUM, MIDEUM_DOOR, MIDEUM_EASEL, MIDEUM_TABLES, MIDEUM_TABLE_R, ONYU, ONYU_COLUMN, ONYU_COLUMNS,
  ONYU_DOOR, ONYU_TABLE, ONYU_TABLES, ONYU_XMAS, KUM_DOOR,
} from './layout'

export interface HallScene { root: THREE.Group; dispose(): void }
type Item = { p: [number, number, number]; ry?: number; s?: [number, number, number] }

/** 세 방이 같이 쓰는 그리기 도구 */
function kit(name: string) {
  const S = new THREE.Group()
  S.name = name
  const own: THREE.Texture[] = []
  const mats: THREE.Material[] = []
  const M = (c: string, o?: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial({ color: hex(c), roughness: 0.7, ...o })
    mats.push(m)
    return m
  }
  const tex = (w: number, h: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void, rep?: [number, number]) => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    draw(c.getContext('2d')!, w, h)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    if (rep) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping
      t.repeat.set(...rep)
    }
    own.push(t)
    return t
  }
  const TM = (t: THREE.Texture, o?: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, ...o })
    mats.push(m)
    return m
  }
  const BM = (t: THREE.Texture, o?: THREE.MeshBasicMaterialParameters) => {
    const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, ...o })
    mats.push(m)
    return m
  }
  const add = <O extends THREE.Object3D>(o: O) => (S.add(o), o)
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, ry = 0) => {
    const o = add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m))
    o.position.set(x, y, z)
    o.rotation.y = ry
    return o
  }
  const plane = (w: number, h: number, m: THREE.Material, x: number, y: number, z: number, ry = 0) => {
    const o = add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), m))
    o.position.set(x, y, z)
    o.rotation.y = ry
    return o
  }
  const flat = (w: number, d: number, m: THREE.Material, x: number, y: number, z: number, down = false) => {
    const g = new THREE.PlaneGeometry(w, d)
    g.rotateX(down ? Math.PI / 2 : -Math.PI / 2)
    const o = add(new THREE.Mesh(g, m))
    o.position.set(x, y, z)
    return o
  }
  const cyl = (rt: number, rb: number, h: number, m: THREE.Material, x: number, y: number, z: number, seg = 16) => {
    const o = add(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m))
    o.position.set(x, y, z)
    return o
  }
  const o3 = new THREE.Object3D()
  const inst = (geo: THREE.BufferGeometry, m: THREE.Material, items: Item[]) => {
    const im = new THREE.InstancedMesh(geo, m, Math.max(1, items.length))
    items.forEach(({ p, ry = 0, s = [1, 1, 1] }, i) => {
      o3.position.set(...p)
      o3.rotation.set(0, ry, 0)
      o3.scale.set(...s)
      o3.updateMatrix()
      im.setMatrixAt(i, o3.matrix)
    })
    im.count = items.length
    im.frustumCulled = false
    return add(im)
  }
  const label = (lines: string[], fg: string, bg: string | null, w = 512, h = 128, font = 'sans-serif') => tex(w, h, (g, W, H) => {
    if (bg) {
      g.fillStyle = bg
      g.fillRect(0, 0, W, H)
    } else g.clearRect(0, 0, W, H)
    g.fillStyle = fg
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    lines.forEach((l, i) => {
      g.font = `700 ${(H / (lines.length + 0.4)) * 0.62}px ${font}`
      g.fillText(l, W / 2, (H * (i + 0.7)) / (lines.length + 0.4))
    })
  })
  /** 사각 방 벽 4면 (안쪽을 본다) + 바닥 + 천장 */
  const room = (x0: number, x1: number, z0: number, z1: number, h: number, wall: THREE.Material, floor: THREE.Material, ceil: THREE.Material | null) => {
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2
    plane(w, h, wall, cx, h / 2, z0)
    plane(w, h, wall, cx, h / 2, z1, Math.PI)
    plane(d, h, wall, x0, h / 2, cz, Math.PI / 2)
    plane(d, h, wall, x1, h / 2, cz, -Math.PI / 2)
    flat(w, d, floor, cx, 0, cz)
    if (ceil) flat(w, d, ceil, cx, h, cz, true)
  }
  /** 실내 나무문 (닫힘, 좁은 세로 유리창) — 벽 안쪽 면에 */
  const door = (x: number, z: number, ry: number, color: string, w = 1.05) => {
    const g = add(new THREE.Group())
    g.position.set(x, 0, z)
    g.rotation.y = ry
    const f = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 2.3, 0.06), M(P.hallFrame, { roughness: 0.5 }))
    f.position.y = 1.15
    g.add(f)
    const d = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.2), M(color, { roughness: 0.55 }))
    d.position.set(0, 1.1, 0.035)
    g.add(d)
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.9), M(P.hallGlass, { roughness: 0.1, metalness: 0.3 }))
    win.position.set(w * 0.22, 1.35, 0.04)
    g.add(win)
    const hd = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.05), M(P.bandSteel, { metalness: 0.7, roughness: 0.3 }))
    hd.position.set(-w * 0.36, 1.0, 0.07)
    g.add(hd)
    return g
  }
  /** 접이식 의자 / 흰 플라스틱 의자 (등받이가 ry 반대쪽) */
  const chairs = (items: Item[], seat: THREE.Material, leg: THREE.Material) => {
    inst(new THREE.BoxGeometry(0.44, 0.05, 0.42), seat, items.map((c) => ({ ...c, p: [c.p[0], 0.45, c.p[2]] })))
    inst(new THREE.BoxGeometry(0.44, 0.42, 0.04), seat, items.map((c) => ({
      ...c, p: [c.p[0] - Math.sin(c.ry ?? 0) * 0.2, 0.7, c.p[2] - Math.cos(c.ry ?? 0) * 0.2],
    })))
    for (const [dx, dz] of [[-0.18, -0.17], [0.18, -0.17], [-0.18, 0.17], [0.18, 0.17]])
      inst(new THREE.BoxGeometry(0.03, 0.45, 0.03), leg, items.map((c) => {
        const r = c.ry ?? 0
        return { p: [c.p[0] + dx * Math.cos(r) + dz * Math.sin(r), 0.225, c.p[2] - dx * Math.sin(r) + dz * Math.cos(r)] }
      }))
  }
  const dispose = () => {
    S.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose() })
    mats.forEach((m) => m.dispose())
    own.forEach((t) => t.dispose())
  }
  return { S, M, TM, BM, tex, add, box, plane, flat, cyl, inst, label, room, door, chairs, dispose }
}

/** 반질한 원목 바닥 무늬 */
function woodFloor(k: ReturnType<typeof kit>, base: string, rep: [number, number]) {
  return k.tex(256, 256, (g, W, H) => {
    g.fillStyle = base
    g.fillRect(0, 0, W, H)
    for (let i = 0; i < 16; i++) {
      g.fillStyle = i % 3 === 0 ? P.hallWoodLight : i % 3 === 1 ? P.hallWood : base
      g.globalAlpha = 0.35
      g.fillRect(0, i * 16, W, 15)
      g.globalAlpha = 1
      g.fillStyle = P.hallFrame
      g.fillRect(((i * 97) % W), i * 16, 2, 16)
    }
  }, rep)
}

// ======================= 온유홀 =======================
export function buildOnyu(): HallScene {
  const k = kit('onyu')
  const { W, D, CEIL, VEST, GLASS_DOOR } = ONYU
  const x0 = -W / 2, x1 = W / 2, z0 = -8, z1 = z0 + D
  const wall = k.M(P.hallCream, { roughness: 0.85, side: THREE.DoubleSide })
  const floor = k.TM(woodFloor(k, P.hallWood, [6, 6]), { roughness: 0.25, metalness: 0.05 })
  // 흰 격자 천장 (네모 판 + 짙은 줄 + 네모 매입등)
  const grid = k.TM(k.tex(256, 256, (g, Wd, H) => {
    g.fillStyle = P.hallGrid
    g.fillRect(0, 0, Wd, H)
    g.strokeStyle = P.hallFrame
    g.lineWidth = 4
    for (let i = 0; i <= 4; i++) {
      g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, H); g.stroke()
      g.beginPath(); g.moveTo(0, i * 64); g.lineTo(Wd, i * 64); g.stroke()
    }
    g.fillStyle = P.white
    g.fillRect(72, 72, 48, 48)
    g.fillRect(200, 200, 40, 40)
  }, [W / 2.4, D / 2.4]), { roughness: 0.9, emissive: hex(P.hallGrid), emissiveIntensity: 0.15 })
  k.room(x0, x1, z0, z1, CEIL, wall, floor, grid)
  // 벽 아래 나무 띠 (영상: 기둥·벽 아래 원목)
  const wain = k.M(P.hallPanel, { roughness: 0.6 })
  for (const [w, x, z, ry] of [[W, 0, z0 + 0.02, 0], [D, x0 + 0.02, (z0 + z1) / 2, Math.PI / 2], [D, x1 - 0.02, (z0 + z1) / 2, -Math.PI / 2]] as const)
    k.plane(w, 1.0, wain, x, 0.5, z, ry)
  // 사각 기둥: 아래 1.1m 나무, 위 흰
  for (const [x, z] of ONYU_COLUMNS) {
    k.box(ONYU_COLUMN, 1.1, ONYU_COLUMN, k.M(P.hallPanel, { roughness: 0.55 }), x, 0.55, z)
    k.box(ONYU_COLUMN - 0.02, CEIL - 1.1, ONYU_COLUMN - 0.02, k.M(P.hallCream, { roughness: 0.8 }), x, 1.1 + (CEIL - 1.1) / 2, z)
  }
  // 앞방: 서쪽 나무 판 벽 · 북쪽 짙은 틀 유리 칸막이(가운데 유리 양문은 열림) · 성탄 장식 탁자
  {
    const vz = VEST.z0
    k.plane(VEST.z1 - VEST.z0, CEIL, k.M(P.hallPanel, { roughness: 0.6, side: THREE.DoubleSide }), VEST.x0, CEIL / 2, (VEST.z0 + VEST.z1) / 2, Math.PI / 2)
    const glass = k.M(P.hallGlass, { transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0.3, side: THREE.DoubleSide, depthWrite: false })
    const frame = k.M(P.hallFrame, { roughness: 0.4 })
    for (const [a, b] of [[VEST.x0, GLASS_DOOR.x0], [GLASS_DOOR.x1, VEST.x1]]) {
      k.plane(b - a, CEIL, glass, (a + b) / 2, CEIL / 2, vz)
      for (let x = a; x <= b + 0.01; x += (b - a) / 2) k.box(0.08, CEIL, 0.08, frame, x, CEIL / 2, vz)
    }
    k.box(GLASS_DOOR.x1 - GLASS_DOOR.x0, 0.1, 0.1, frame, (GLASS_DOOR.x0 + GLASS_DOOR.x1) / 2, 2.4, vz)
    k.plane(GLASS_DOOR.x1 - GLASS_DOOR.x0, CEIL - 2.4, glass, (GLASS_DOOR.x0 + GLASS_DOOR.x1) / 2, (CEIL + 2.4) / 2, vz)
    // 열린 유리 양문 (벽 쪽으로 젖혀짐)
    for (const s of [-1, 1]) {
      const gx = s < 0 ? GLASS_DOOR.x0 : GLASS_DOOR.x1
      const g = k.plane(0.9, 2.35, glass, gx - s * 0.05, 1.2, vz + 0.45, Math.PI / 2)
      g.name = 'onyu-glass-door'
    }
    // 성탄 장식 탁자: 빨간·흰 줄무늬 천 · 작은 은빛 트리 · 눈사람 · 작은 집 · 촛불
    const { x, z, w, d } = ONYU_XMAS
    const cloth = k.TM(k.tex(128, 128, (g, Wd) => {
      for (let i = 0; i < 8; i++) {
        g.fillStyle = i % 2 ? P.white : P.clothRed
        g.fillRect(0, i * 16, Wd, 16)
      }
    }), { roughness: 0.9 })
    k.box(w, 0.75, d, cloth, x, 0.375, z)
    k.cyl(0.0, 0.18, 0.55, k.M(P.bandSteel, { metalness: 0.6, roughness: 0.3 }), x, 0.75 + 0.28, z - 0.4, 12)
    k.cyl(0.12, 0.14, 0.24, k.M(P.white), x, 0.87, z + 0.35)
    k.cyl(0.08, 0.09, 0.16, k.M(P.white), x, 1.07, z + 0.35)
    k.box(0.22, 0.18, 0.22, k.M(P.clothRed), x, 0.84, z + 0.05)
    k.inst(new THREE.SphereGeometry(0.03, 6, 4), k.M(P.hallLamp, { emissive: hex(P.hallLamp), emissiveIntensity: 1 }),
      Array.from({ length: 10 }, (_, i): Item => ({ p: [x - 0.35 + (i % 2) * 0.7, 0.77, z - 0.7 + i * 0.15] })))
    // 차단봉 모아 둔 곳 (앞방 서쪽 벽 앞)
    k.inst(new THREE.CylinderGeometry(0.03, 0.03, 0.95, 8), k.M(P.bandSteel, { metalness: 0.75, roughness: 0.25 }),
      Array.from({ length: 6 }, (_, i): Item => ({ p: [VEST.x0 + 0.35 + (i % 3) * 0.25, 0.48, 8.2 - Math.floor(i / 3) * 0.3] })))
  }
  // 접이식 탁자 + 흰 의자 (북쪽 화면을 본다)
  {
    const top = k.M(P.white, { roughness: 0.5 })
    const leg = k.M(P.bandSteel, { metalness: 0.6, roughness: 0.35 })
    k.inst(new THREE.BoxGeometry(ONYU_TABLE.w, 0.04, ONYU_TABLE.d), top, ONYU_TABLES.map(([x, z]) => ({ p: [x, ONYU_TABLE.h, z] })))
    for (const [dx, dz] of [[-0.8, -0.25], [0.8, -0.25], [-0.8, 0.25], [0.8, 0.25]])
      k.inst(new THREE.BoxGeometry(0.03, ONYU_TABLE.h, 0.03), leg, ONYU_TABLES.map(([x, z]) => ({ p: [x + dx, ONYU_TABLE.h / 2, z + dz] })))
    k.chairs(ONYU_TABLES.flatMap(([x, z]) => [-0.45, 0.45].map((dx): Item => ({ p: [x + dx, 0, z + 0.65], ry: Math.PI }))), k.M(P.white, { roughness: 0.4 }), leg)
  }
  // 벽 TV 셋 (북쪽 벽 가운데 · 동서 벽) — 초록 화면 (영상)
  const tvM = k.BM(k.label(['온유홀', 'Gentleness Hall'], P.white, P.posterGreen, 512, 288))
  for (const [x, z, ry] of [[0, z0 + 0.06, 0], [x0 + 0.06, -2, Math.PI / 2], [x1 - 0.06, -2, -Math.PI / 2]] as const) {
    k.box(1.7, 1.0, 0.08, k.M(P.hallFrame), x, 2.1, z, ry)
    k.plane(1.6, 0.9, tvM, x + Math.sin(ry) * 0.05, 2.1, z + Math.cos(ry) * 0.05, ry)
  }
  // 빨간 안내판 벽 (서쪽 벽, 초록 띠)
  k.plane(2.4, 1.6, k.BM(k.label(['소년3부 주일예배', '예배 안내'], P.white, P.clothRed, 512, 340)), x0 + 0.05, 1.7, 4.2, Math.PI / 2)
  // 출입문 (남쪽 벽 안쪽)
  k.door(ONYU_DOOR[0], z1 - 0.03, Math.PI, P.hallPanel)
  return { root: k.S, dispose: k.dispose }
}

// ======================= 믿음홀 =======================
export function buildMideum(): HallScene {
  const k = kit('mideum')
  const { W, D, SPRING, RISE } = MIDEUM
  const x0 = -W / 2, x1 = W / 2, z0 = -D / 2, z1 = D / 2
  // 세로 나무 판 벽 (짙고 옅은 판이 번갈아)
  const panel = k.TM(k.tex(256, 256, (g, _W, H) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? P.hallPanel : P.hallWoodLight
      g.fillRect(i * 32, 0, 32, H)
      g.fillStyle = P.hallWood
      g.fillRect(i * 32, 0, 2, H)
    }
  }, [W / 2, 1]), { roughness: 0.6, side: THREE.DoubleSide })
  const floor = k.TM(woodFloor(k, P.hallWood, [5, 5]), { roughness: 0.22, metalness: 0.05 })
  k.room(x0, x1, z0, z1, SPRING, panel, floor, null)
  // 반원 아치 천장: 축이 남북(z), 동서로 휜다 + 나무 갈비 + 갈비 밑 따뜻한 띠 조명
  {
    const R = W / 2, sy = RISE / R
    const vault = new THREE.CylinderGeometry(R, R, D, 32, 1, true, -Math.PI / 2, Math.PI)
    vault.rotateX(-Math.PI / 2)
    const v = k.add(new THREE.Mesh(vault, k.M(P.hallWood, { roughness: 0.65, side: THREE.DoubleSide })))
    v.position.set(0, SPRING, 0)
    v.scale.set(1, sy, 1)
    const rib = k.M(P.hallWoodLight, { roughness: 0.5 })
    const glow = k.M(P.hallLamp, { emissive: hex(P.hallLamp), emissiveIntensity: 0.9 })
    for (let z = z0 + 1; z <= z1 - 0.9; z += 1.6) {
      const t = k.add(new THREE.Mesh(new THREE.TorusGeometry(R - 0.08, 0.1, 6, 32, Math.PI), rib))
      t.position.set(0, SPRING, z)
      t.scale.set(1, sy, 1)
      const g = k.add(new THREE.Mesh(new THREE.TorusGeometry(R - 0.2, 0.035, 6, 32, Math.PI), glow))
      g.position.set(0, SPRING, z + 0.13)
      g.scale.set(1, sy, 1)
    }
    // 아치 양 끝 막음 (반원)
    for (const [z, ry] of [[z0, 0], [z1, Math.PI]] as const) {
      const cap = new THREE.CircleGeometry(R, 32, 0, Math.PI)
      const c = k.add(new THREE.Mesh(cap, panel))
      c.position.set(0, SPRING, z)
      c.rotation.y = ry
      c.scale.set(1, sy, 1)
    }
    // 매입 스포트 (가운데 줄)
    k.inst(new THREE.CircleGeometry(0.1, 12).rotateX(Math.PI / 2), k.M(P.white, { emissive: hex(P.white), emissiveIntensity: 1 }),
      Array.from({ length: 7 }, (_, i): Item => ({ p: [0, SPRING + RISE - 0.02, z0 + 1 + i * 1.6] })))
  }
  // 하얀 둥근 탁자 9개 + 의자 4개씩
  {
    const top = k.M(P.white, { roughness: 0.35 })
    const leg = k.M(P.bandSteel, { metalness: 0.6, roughness: 0.3 })
    k.inst(new THREE.CylinderGeometry(MIDEUM_TABLE_R, MIDEUM_TABLE_R, 0.04, 24), top, MIDEUM_TABLES.map(([x, z]) => ({ p: [x, 0.74, z] })))
    k.inst(new THREE.CylinderGeometry(0.05, 0.05, 0.72, 8), leg, MIDEUM_TABLES.map(([x, z]) => ({ p: [x, 0.36, z] })))
    k.inst(new THREE.CylinderGeometry(0.28, 0.28, 0.03, 16), leg, MIDEUM_TABLES.map(([x, z]) => ({ p: [x, 0.015, z] })))
    k.chairs(MIDEUM_TABLES.flatMap(([x, z]) => [0, 1, 2, 3].map((i): Item => {
      const a = (i * Math.PI) / 2 + 0.4
      return { p: [x + Math.sin(a) * 0.95, 0, z + Math.cos(a) * 0.95], ry: a + Math.PI }
    })), k.M(P.hallCream, { roughness: 0.6 }), leg)
  }
  // 북쪽 벽 흰 스크린 · 화이트보드 이젤 · 검은 스피커
  k.box(3.6, 2.0, 0.05, k.M(P.white, { roughness: 0.9 }), 1.2, 2.4, z0 + 0.05)
  k.box(3.8, 0.12, 0.12, k.M(P.hallFrame), 1.2, 3.45, z0 + 0.08)
  {
    const [ex, ez] = MIDEUM_EASEL
    k.box(1.0, 0.7, 0.04, k.M(P.white, { roughness: 0.4 }), ex, 1.4, ez)
    for (const s of [-1, 1]) k.box(0.04, 1.7, 0.04, k.M(P.bandSteel, { metalness: 0.6 }), ex + s * 0.45, 0.85, ez + 0.05)
  }
  for (const s of [-1, 1]) k.box(0.4, 0.6, 0.3, k.M(P.bandBlack), s * (W / 2 - 0.4), 2.6, z0 + 0.3)
  // 출입문 + 문 위 '믿음홀 / Faith Hall'
  k.door(MIDEUM_DOOR[0], z1 - 0.03, Math.PI, P.hallPanel)
  return { root: k.S, dispose: k.dispose }
}

// ======================= 꿈누리홀 =======================
export function buildKumnuri(): HallScene {
  const k = kit('kumnuri')
  const { VEST, HALL, OPEN, CEIL, STAGE } = KUM
  // 앞방: 연하늘 물방울 벽 · 짙은 원목 바닥 · 주황 둥근 틀 코르크 게시판 · 원목 신발장
  const dots = k.TM(k.tex(128, 128, (g, W, H) => {
    g.fillStyle = P.kidsBlue
    g.fillRect(0, 0, W, H)
    g.fillStyle = P.kidsDot
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      g.beginPath(); g.arc(16 + i * 32, 16 + j * 32 + (i % 2) * 8, 3, 0, Math.PI * 2); g.fill()
    }
  }, [6, 3]), { roughness: 0.85, side: THREE.DoubleSide })
  const darkWood = k.TM(woodFloor(k, P.hallWood, [2, 2]), { roughness: 0.3 })
  {
    const { x0, x1, z0, z1 } = VEST
    const w = x1 - x0, d = z1 - z0
    k.flat(w, d, darkWood, (x0 + x1) / 2, 0.002, (z0 + z1) / 2)
    k.flat(w, d, k.M(P.white, { roughness: 0.9 }), (x0 + x1) / 2, CEIL, (z0 + z1) / 2, true)
    k.plane(d, CEIL, dots, x0, CEIL / 2, (z0 + z1) / 2, Math.PI / 2)
    k.plane(d, CEIL, dots, x1, CEIL / 2, (z0 + z1) / 2, -Math.PI / 2)
    k.plane(w, CEIL, dots, (x0 + x1) / 2, CEIL / 2, z1, Math.PI)
    // 북쪽 벽: 노란 문틀(→ 홀) 양옆 벽
    const left = OPEN.x0 - x0, right = x1 - OPEN.x1
    k.plane(left, CEIL, dots, x0 + left / 2, CEIL / 2, z0)
    k.plane(right, CEIL, dots, OPEN.x1 + right / 2, CEIL / 2, z0)
    k.plane(OPEN.x1 - OPEN.x0, CEIL - 2.3, dots, (OPEN.x0 + OPEN.x1) / 2, (CEIL + 2.3) / 2, z0)
    const yellow = k.M(P.kidsYellow, { roughness: 0.45 })
    for (const x of [OPEN.x0, OPEN.x1]) k.box(0.12, 2.35, 0.2, yellow, x, 1.17, z0)
    k.box(OPEN.x1 - OPEN.x0 + 0.24, 0.12, 0.2, yellow, (OPEN.x0 + OPEN.x1) / 2, 2.35, z0)
    // 코르크 게시판 (주황 둥근 틀)
    k.box(2.5, 1.2, 0.06, k.M(P.kidsOrange, { roughness: 0.5 }), 1.3, 1.85, z0 + 0.04)
    k.box(2.2, 0.95, 0.07, k.M(P.hallWoodLight, { roughness: 0.95 }), 1.3, 1.85, z0 + 0.05)
    // 원목 신발장 (칸칸이)
    const shelf = k.M(P.woodLight, { roughness: 0.55 })
    const cub = (cx: number, cz: number, w2: number, d2: number, ry: number) => {
      k.box(w2, 0.95, d2, shelf, cx, 0.6, cz, ry)
      for (let r = 0; r < 4; r++) k.box(w2 * 0.98, 0.02, d2 + 0.01, k.M(P.hallWood), cx, 0.2 + r * 0.24, cz, ry)
    }
    cub(1.3, 6.2, 3.2, 0.4, 0)
    cub(2.78, 7.6, 1.8, 0.45, Math.PI / 2)
    // 노란 출입문 (남쪽 벽 안쪽)
    k.door(KUM_DOOR[0], z1 - 0.03, Math.PI, P.kidsYellow)
  }
  // 긴 홀: 흰 타일 바닥 · 흰 벽 · 낮은 노란 긴 의자 줄 · 북쪽 낮은 원목 무대 · 천장 구름 장식
  {
    const { x0, x1, z0, z1 } = HALL
    const tile = k.TM(k.tex(128, 128, (g, W, H) => {
      g.fillStyle = P.kidsTile
      g.fillRect(0, 0, W, H)
      g.strokeStyle = P.hallGrid
      g.lineWidth = 3
      g.strokeRect(0, 0, W, H)
    }, [(x1 - x0) / 0.6, (z1 - z0) / 0.6]), { roughness: 0.3 })
    const wall = k.M(P.white, { roughness: 0.85, side: THREE.DoubleSide })
    const w = x1 - x0, d = z1 - z0, cz = (z0 + z1) / 2
    k.flat(w, d, tile, 0, 0, cz)
    k.flat(w, d, k.M(P.white, { roughness: 0.9 }), 0, CEIL, cz, true)
    k.plane(d, CEIL, wall, x0, CEIL / 2, cz, Math.PI / 2)
    k.plane(d, CEIL, wall, x1, CEIL / 2, cz, -Math.PI / 2)
    k.plane(w, CEIL, k.M(P.hallPanel, { roughness: 0.6 }), 0, CEIL / 2, z0) // 무대 뒤 나무 벽
    // 남쪽 벽: 앞방 문틀 자리만 비움
    const sL = OPEN.x0 - x0, sR = x1 - OPEN.x1
    k.plane(sL, CEIL, wall, x0 + sL / 2, CEIL / 2, z1, Math.PI)
    k.plane(sR, CEIL, wall, OPEN.x1 + sR / 2, CEIL / 2, z1, Math.PI)
    // 노란 긴 의자
    const yellow = k.M(P.kidsYellow, { roughness: 0.45 })
    k.inst(new THREE.BoxGeometry(KUM_BENCH.w, 0.05, KUM_BENCH.d), yellow, KUM_BENCHES.map(([x, z]) => ({ p: [x, KUM_BENCH.h, z] })))
    for (const dx of [-1.4, 1.4]) k.inst(new THREE.BoxGeometry(0.06, KUM_BENCH.h, KUM_BENCH.d - 0.04), k.M(P.hallWood), KUM_BENCHES.map(([x, z]) => ({ p: [x + dx, KUM_BENCH.h / 2, z] })))
    // 무대 + 건반 + 의자 + 스피커
    const sw = STAGE.x1 - STAGE.x0, sd = STAGE.z1 - STAGE.z0
    k.box(sw, STAGE.h, sd, k.M(P.hallWoodLight, { roughness: 0.5 }), 0, STAGE.h / 2, (STAGE.z0 + STAGE.z1) / 2)
    k.box(1.2, 0.08, 0.35, k.M(P.bandBlack), 1.6, STAGE.h + 0.85, -11.3)
    k.box(0.04, 0.8, 0.04, k.M(P.bandSteel, { metalness: 0.6 }), 1.6, STAGE.h + 0.42, -11.3)
    for (const x of [-1.2, -0.4]) k.box(0.42, 0.45, 0.42, k.M(P.bandBlack), x, STAGE.h + 0.23, -11.2)
    for (const s of [-1, 1]) k.box(0.35, 0.55, 0.3, k.M(P.bandBlack), s * 3.2, STAGE.h + 0.28, -11.6)
    k.plane(3.0, 0.5, k.BM(k.label(['꿈누리홀'], P.white, P.kidsGreen, 512, 90)), 0, 2.5, z0 + 0.03)
    // 천장 구름 장식 (초록·주황·흰 둥근 덩어리)
    const cloudCols = [P.kidsGreen, P.kidsOrange, P.white]
    for (let i = 0; i < 6; i++) {
      const z = -9 + i * 2.6
      for (const [j, dx] of [[0, -0.35], [1, 0], [2, 0.35]] as const) {
        const s = k.add(new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8), k.M(cloudCols[(i + j) % 3], { roughness: 0.8 })))
        s.position.set((i % 2 ? 1.6 : -1.6) + dx, CEIL - 0.35 - (j === 1 ? 0.08 : 0), z)
        s.scale.set(1.3, 0.7, 1)
      }
    }
    // 동쪽 벽 'Acts29' 말씀 벽 + 나무 문
    k.plane(2.6, 2.0, k.BM(k.tex(512, 400, (g, W, H) => {
      g.fillStyle = P.white
      g.fillRect(0, 0, W, H)
      g.fillStyle = P.actsTeal
      g.font = 'italic 700 96px serif'
      g.textAlign = 'center'
      g.fillText('Acts29', W / 2, 120)
      g.font = '500 22px sans-serif'
      for (let i = 0; i < 6; i++) g.fillRect(70, 170 + i * 34, 372 - (i % 3) * 40, 6)
    })), x1 - 0.03, 1.6, 2.6, -Math.PI / 2)
    k.door(x1 - 0.03, 4.6, -Math.PI / 2, P.hallPanel)
  }
  return { root: k.S, dispose: k.dispose }
}
