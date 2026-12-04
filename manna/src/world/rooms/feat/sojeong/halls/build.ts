/**
 * B1 온유홀 · 믿음홀 · 꿈누리홀 건축 (영상 '온유홀, 믿음홀, 꿈누리홀 내부'). 좌표는 layout.ts, 색은 palette.ts.
 */
import * as THREE from 'three'
import { PALETTE as P, hex } from '../../../../palette'
import {
  KUM, KUM_BENCH, KUM_BENCHES, MIDEUM, MIDEUM_DOOR, MIDEUM_EASEL, MIDEUM_TABLES, MIDEUM_TABLE_R, ONYU, ONYU_COLUMN, ONYU_COLUMNS,
  ONYU_DOOR, ONYU_TABLE, ONYU_TABLES, ONYU_XMAS, KUM_DOOR,
} from './layout'
import { isOnyuTurned } from '../qt/qtGroups'
import { addGlassReflection } from '../glassReflect'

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
      // 문 사이 통로 쪽을 보는 면에 앞이 비친다
      const face = new THREE.Group()
      if (s > 0) face.rotation.y = Math.PI
      g.add(face)
      addGlassReflection(face, 0.9, 2.35, { opacity: 0.3 })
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
    // QT 모임에서 뒤돌아 앉은 사람의 의자는 같이 돌린다 (등받이가 등 뒤로)
    k.chairs(ONYU_TABLES.flatMap(([x, z]) => [-0.45, 0.45].map((dx): Item => ({ p: [x + dx, 0, z + 0.65], ry: isOnyuTurned(x + dx, z + 0.65) ? 0 : Math.PI }))), k.M(P.white, { roughness: 0.4 }), leg)
  }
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
    // 물방울 벽 아래 나무 띠 + 몰딩 (홀과 톤 맞춤) — 신발장 · 문틀은 그 앞에 있다
    const vWain = k.M(P.hallPanel, { roughness: 0.55 }), vTrim = k.M(P.hallWood, { roughness: 0.5 })
    for (const [len, cx, cz, ry] of [
      [d, x0, (z0 + z1) / 2, Math.PI / 2], [d, x1, (z0 + z1) / 2, -Math.PI / 2],
      [left, x0 + left / 2, z0, 0], [right, OPEN.x1 + right / 2, z0, 0],
    ] as [number, number, number, number][]) {
      const nx = Math.sin(ry), nz = Math.cos(ry)
      k.box(len, 0.9, 0.02, vWain, cx + nx * 0.01, 0.45, cz + nz * 0.01, ry)
      k.box(len, 0.04, 0.04, vTrim, cx + nx * 0.02, 0.92, cz + nz * 0.02, ry)
    }
    for (const [lx, rx] of [[x0, KUM_DOOR[0] - 0.62], [KUM_DOOR[0] + 0.62, x1]]) {
      k.box(rx - lx, 0.9, 0.02, vWain, (lx + rx) / 2, 0.45, z1 - 0.01, Math.PI)
      k.box(rx - lx, 0.04, 0.04, vTrim, (lx + rx) / 2, 0.92, z1 - 0.02, Math.PI)
    }
  }
  // 긴 홀 (사용자 요청: 다른 홀과 톤을 맞추고 더 정교하게) — 화평홀처럼 아래 나무 띠 + 위 베이지 천 판넬 · 원목 바닥 ·
  // 격자 천장 매입등 · 짙은 나무 살 무대 벽 — 그 위에 아이들 방 느낌(노란 긴 의자 · 구름 · 매단 별 · 아이 그림)
  {
    const { x0, x1, z0, z1 } = HALL
    const w = x1 - x0, d = z1 - z0, cz = (z0 + z1) / 2
    const WAIN = 1.0 // 아래 나무 띠 높이
    // --- 바닥: 밝은 원목 + 가운데 통로 러그 ---
    k.flat(w, d, k.TM(woodFloor(k, P.hallPanel, [w / 2.2, d / 2.2]), { roughness: 0.35 }), 0, 0, cz)
    const runner = k.TM(k.tex(64, 256, (g, W, H) => {
      g.fillStyle = P.hallCream
      g.fillRect(0, 0, W, H)
      g.fillStyle = P.kidsGreen
      g.fillRect(0, 0, 6, H)
      g.fillRect(W - 6, 0, 6, H)
      g.fillStyle = P.kidsYellow
      for (let y = 12; y < H; y += 32) { g.beginPath(); g.arc(W / 2, y, 4, 0, Math.PI * 2); g.fill() }
    }, [1, 6]), { roughness: 0.95 })
    k.flat(1.1, 14.4, runner, 0, 0.004, -3.3)
    // --- 벽: 천 판넬(1.2m 마다 이음매) + 아래 나무 띠 + 띠 위 몰딩 ---
    const fabric = (len: number) => k.TM(k.tex(128, 256, (g, W, H) => {
      g.fillStyle = P.fabricBeige
      g.fillRect(0, 0, W, H)
      g.globalAlpha = 0.07
      g.fillStyle = P.fabricSeam
      for (let y = 0; y < H; y += 3) g.fillRect(0, y, W, 1)
      g.globalAlpha = 1
      g.fillRect(0, 0, 3, H)
    }, [len / 1.2, 1]), { roughness: 0.95, side: THREE.FrontSide })
    const wain = k.M(P.hallPanel, { roughness: 0.55 }), trim = k.M(P.hallWood, { roughness: 0.5 })
    /** 벽 한 면: 가운데 (cx, cz) · 길이 len · 안쪽 방향 ry */
    const wallRun = (len: number, cx: number, czz: number, ry: number) => {
      k.plane(len, CEIL, fabric(len), cx + Math.sin(ry) * 0.006, CEIL / 2, czz + Math.cos(ry) * 0.006, ry) // 벽 안쪽으로 살짝: 앞방 물방울 벽과 겹치지 않게
      const nx = Math.sin(ry), nz = Math.cos(ry)
      k.box(len, WAIN, 0.03, wain, cx + nx * 0.015, WAIN / 2, czz + nz * 0.015, ry)
      k.box(len, 0.05, 0.05, trim, cx + nx * 0.025, WAIN + 0.02, czz + nz * 0.025, ry)
      k.box(len, 0.1, 0.035, trim, cx + nx * 0.02, 0.05, czz + nz * 0.02, ry) // 걸레받이
      k.box(len, 0.06, 0.05, k.M(P.hallCream, { roughness: 0.6 }), cx + nx * 0.025, CEIL - 0.03, czz + nz * 0.025, ry) // 천장 몰딩
    }
    wallRun(d, x0, cz, Math.PI / 2)
    wallRun(d, x1, cz, -Math.PI / 2)
    const sL = OPEN.x0 - x0, sR = x1 - OPEN.x1
    wallRun(sL, x0 + sL / 2, z1, Math.PI)
    wallRun(sR, OPEN.x1 + sR / 2, z1, Math.PI)
    // --- 천장: 크림 판 + 격자 몰딩 + 매입 등 + 구름 ---
    k.flat(w, d, k.M(P.hallCream, { roughness: 0.9 }), 0, CEIL, cz, true)
    const gridM = k.M(P.hallGrid, { roughness: 0.6 })
    const bars: Item[] = []
    for (let x = x0 + 1.5; x < x1 - 0.1; x += 1.5) bars.push({ p: [x, CEIL - 0.03, cz], s: [1, 1, d] })
    k.inst(new THREE.BoxGeometry(0.06, 0.06, 1), gridM, bars)
    const bars2: Item[] = []
    for (let z = z0 + 1.5; z < z1 - 0.1; z += 1.5) bars2.push({ p: [0, CEIL - 0.03, z], s: [w, 1, 1] })
    k.inst(new THREE.BoxGeometry(1, 0.06, 0.06), gridM, bars2)
    const downs: Item[] = []
    for (const x of [-3, 3]) for (let z = z0 + 2.25; z < z1; z += 3) downs.push({ p: [x, CEIL - 0.005, z] })
    const lampDisc = new THREE.CircleGeometry(0.13, 20)
    lampDisc.rotateX(Math.PI / 2)
    k.inst(lampDisc, k.BM(k.tex(32, 32, (g, W, H) => { g.fillStyle = P.light; g.fillRect(0, 0, W, H) }), { transparent: false }), downs)
    k.inst(new THREE.TorusGeometry(0.15, 0.015, 6, 20).rotateX(Math.PI / 2), k.M(P.hallGrid, { metalness: 0.4, roughness: 0.3 }), downs.map((it) => ({ p: [it.p[0], CEIL - 0.01, it.p[2]] })))
    // 구름: 크림색 둥근 덩어리 다섯 개씩, 천장에서 가는 줄로 매단다
    const puff = new THREE.SphereGeometry(0.3, 16, 12)
    const cloudM = k.M(P.white, { roughness: 0.95 })
    const puffs: Item[] = [], strings: Item[] = []
    const CLOUD = [[0, 0, 1.25], [-0.36, -0.04, 0.95], [0.38, -0.05, 1.0], [-0.66, -0.1, 0.7], [0.68, -0.1, 0.72]] as const
    for (let i = 0; i < 6; i++) {
      const cx = i % 2 ? 1.5 : -1.5, czz = -9 + i * 2.6, cy = CEIL - 0.62
      for (const [dx, dy, s] of CLOUD) puffs.push({ p: [cx + dx, cy + dy, czz + (dx > 0 ? 0.05 : -0.04)], s: [s * 1.15, s * 0.72, s * 0.8] })
      for (const dx of [-0.4, 0.4]) strings.push({ p: [cx + dx, CEIL - 0.22, czz], s: [1, 0.44, 1] })
    }
    k.inst(puff, cloudM, puffs)
    const stringGeo = new THREE.CylinderGeometry(0.004, 0.004, 1, 4)
    const stringM = k.M(P.hallGrid, { roughness: 0.8 })
    // 매단 별 (노랑 · 주황 · 초록) — 구름 사이 통로 위
    const star = new THREE.Shape()
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 0.05 : 0.11, a = (i / 10) * Math.PI * 2 + Math.PI / 2
      if (i === 0) star.moveTo(Math.cos(a) * r, Math.sin(a) * r)
      else star.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    }
    const starGeo = new THREE.ExtrudeGeometry(star, { depth: 0.025, bevelEnabled: false })
    starGeo.translate(0, 0, -0.0125)
    const starCols = [P.kidsYellow, P.kidsOrange, P.kidsGreen]
    starCols.forEach((c, ci) => {
      const items: Item[] = []
      for (let i = ci; i < 12; i += 3) {
        const len = 0.3 + ((i * 37) % 5) * 0.07, z = -9.6 + i * 1.3, x = ((i * 53) % 7) * 0.12 - 0.36
        items.push({ p: [x, CEIL - len - 0.1, z], ry: (i * 0.9) % Math.PI })
        strings.push({ p: [x, CEIL - (len + 0.1) / 2 + 0.08, z], s: [1, len - 0.06, 1] })
      }
      k.inst(starGeo, k.M(c, { roughness: 0.5, side: THREE.DoubleSide }), items)
    })
    k.inst(stringGeo, stringM, strings)
    // --- 옆벽: 나무 액자에 넣은 아이 그림 + 사이사이 따뜻한 벽 조명 ---
    const pics: ((g: CanvasRenderingContext2D, W: number, H: number) => void)[] = [
      (g, W, H) => { // 해와 언덕
        g.fillStyle = P.kidsSky; g.fillRect(0, 0, W, H)
        g.fillStyle = P.kidsYellow; g.beginPath(); g.arc(W * 0.72, H * 0.3, H * 0.15, 0, Math.PI * 2); g.fill()
        g.fillStyle = P.kidsGreen; g.beginPath(); g.ellipse(W * 0.3, H, W * 0.45, H * 0.38, 0, 0, Math.PI * 2); g.fill()
        g.fillStyle = P.leafGreen; g.beginPath(); g.ellipse(W * 0.85, H, W * 0.4, H * 0.28, 0, 0, Math.PI * 2); g.fill()
      },
      (g, W, H) => { // 무지개
        g.fillStyle = P.hallCream; g.fillRect(0, 0, W, H)
        ;[P.kidsCoral, P.kidsOrange, P.kidsYellow, P.kidsGreen, P.kidsSky].forEach((c, i) => {
          g.strokeStyle = c; g.lineWidth = H * 0.07; g.beginPath(); g.arc(W / 2, H * 0.9, H * (0.62 - i * 0.07), Math.PI, 0); g.stroke()
        })
      },
      (g, W, H) => { // 방주
        g.fillStyle = P.kidsSky; g.fillRect(0, 0, W, H)
        g.fillStyle = P.white; g.fillRect(0, H * 0.72, W, H * 0.28)
        g.fillStyle = P.hallWoodLight; g.beginPath(); g.moveTo(W * 0.12, H * 0.55); g.lineTo(W * 0.88, H * 0.55); g.lineTo(W * 0.75, H * 0.78); g.lineTo(W * 0.25, H * 0.78); g.fill()
        g.fillStyle = P.hallPanel; g.fillRect(W * 0.32, H * 0.36, W * 0.36, H * 0.2)
        g.fillStyle = P.hallWood; g.beginPath(); g.moveTo(W * 0.28, H * 0.37); g.lineTo(W * 0.5, H * 0.24); g.lineTo(W * 0.72, H * 0.37); g.fill()
      },
      (g, W, H) => { // 열매 나무
        g.fillStyle = P.hallCream; g.fillRect(0, 0, W, H)
        g.fillStyle = P.hallWood; g.fillRect(W * 0.45, H * 0.5, W * 0.1, H * 0.42)
        g.fillStyle = P.kidsGreen; g.beginPath(); g.arc(W / 2, H * 0.4, H * 0.27, 0, Math.PI * 2); g.fill()
        g.fillStyle = P.kidsCoral
        for (const [a, b] of [[0.4, 0.32], [0.58, 0.28], [0.5, 0.48], [0.36, 0.5], [0.64, 0.45]]) { g.beginPath(); g.arc(W * a, H * b, H * 0.035, 0, Math.PI * 2); g.fill() }
      },
      (g, W, H) => { // 하트와 비둘기
        g.fillStyle = P.kidsSky; g.fillRect(0, 0, W, H)
        g.fillStyle = P.kidsCoral; g.beginPath()
        g.moveTo(W / 2, H * 0.78); g.bezierCurveTo(W * 0.1, H * 0.5, W * 0.3, H * 0.15, W / 2, H * 0.36); g.bezierCurveTo(W * 0.7, H * 0.15, W * 0.9, H * 0.5, W / 2, H * 0.78); g.fill()
        g.fillStyle = P.white; g.beginPath(); g.ellipse(W * 0.78, H * 0.2, W * 0.08, H * 0.05, -0.3, 0, Math.PI * 2); g.fill()
      },
      (g, W, H) => { // 달과 별
        g.fillStyle = P.actsTeal; g.fillRect(0, 0, W, H)
        g.fillStyle = P.kidsYellow; g.beginPath(); g.arc(W * 0.35, H * 0.4, H * 0.2, 0, Math.PI * 2); g.fill()
        g.fillStyle = P.actsTeal; g.beginPath(); g.arc(W * 0.43, H * 0.34, H * 0.18, 0, Math.PI * 2); g.fill()
        g.fillStyle = P.white
        for (const [a, b] of [[0.7, 0.25], [0.8, 0.6], [0.6, 0.75], [0.2, 0.8]]) g.fillRect(W * a, H * b, 6, 6)
      },
    ]
    const picMats = pics.map((draw) => k.TM(k.tex(256, 192, draw), { roughness: 0.8 }))
    const frameM = k.M(P.hallWood, { roughness: 0.45 }), matM = k.M(P.white, { roughness: 0.9 })
    const glow = k.BM(k.tex(64, 128, (g, W, H) => {
      const gr = g.createRadialGradient(W / 2, H * 0.3, 2, W / 2, H * 0.4, H * 0.55)
      gr.addColorStop(0, P.glowSoft); gr.addColorStop(0.35, P.glow); gr.addColorStop(1, 'rgba(255,207,138,0)')
      g.fillStyle = gr; g.fillRect(0, 0, W, H)
    }), { blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.35 })
    const sconce = k.M(P.hallCream, { roughness: 0.4, emissive: hex(P.glowSoft), emissiveIntensity: 0.6 })
    /** side: 서쪽(-1) / 동쪽(1) 벽, zs: 액자 자리 */
    const gallery = (side: number, zs: number[], from: number) => {
      const xw = side < 0 ? x0 : x1, ry = side < 0 ? Math.PI / 2 : -Math.PI / 2, n = -side
      zs.forEach((z, i) => {
        k.box(0.05, 0.86, 1.1, frameM, xw + n * 0.03, 1.75, z)
        k.box(0.02, 0.76, 1.0, matM, xw + n * 0.055, 1.75, z)
        k.plane(0.86, 0.62, picMats[(from + i) % picMats.length], xw + n * 0.07, 1.75, z, ry)
      })
      // 액자 사이 벽 조명
      for (let i = 0; i < zs.length - 1; i++) {
        const z = (zs[i] + zs[i + 1]) / 2
        k.box(0.08, 0.2, 0.14, sconce, xw + n * 0.05, 2.25, z)
        k.plane(0.7, 1.4, glow, xw + n * 0.035, 2.2, z, ry)
      }
    }
    gallery(-1, [-8.6, -5.6, -2.6, 0.4, 3.4], 0)
    gallery(1, [-8.6, -5.6, -2.6], 3)
    // --- 무대: 원목 단 + 금색 앞 테 + 가운데 계단 ---
    const sw = STAGE.x1 - STAGE.x0, sd = STAGE.z1 - STAGE.z0, scz = (STAGE.z0 + STAGE.z1) / 2
    k.box(sw, STAGE.h, sd, k.M(P.hallWoodLight, { roughness: 0.5 }), 0, STAGE.h / 2, scz)
    k.flat(sw - 0.02, sd - 0.02, k.TM(woodFloor(k, P.hallWoodLight, [sw / 2, 1]), { roughness: 0.35 }), 0, STAGE.h + 0.002, scz)
    k.box(sw + 0.02, 0.035, 0.035, k.M(P.gold, { metalness: 0.5, roughness: 0.4 }), 0, STAGE.h, STAGE.z1)
    k.box(1.6, STAGE.h / 2, 0.28, k.M(P.hallPanel, { roughness: 0.5 }), 0, STAGE.h / 4, STAGE.z1 + 0.14)
    // 무대 뒤 벽: 짙은 나무 판 + 세로 나무 살 + 액자 간판
    k.plane(w, CEIL, k.M(P.woodDeep, { roughness: 0.6 }), 0, CEIL / 2, z0 + 0.01)
    const slats: Item[] = []
    for (let x = x0 + 0.15; x < x1 - 0.1; x += 0.22) slats.push({ p: [x, (STAGE.h + CEIL) / 2, z0 + 0.04] })
    k.inst(new THREE.BoxGeometry(0.07, CEIL - STAGE.h - 0.08, 0.05), k.M(P.hallWood, { roughness: 0.55 }), slats)
    k.box(3.5, 0.92, 0.08, k.M(P.hallCream, { roughness: 0.5 }), 0, 2.3, z0 + 0.1)
    k.plane(3.3, 0.76, k.BM(k.tex(660, 152, (g, W, H) => {
      g.fillStyle = P.kidsGreen
      g.fillRect(0, 0, W, H)
      g.fillStyle = P.white
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.font = '800 84px "Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif'
      g.fillText('꿈누리홀', W / 2, H * 0.47)
      g.fillStyle = P.kidsYellow
      for (const [a, b] of [[0.12, 0.3], [0.88, 0.7], [0.2, 0.75], [0.8, 0.25]]) { g.beginPath(); g.arc(W * a, H * b, 9, 0, Math.PI * 2); g.fill() }
    }), { transparent: false }), 0, 2.3, z0 + 0.15)
    // 건반 (X 받침대 + 흰·검은 건반)
    const steel = k.M(P.bandSteel, { metalness: 0.6, roughness: 0.35 }), black = k.M(P.bandBlack, { roughness: 0.5 })
    const kx = 1.9, kz = -11.25, sy = STAGE.h
    for (const s of [-1, 1]) {
      const leg = k.box(0.03, 0.9, 0.03, steel, kx + s * 0.45, sy + 0.4, kz)
      leg.rotation.z = s * 0.5
      const leg2 = k.box(0.03, 0.9, 0.03, steel, kx + s * 0.45, sy + 0.4, kz)
      leg2.rotation.z = -s * 0.5
    }
    k.box(1.25, 0.09, 0.34, black, kx, sy + 0.8, kz)
    k.flat(1.15, 0.16, k.TM(k.tex(256, 32, (g, W, H) => {
      g.fillStyle = P.white; g.fillRect(0, 0, W, H)
      g.fillStyle = P.bandBlack
      for (let i = 0; i < 36; i++) { g.fillRect(i * (W / 36), 0, 1, H); if ([1, 2, 4, 5, 6].includes(i % 7)) g.fillRect(i * (W / 36) - 2, 0, 4, H * 0.6) }
    }), { roughness: 0.4 }), kx, sy + 0.847, kz + 0.07)
    // 스피커 (삼각대 위)
    for (const s of [-1, 1]) {
      const x = s * 3.1, z = -11.4
      k.cyl(0.018, 0.018, 1.1, steel, x, sy + 0.55, z, 8)
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2
        const l = k.box(0.02, 0.5, 0.02, steel, x + Math.cos(a) * 0.14, sy + 0.2, z + Math.sin(a) * 0.14)
        l.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5)
      }
      k.box(0.36, 0.55, 0.3, black, x, sy + 1.35, z, s * -0.25)
      const cone = k.add(new THREE.Mesh(new THREE.CircleGeometry(0.12, 20), k.M(P.hallFrame, { roughness: 0.8 })))
      cone.position.set(x + Math.sin(s * -0.25) * 0.155, sy + 1.3, z + Math.cos(s * -0.25) * 0.155)
      cone.rotation.y = s * -0.25
    }
    // 작은 강대상 + 카혼
    k.box(0.55, 0.95, 0.42, k.M(P.hallPanel, { roughness: 0.5 }), -0.2, sy + 0.475, -11.1)
    const top = k.box(0.62, 0.05, 0.5, k.M(P.hallWood, { roughness: 0.45 }), -0.2, sy + 0.99, -11.08)
    top.rotation.x = 0.18
    k.box(0.32, 0.48, 0.32, k.M(P.hallWoodLight, { roughness: 0.5 }), -1.6, sy + 0.24, -11.3)
    k.add(new THREE.Mesh(new THREE.CircleGeometry(0.06, 16), k.M(P.hallFrame))).position.set(-1.6, sy + 0.3, -11.135)
    // 무대 양 끝 화분
    const potM = k.M(P.hallWood, { roughness: 0.6 }), leafM = k.M(P.leafGreen, { roughness: 0.8 }), leaf2 = k.M(P.kidsGreen, { roughness: 0.8 })
    for (const s of [-1, 1]) {
      const x = s * 4.0, z = -10.15
      k.cyl(0.22, 0.17, 0.42, potM, x, 0.21, z, 18)
      for (let i = 0; i < 6; i++) {
        const a = i * 1.1
        const b = k.add(new THREE.Mesh(new THREE.SphereGeometry(0.16 + (i % 3) * 0.03, 10, 8), i % 2 ? leafM : leaf2))
        b.position.set(x + Math.cos(a) * 0.12, 0.6 + (i % 3) * 0.18, z + Math.sin(a) * 0.1)
      }
    }
    // --- 노란 긴 의자: 쿠션 + 나무 다리판 + 가로대 + 앞 판 ---
    const { w: bw, d: bd, h: bh } = KUM_BENCH
    const at = (dx: number, y: number, dz = 0, s: [number, number, number] = [1, 1, 1]) => KUM_BENCHES.map(([x, z]): Item => ({ p: [x + dx, y, z + dz], s }))
    k.inst(new THREE.BoxGeometry(bw, 0.07, bd), k.M(P.kidsYellow, { roughness: 0.6 }), at(0, bh + 0.005))
    k.inst(new THREE.BoxGeometry(bw + 0.04, 0.03, bd + 0.03), k.M(P.hallWoodLight, { roughness: 0.5 }), at(0, bh - 0.045))
    for (const dx of [-1.4, 1.4]) k.inst(new THREE.BoxGeometry(0.07, bh - 0.06, bd - 0.04), k.M(P.hallWood, { roughness: 0.5 }), at(dx, (bh - 0.06) / 2))
    k.inst(new THREE.BoxGeometry(2.7, 0.05, 0.04), k.M(P.hallWood, { roughness: 0.5 }), at(0, 0.1, 0))
    // --- 동쪽 벽 'Acts29' 말씀 벽 (나무 액자) + 나무 문 ---
    k.box(0.05, 2.12, 2.72, frameM, x1 - 0.04, 1.6, 2.6)
    k.plane(2.6, 2.0, k.BM(k.tex(512, 400, (g, W, H) => {
      g.fillStyle = P.white
      g.fillRect(0, 0, W, H)
      g.fillStyle = P.actsTeal
      g.font = 'italic 700 96px serif'
      g.textAlign = 'center'
      g.fillText('Acts29', W / 2, 120)
      for (let i = 0; i < 6; i++) g.fillRect(70, 170 + i * 34, 372 - (i % 3) * 40, 6)
    }), { transparent: false }), x1 - 0.07, 1.6, 2.6, -Math.PI / 2)
    k.door(x1 - 0.05, 4.6, -Math.PI / 2, P.hallPanel)
  }
  return { root: k.S, dispose: k.dispose }
}
