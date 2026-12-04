/**
 * B1 원형커피숍 앞 통로 건축 (영상 IMG_7580) — 다른 방 build.ts 와 같은 방식: three 객체를 직접 만들어 CafePass 가 <primitive>로 넣는다.
 * 금빛 베이지 화강암 벽 · 반질한 돌 바닥 · 매입등 · 노란 점자 블록 · 북쪽 커피숍 유리 자동문 · 남쪽 파란 반원 유리 지붕길 ·
 * 서쪽 안쪽 계단 → 유리 지붕 큰 계단(둥근 스테인리스 난간) → 꼭대기 유리문(사랑홀 앞 광장).
 */
import * as THREE from 'three'
import { PALETTE as P, hex } from '../../palette'
import { CEIL, CORRIDOR, FLIGHT1, FLIGHT2, HALL, MID_Y, ROOF_Y, TOP_Y, TREAD, VENDING, flight1Treads, flight2Treads } from './layout'
import { addGlassReflection } from '../feat/sojeong/glassReflect'

export interface PassScene {
  root: THREE.Group
  dispose(): void
}

type Item = { p: [number, number, number]; s?: [number, number, number] }

/** 0..1 고정 난수 (매번 같은 무늬) */
function rng(seed: number) {
  let t = seed
  return () => ((t = (t * 9301 + 49297) % 233280) / 233280)
}

export function buildCafePass(): PassScene {
  const S = new THREE.Group()
  S.name = 'cafe-pass'
  const own: THREE.Texture[] = []
  const tex = (w: number, h: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void) => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    draw(c.getContext('2d')!, w, h)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 4
    own.push(t)
    return t
  }
  const rep = (t: THREE.Texture, rx: number, ry: number) => {
    const c = t.clone()
    c.wrapS = c.wrapT = THREE.RepeatWrapping
    c.repeat.set(rx, ry)
    c.needsUpdate = true
    own.push(c)
    return c
  }
  const mc = new Map<string, THREE.MeshStandardMaterial>()
  const M = (c: string, o?: THREE.MeshStandardMaterialParameters) => {
    const k = c + (o ? JSON.stringify(o) : '')
    let m = mc.get(k)
    if (!m) mc.set(k, (m = new THREE.MeshStandardMaterial({ color: hex(c), roughness: 0.75, ...o })))
    return m
  }
  const basic = (o: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial(o)
  const add = <O extends THREE.Object3D>(o: O, p: THREE.Object3D = S) => (p.add(o), o)
  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, ry = 0) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.rotation.y = ry
    return add(m)
  }
  const box = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z)
  /** 세운 평면 (ry 0 이면 +z 를 본다) */
  const plane = (w: number, h: number, mat: THREE.Material, x: number, y: number, z: number, ry = 0) => mesh(new THREE.PlaneGeometry(w, h), mat, x, y, z, ry)
  /** 눕힌 평면 (위를 본다) */
  const flat = (w: number, d: number, mat: THREE.Material, x: number, y: number, z: number, down = false) => {
    const g = new THREE.PlaneGeometry(w, d)
    g.rotateX(down ? Math.PI / 2 : -Math.PI / 2)
    return mesh(g, mat, x, y, z)
  }
  const o3 = new THREE.Object3D()
  const instanced = (geo: THREE.BufferGeometry, mat: THREE.Material, items: Item[]) => {
    const im = new THREE.InstancedMesh(geo, mat, items.length)
    items.forEach(({ p, s = [1, 1, 1] }, i) => {
      o3.position.set(...p)
      o3.scale.set(...s)
      o3.updateMatrix()
      im.setMatrixAt(i, o3.matrix)
    })
    im.frustumCulled = false
    return add(im)
  }
  /** 두 점 사이 원통 (난간) */
  const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, mat: THREE.Material) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 8), mat)
    m.position.copy(a).add(b).multiplyScalar(0.5)
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())
    return add(m)
  }
  const sign = (text: string, w = 768, h = 128) => tex(w, h, (g, W, H) => {
    g.fillStyle = P.dark
    g.fillRect(0, 0, W, H)
    g.fillStyle = P.goldLight
    g.font = `700 ${H * 0.46}px sans-serif`
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(text, W / 2, H / 2 + 2)
  })

  // ---------- 무늬 ----------
  // 금빛 베이지 화강암 (영상 복도 벽): 큰 판 + 잔 점 + 옅은 줄눈
  const graniteTex = tex(256, 256, (g, W, H) => {
    g.fillStyle = P.passGranite
    g.fillRect(0, 0, W, H)
    const r = rng(11)
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = r() < 0.5 ? P.passGraniteDark : P.cream
      g.globalAlpha = 0.18 + r() * 0.25
      g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2)
    }
    g.globalAlpha = 0.5
    g.strokeStyle = P.passGraniteDark
    g.lineWidth = 2
    g.strokeRect(1, 1, W - 2, H - 2)
    g.globalAlpha = 1
  })
  const granite = (w: number, h: number) => new THREE.MeshStandardMaterial({ map: rep(graniteTex, w / 1.2, h / 1.2), roughness: 0.45, metalness: 0.05, side: THREE.DoubleSide })
  // 반질한 밝은 돌 바닥 (60cm 판)
  const floorTex = tex(256, 256, (g, W, H) => {
    g.fillStyle = P.passFloor
    g.fillRect(0, 0, W, H)
    const r = rng(5)
    for (let i = 0; i < 1500; i++) {
      g.fillStyle = r() < 0.5 ? P.passFloorLine : P.white
      g.globalAlpha = 0.25
      g.fillRect(r() * W, r() * H, 2, 2)
    }
    g.globalAlpha = 1
    g.strokeStyle = P.passFloorLine
    g.lineWidth = 3
    g.strokeRect(0, 0, W, H)
  })
  const floorMat = (w: number, d: number) => new THREE.MeshStandardMaterial({ map: rep(floorTex, w / 1.2, d / 1.2), roughness: 0.25, metalness: 0.1 })
  // 노란 점자 블록 (점무늬)
  const tactileTex = tex(128, 128, (g, W, H) => {
    g.fillStyle = P.tactile
    g.fillRect(0, 0, W, H)
    g.fillStyle = P.goldWarm
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      g.beginPath()
      g.arc((i + 0.5) * (W / 4), (j + 0.5) * (H / 4), W / 12, 0, Math.PI * 2)
      g.fill()
    }
    g.strokeStyle = P.passGraniteDark
    g.lineWidth = 2
    g.strokeRect(0, 0, W, H)
  })
  const tactile = (w: number, d: number, x: number, y: number, z: number) =>
    flat(w, d, new THREE.MeshStandardMaterial({ map: rep(tactileTex, w / 0.3, d / 0.3), roughness: 0.6 }), x, y + 0.006, z)
  const steel = M(P.steel, { metalness: 0.85, roughness: 0.22 })
  const glass = new THREE.MeshStandardMaterial({ color: hex(P.curtainGlassLight), transparent: true, opacity: 0.28, metalness: 0.3, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false })
  const frosted = new THREE.MeshStandardMaterial({ color: hex(P.white), transparent: true, opacity: 0.6, roughness: 0.6, side: THREE.DoubleSide, depthWrite: false })
  const lampDisc = basic({ color: hex(P.lamp) })

  /** 유리 양문 (ry 0 = +z 를 보는 벽): 스테인리스 틀 · 가운데 세로살 · 손잡이 · 젖빛 띠 */
  const glassDoors = (cx: number, y0: number, cz: number, w: number, h: number, ry: number) => {
    const g = add(new THREE.Group())
    g.position.set(cx, y0, cz)
    g.rotation.y = ry
    const pane = add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), glass), g)
    pane.position.y = h / 2
    addGlassReflection(pane, w, h, { opacity: 0.25 }) // 투명 유리 위로 앞 풍경이 옅게 비친다
    const bar = (bw: number, bh: number, x: number, y: number) => (add(new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.08), steel), g).position.set(x, y, 0))
    bar(w + 0.16, 0.1, 0, h + 0.05)
    bar(w + 0.16, 0.06, 0, 0.03)
    for (const x of [-w / 2 - 0.04, 0, w / 2 + 0.04]) bar(0.08, h, x, h / 2)
    const band = add(new THREE.Mesh(new THREE.PlaneGeometry(w - 0.1, 0.22), frosted), g)
    band.position.set(0, 1.25, 0.01)
    for (const s of [-1, 1]) {
      for (const dz of [0.06, -0.06]) {
        const hd = add(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.9, 8), steel), g)
        hd.position.set(s * 0.12, 1.05, dz)
      }
    }
    return g
  }

  // ===== 복도: 바닥 · 천장 · 매입등 · 벽 (서쪽 벽에 계단 입구) =====
  {
    const { x0, x1, z0, z1 } = CORRIDOR
    const w = x1 - x0, d = z1 - z0
    flat(w, d, floorMat(w, d), 0, 0, (z0 + z1) / 2)
    flat(w, d, M(P.cream, { roughness: 0.9 }), 0, CEIL, (z0 + z1) / 2, true)
    const lamps: Item[] = []
    for (let z = z0 + 1.5; z < z1; z += 2.2) lamps.push({ p: [0, CEIL - 0.01, z] })
    instanced(new THREE.CircleGeometry(0.13, 16).rotateX(Math.PI / 2), lampDisc, lamps)
    // 동쪽 벽 (통째)
    plane(d, CEIL, granite(d, CEIL), x1, CEIL / 2, (z0 + z1) / 2, -Math.PI / 2)
    // 서쪽 벽: 계단 입구(FLIGHT1.z0..z1) 양옆
    const wa = FLIGHT1.z0 - z0, wb = z1 - FLIGHT1.z1
    plane(wa, CEIL, granite(wa, CEIL), x0, CEIL / 2, z0 + wa / 2, Math.PI / 2)
    plane(wb, CEIL, granite(wb, CEIL), x0, CEIL / 2, FLIGHT1.z1 + wb / 2, Math.PI / 2)
    // 바닥 걸레받이 (짙은 돌)
    const base = M(P.passGraniteDark, { roughness: 0.4 })
    box(0.04, 0.12, d, base, x1 - 0.02, 0.06, (z0 + z1) / 2)
    box(0.04, 0.12, wa, base, x0 + 0.02, 0.06, z0 + wa / 2)
    box(0.04, 0.12, wb, base, x0 + 0.02, 0.06, FLIGHT1.z1 + wb / 2)
    // 계단 입구 위 안내
    const fw = FLIGHT1.z1 - FLIGHT1.z0
    plane(2.4, 0.34, basic({ map: sign('↑ 사랑홀 · 1층 광장') }), x0 + 0.03, CEIL - 0.3, (FLIGHT1.z0 + FLIGHT1.z1) / 2, Math.PI / 2)
    box(0.06, 0.08, fw, steel, x0 + 0.03, CEIL - 0.04, (FLIGHT1.z0 + FLIGHT1.z1) / 2)
    // 복도 가운데 점자 블록 줄 (영상 바깥 길처럼) — 계단 입구 쪽으로 꺾인다
    tactile(0.3, d - 1.6, 0.9, 0, (z0 + z1) / 2)
    tactile(2.7, 0.3, -0.5, 0, (FLIGHT1.z0 + FLIGHT1.z1) / 2)
  }

  // ===== 북쪽 끝: 원형커피숍 남쪽 유리 자동문 (유리 너머 커피숍: 하얀 기둥 · 파란 빛 고리 천장 · 젖빛 유리 칸막이) =====
  {
    const { x0, x1, z0 } = CORRIDOR
    const w = x1 - x0
    const DW = 2.6, DH = 2.5
    // 문 위·옆 벽
    plane(w, CEIL - DH, granite(w, CEIL - DH), 0, DH + (CEIL - DH) / 2, z0)
    const sw = (w - DW) / 2
    for (const s of [-1, 1]) plane(sw, DH, granite(sw, DH), s * (DW / 2 + sw / 2), DH / 2, z0)
    glassDoors(0, 0, z0, DW, DH, 0)
    plane(1.9, 0.32, basic({ map: sign('원형커피숍') }), 0, DH + 0.35, z0 + 0.02)
    tactile(DW, 0.6, 0, 0, z0 + 0.6)
    // 유리 너머 커피숍 그림
    const cafe = tex(1024, 512, (g, W, H) => {
      g.fillStyle = P.cream
      g.fillRect(0, 0, W, H)
      g.fillStyle = P.light
      g.fillRect(0, 0, W, H * 0.28)
      g.fillStyle = P.passCafeRing
      g.fillRect(0, H * 0.2, W, H * 0.035)
      g.fillStyle = P.white
      for (const cx of [0.16, 0.5, 0.86]) g.fillRect(W * cx - 26, H * 0.24, 52, H * 0.55)
      g.fillStyle = P.lamp
      for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(W * (0.06 + i * 0.11), H * 0.1, 10, 0, Math.PI * 2); g.fill() }
      g.fillStyle = P.passFrost
      g.fillRect(0, H * 0.5, W, H * 0.22)
      g.fillStyle = P.passFrostLine
      for (const y of [0.56, 0.64]) g.fillRect(0, H * y, W, 4)
      g.fillStyle = P.passFloor
      g.fillRect(0, H * 0.72, W, H * 0.28)
      g.fillStyle = P.passTreeGreen
      g.beginPath(); g.moveTo(W * 0.34, H * 0.5); g.lineTo(W * 0.3, H * 0.28); g.lineTo(W * 0.26, H * 0.5); g.fill()
    })
    plane(w + 2, CEIL, basic({ map: cafe }), 0, CEIL / 2, z0 - 1.4)
    for (const s of [-1, 1]) plane(1.4, CEIL, M(P.cream), s * (w / 2 + 1), CEIL / 2, z0 - 0.7, Math.PI / 2)
  }

  // ===== 남쪽 끝: 문장 유리문 → 바깥 계단 왼쪽 파란 유리 지붕길 → 지상주차장 (영상 IMG_7579) =====
  {
    const { x0, x1, z1 } = CORRIDOR
    const w = x1 - x0
    const DW = 2.2, DH = 2.5
    plane(w, CEIL - DH, granite(w, CEIL - DH), 0, DH + (CEIL - DH) / 2, z1, Math.PI)
    const sw = (w - DW) / 2
    for (const s of [-1, 1]) plane(sw, DH, granite(sw, DH), s * (DW / 2 + sw / 2), DH / 2, z1, Math.PI)
    glassDoors(0, 0, z1, DW, DH, Math.PI)
    plane(2.6, 0.32, basic({ map: sign('지상주차장 →') }), 0, DH + 0.35, z1 - 0.02, Math.PI)
    tactile(DW, 0.6, 0, 0, z1 - 0.6)
    // 바깥: 반원 파란 유리 지붕 (스테인리스 갈비 고리) · 돌 바닥 · 점자 블록 · 양옆 회색 돌벽
    const L = 11, R = 1.9
    const tz0 = z1, tz1 = z1 + L
    flat(R * 2 + 0.6, L, floorMat(R * 2, L), 0, 0, (tz0 + tz1) / 2)
    tactile(0.3, L, -0.5, 0, (tz0 + tz1) / 2)
    const tg = new THREE.CylinderGeometry(R, R, L, 28, 1, true, -Math.PI / 2, Math.PI)
    tg.rotateX(-Math.PI / 2)
    mesh(tg, new THREE.MeshBasicMaterial({ color: hex(P.glassBlue), transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }), 0, 2.2, (tz0 + tz1) / 2)
    for (let k = 0; k <= 8; k++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.04, 6, 24, Math.PI), steel)
      ring.position.set(0, 2.2, tz0 + (L * k) / 8)
      add(ring)
    }
    for (const s of [-1, 1]) {
      plane(L, 2.2, M(P.graniteLight, { roughness: 0.6, side: THREE.DoubleSide }), s * R, 1.1, (tz0 + tz1) / 2, Math.PI / 2)
      box(0.08, 0.08, L, steel, s * (R - 0.12), 0.95, (tz0 + tz1) / 2)
    }
    // 지붕길 끝: 밝은 바깥 (하늘 · 붉은 벽돌 집 · 주차장)
    const out = tex(512, 512, (g, W, H) => {
      const sky = g.createLinearGradient(0, 0, 0, H * 0.6)
      sky.addColorStop(0, P.skyZenith)
      sky.addColorStop(1, P.skyHorizon)
      g.fillStyle = sky
      g.fillRect(0, 0, W, H)
      g.fillStyle = P.passBrick
      g.fillRect(W * 0.2, H * 0.38, W * 0.5, H * 0.2)
      g.fillStyle = P.passBrickDark
      g.fillRect(W * 0.4, H * 0.3, W * 0.12, H * 0.28)
      g.fillStyle = P.passBush
      g.fillRect(0, H * 0.5, W * 0.25, H * 0.1)
      g.fillStyle = P.passAsphalt
      g.fillRect(0, H * 0.58, W, H * 0.42)
      g.fillStyle = P.white
      g.fillRect(W * 0.55, H * 0.6, W * 0.16, H * 0.07)
      g.fillStyle = P.passTire
      g.fillRect(W * 0.57, H * 0.665, W * 0.03, H * 0.02)
      g.fillRect(W * 0.66, H * 0.665, W * 0.03, H * 0.02)
    })
    plane(R * 2 + 0.6, 4.4, basic({ map: out }), 0, 2.2, tz1 + 0.05, Math.PI)
  }

  // ===== 남쪽 문 안쪽 동쪽 벽 자판기 (영상 IMG_7579: 하얀 몸체 · 밝은 진열창 · 빨간 글씨) + 옆 휴지통 =====
  {
    const { x, z, w, d, h } = VENDING
    const body = new THREE.MeshStandardMaterial({ color: hex(P.white), roughness: 0.35 })
    box(d, h, w, body, x, h / 2, z)
    const face = tex(256, 512, (g, W, H) => {
      g.fillStyle = P.white
      g.fillRect(0, 0, W, H)
      g.fillStyle = P.passSky
      g.fillRect(W * 0.08, H * 0.05, W * 0.84, H * 0.45)
      const r = rng(3)
      for (let row = 0; row < 4; row++) for (let c = 0; c < 6; c++) {
        g.fillStyle = [P.passBrick, P.passSignBlue, P.tactile, P.passTreeGreen][Math.floor(r() * 4)]
        g.fillRect(W * (0.12 + c * 0.13), H * (0.08 + row * 0.1), W * 0.08, H * 0.07)
      }
      g.fillStyle = P.passBrick
      g.font = `800 ${W * 0.2}px sans-serif`
      g.textAlign = 'center'
      g.fillText('coffee', W / 2, H * 0.68)
      g.fillStyle = P.steelDark
      g.fillRect(W * 0.3, H * 0.84, W * 0.4, H * 0.06)
    })
    plane(w - 0.08, h - 0.1, basic({ map: face }), x - d / 2 - 0.005, h / 2, z, -Math.PI / 2)
    const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.75, 16), M(P.steelDark, { roughness: 0.5 }))
    bin.position.set(CORRIDOR.x1 - 0.3, 0.375, z - w / 2 - 0.4)
    add(bin)
  }

  // ===== 안쪽 계단 1: 복도 서쪽 → 쉼 단 (서쪽으로 오른다) — 양옆 화강암 벽 · 스테인리스 손잡이 =====
  {
    const { x0, x1, z0, z1 } = FLIGHT1
    const w = z1 - z0, len = x1 - x0, H1 = MID_Y + 3
    const treads = flight1Treads()
    instanced(new THREE.BoxGeometry(1, 1, 1), M(P.passGranite, { roughness: 0.45 }), treads.map((t) => ({ p: [t.x, t.top / 2, (z0 + z1) / 2], s: [TREAD.run1 + 0.01, t.top, w] })))
    instanced(new THREE.BoxGeometry(0.06, 0.03, w - 0.1), M(P.passGraniteDark, { roughness: 0.35 }), treads.map((t) => ({ p: [t.x + TREAD.run1 / 2 - 0.04, t.top + 0.005, (z0 + z1) / 2] })))
    for (const [z, ry] of [[z0, 0], [z1, Math.PI]] as const) plane(len, H1, granite(len, H1), (x0 + x1) / 2, H1 / 2, z, ry)
    flat(len, w, M(P.cream, { roughness: 0.9 }), (x0 + x1) / 2, H1, (z0 + z1) / 2, true)
    // 복도 천장과 계단 천장 사이 벽 (계단 쪽에서 보이는 입구 윗면)
    plane(w, H1 - CEIL, granite(w, H1 - CEIL), x1, CEIL + (H1 - CEIL) / 2, (z0 + z1) / 2, -Math.PI / 2)
    for (const z of [z0 + 0.12, z1 - 0.12]) rod(new THREE.Vector3(x1, 0.9, z), new THREE.Vector3(x0, MID_Y + 0.9, z), 0.03, steel)
    const lamps: Item[] = [{ p: [x0 + len * 0.3, H1 - 0.01, (z0 + z1) / 2] }, { p: [x0 + len * 0.75, H1 - 0.01, (z0 + z1) / 2] }]
    instanced(new THREE.CircleGeometry(0.13, 16).rotateX(Math.PI / 2), lampDisc, lamps)
  }

  // ===== 계단실: 쉼 단 · 유리 지붕 큰 계단 · 꼭대기 · 광장 유리문 (영상: 둥근 스테인리스 난간, 위는 유리) =====
  {
    const { x0, x1, z0, z1 } = HALL
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2
    // 쉼 단 바닥 · 꼭대기 바닥 (+ 아래를 채운 돌)
    const ld = z1 - FLIGHT2.z1
    flat(w, ld, floorMat(w, ld), cx, MID_Y, (FLIGHT2.z1 + z1) / 2)
    box(w, MID_Y, ld, M(P.passGraniteDark), cx, MID_Y / 2 - 0.001, (FLIGHT2.z1 + z1) / 2)
    const td = FLIGHT2.z0 - z0
    flat(w, td, floorMat(w, td), cx, TOP_Y, (z0 + FLIGHT2.z0) / 2)
    box(w, TOP_Y, td, M(P.passGraniteDark), cx, TOP_Y / 2 - 0.001, (z0 + FLIGHT2.z0) / 2)
    tactile(w - 0.4, 0.3, cx, MID_Y, FLIGHT2.z1 + 0.35)
    tactile(w - 0.4, 0.3, cx, TOP_Y, FLIGHT2.z0 - 0.35)
    // 큰 계단 디딤판 (계단실 폭 가득, 걷기는 난간 사이) + 금빛 모서리 띠
    const treads = flight2Treads()
    instanced(new THREE.BoxGeometry(1, 1, 1), M(P.passGranite, { roughness: 0.4 }), treads.map((t) => ({ p: [cx, t.top / 2, t.z], s: [w, t.top, TREAD.run2 + 0.01] })))
    instanced(new THREE.BoxGeometry(w - 0.1, 0.03, 0.06), M(P.goldWarm, { metalness: 0.6, roughness: 0.3 }), treads.map((t) => ({ p: [cx, t.top + 0.005, t.z - TREAD.run2 / 2 + 0.04] })))
    // 스테인리스 난간: 큰 계단 양옆 (위 손잡이 + 가운데 가로대 + 촘촘한 세로살)
    for (const x of [FLIGHT2.x0, FLIGHT2.x1]) {
      const a = new THREE.Vector3(x, MID_Y + 0.95, FLIGHT2.z1), b = new THREE.Vector3(x, TOP_Y + 0.95, FLIGHT2.z0)
      rod(a, b, 0.035, steel)
      rod(new THREE.Vector3(x, MID_Y + 0.45, FLIGHT2.z1), new THREE.Vector3(x, TOP_Y + 0.45, FLIGHT2.z0), 0.015, steel)
      const posts: Item[] = []
      for (let k = 0; k <= FLIGHT2.steps * 2; k++) {
        const t = k / (FLIGHT2.steps * 2)
        const z = FLIGHT2.z1 + (FLIGHT2.z0 - FLIGHT2.z1) * t
        const y = MID_Y + (TOP_Y - MID_Y) * t
        posts.push({ p: [x, y + 0.48, z] })
      }
      instanced(new THREE.CylinderGeometry(0.012, 0.012, 0.95, 6), steel, posts)
    }
    // 벽: 아래는 화강암, 위(꼭대기 높이 + 2.6 부터)는 밝은 유리 (하늘 빛)
    const WALL_TOP = TOP_Y + 2.6
    const sky = basic({ color: hex(P.passSky), side: THREE.DoubleSide })
    // 서쪽 벽
    plane(d, WALL_TOP, granite(d, WALL_TOP), x0, WALL_TOP / 2, (z0 + z1) / 2, Math.PI / 2)
    plane(d, ROOF_Y - WALL_TOP, sky, x0, (WALL_TOP + ROOF_Y) / 2, (z0 + z1) / 2, Math.PI / 2)
    // 동쪽 벽 (계단 1 입구 비움)
    const ea = FLIGHT1.z0 - z0, eb = z1 - FLIGHT1.z1, H1 = MID_Y + 3
    plane(ea, WALL_TOP, granite(ea, WALL_TOP), x1, WALL_TOP / 2, z0 + ea / 2, -Math.PI / 2)
    plane(eb, WALL_TOP, granite(eb, WALL_TOP), x1, WALL_TOP / 2, FLIGHT1.z1 + eb / 2, -Math.PI / 2)
    const fw = FLIGHT1.z1 - FLIGHT1.z0
    plane(fw, WALL_TOP - H1, granite(fw, WALL_TOP - H1), x1, H1 + (WALL_TOP - H1) / 2, (FLIGHT1.z0 + FLIGHT1.z1) / 2, -Math.PI / 2)
    plane(d, ROOF_Y - WALL_TOP, sky, x1, (WALL_TOP + ROOF_Y) / 2, (z0 + z1) / 2, -Math.PI / 2)
    // 남쪽 벽
    plane(w, ROOF_Y, granite(w, ROOF_Y), cx, ROOF_Y / 2, z1, Math.PI)
    // 유리 위 세로·가로 살
    const mull: Item[] = []
    for (let z = z0; z <= z1 + 0.01; z += 1.6) for (const x of [x0 + 0.03, x1 - 0.03]) mull.push({ p: [x, (WALL_TOP + ROOF_Y) / 2, z] })
    instanced(new THREE.BoxGeometry(0.06, ROOF_Y - WALL_TOP, 0.06), steel, mull)
    for (const x of [x0 + 0.03, x1 - 0.03]) box(0.08, 0.08, d, steel, x, WALL_TOP, (z0 + z1) / 2)
    // 반원통 유리 지붕 + 격자 갈비
    const R = w / 2
    const rg = new THREE.CylinderGeometry(R, R, d, 24, 1, true, -Math.PI / 2, Math.PI)
    rg.rotateX(-Math.PI / 2)
    mesh(rg, basic({ color: hex(P.passSky), side: THREE.DoubleSide }), cx, ROOF_Y, (z0 + z1) / 2)
    for (let z = z0; z <= z1 + 0.01; z += 1.6) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(R - 0.02, 0.035, 6, 24, Math.PI), steel)
      ring.position.set(cx, ROOF_Y, z)
      add(ring)
    }
    // 반원통 지붕 양 끝 반원 막음 (화강암)
    for (const [z, ry] of [[z0, 0], [z1, Math.PI]] as const) {
      const cap = new THREE.CircleGeometry(R, 24, 0, Math.PI)
      mesh(cap, granite(w, R), cx, ROOF_Y, z, ry)
    }
    for (let k = 1; k < 6; k++) {
      const a = (Math.PI * k) / 6
      box(0.05, 0.05, d, steel, cx + (R - 0.03) * Math.cos(a), ROOF_Y + (R - 0.03) * Math.sin(a), (z0 + z1) / 2)
    }
    // 북쪽 벽: 꼭대기 유리 양문 (→ 사랑홀 앞 광장) — 문 너머 TORCH TRINITY 파란 유리 · '정숙' 안내판
    const DW = 2.8, DH = 2.6, dx = (FLIGHT2.x0 + FLIGHT2.x1) / 2
    const lw = dx - DW / 2 - x0, rw = x1 - (dx + DW / 2)
    plane(lw, WALL_TOP, granite(lw, WALL_TOP), x0 + lw / 2, WALL_TOP / 2, z0)
    plane(rw, WALL_TOP, granite(rw, WALL_TOP), x1 - rw / 2, WALL_TOP / 2, z0)
    plane(DW, WALL_TOP - TOP_Y - DH, granite(DW, WALL_TOP - TOP_Y - DH), dx, TOP_Y + DH + (WALL_TOP - TOP_Y - DH) / 2, z0)
    plane(w, ROOF_Y - WALL_TOP, sky, cx, (WALL_TOP + ROOF_Y) / 2, z0)
    glassDoors(dx, TOP_Y, z0, DW, DH, 0)
    plane(2.6, 0.32, basic({ map: sign('사랑홀 앞 광장 ↑') }), dx, TOP_Y + DH + 0.35, z0 + 0.02)
    const plaza = tex(512, 512, (g, W, H) => {
      const s = g.createLinearGradient(0, 0, 0, H * 0.5)
      s.addColorStop(0, P.skyZenith)
      s.addColorStop(1, P.skyHorizon)
      g.fillStyle = s
      g.fillRect(0, 0, W, H)
      g.fillStyle = P.glassBlue
      g.fillRect(W * 0.45, 0, W * 0.55, H * 0.72)
      g.strokeStyle = P.steel
      g.lineWidth = 4
      for (let x = W * 0.5; x < W; x += W * 0.09) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H * 0.72); g.stroke() }
      g.fillStyle = P.passRedBase
      g.fillRect(W * 0.45, H * 0.62, W * 0.55, H * 0.1)
      g.fillStyle = P.facadeStone
      g.fillRect(0, H * 0.2, W * 0.45, H * 0.52)
      g.fillStyle = P.plazaPaving
      g.fillRect(0, H * 0.72, W, H * 0.28)
      // '정숙' 안내판
      g.fillStyle = P.white
      g.fillRect(W * 0.12, H * 0.42, W * 0.2, H * 0.3)
      g.fillStyle = P.passSignBlue
      g.font = `700 ${W * 0.06}px sans-serif`
      g.textAlign = 'center'
      g.fillText('정숙', W * 0.22, H * 0.5)
    })
    plane(DW + 0.4, DH + 0.4, basic({ map: plaza }), dx, TOP_Y + DH / 2, z0 - 1.2)
    for (const s of [-1, 1]) plane(1.2, DH + 0.4, M(P.passGraniteDark, { side: THREE.DoubleSide }), dx + s * (DW / 2 + 0.2), TOP_Y + DH / 2, z0 - 0.6, Math.PI / 2)
    flat(DW + 0.4, 1.2, M(P.plazaPaving), dx, TOP_Y - 0.001, z0 - 0.6)
    // 쉼 단에서 올려다보는 안내
    plane(2.6, 0.32, basic({ map: sign('↑ 사랑홀 앞 광장 · 로비') }), x0 + 0.03, TOP_Y + 1.6, FLIGHT2.z1 + 2.6, Math.PI / 2)
  }

  return {
    root: S,
    dispose() {
      S.traverse((o) => {
        const m = o as THREE.Mesh
        if (m.geometry) m.geometry.dispose()
        if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose())
        if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose()
      })
      own.forEach((t) => t.dispose())
    },
  }
}
