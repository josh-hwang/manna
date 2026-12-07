/**
 * 아바타 액세서리 (손 소품 · 가방 · 머리/얼굴 장식).
 * cup.ts 와 동일하게 캐시된 기하·재질을 사용해 씬/리렌더 누수 없이 각 메쉬(손·몸통·머리)의 자식으로 붙인다.
 */
import * as THREE from 'three'
import { PALETTE as P, hex } from '../palette'
import { armLocal, type BlockyCharacter } from './blocky'
import type { BagItemId, HandItemId, HeadItemId } from './wardrobe'

const HAND_ACC_NAME = 'acc-hand'
const BAG_ACC_NAME = 'acc-bag'
const HEAD_ACC_NAME = 'acc-head'
/** 왼손 (+x 쪽): 오른손 카페 음료(CUP_HAND = -1)와 겹치지 않게 한다 */
export const HAND_ACC_SIDE = 1
const GUITAR_NAME = 'acc-guitar'
/** 기타 기울기: 설 때는 목을 높이, 앉으면 무릎 위에 눕힌다 */
const GUITAR_TILT = { stand: 0.38, sit: 0.1 }
const HOLD_AX = -0.62
const HOLD_AZ = 0.14

const MAT = new Map<string, THREE.MeshStandardMaterial>()
const mat = (c: number, o?: THREE.MeshStandardMaterialParameters) => {
  const k = `${c}:${JSON.stringify(o ?? {})}`
  let m = MAT.get(k)
  if (!m) MAT.set(k, (m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.65, ...o })))
  return m
}
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d)
const cyl = (rt: number, rb: number, h: number, s = 12) => new THREE.CylinderGeometry(rt, rb, h, s)

const C: Record<string, THREE.BufferGeometry> = {}
const G = (k: string, fn: () => THREE.BufferGeometry) => (C[k] ??= fn())

function attachSingle(parent: THREE.Object3D, name: string, id: string | undefined, build: () => THREE.Object3D | null) {
  const prev = parent.children.find((c) => c.name === name)
  if (prev && prev.userData.accId === id) return
  if (prev) parent.remove(prev)
  if (!id || id === 'none') return
  const next = build()
  if (!next) return
  next.name = name
  next.userData.accId = id
  parent.add(next)
}

function buildHandItem(id: HandItemId): THREE.Group | null {
  const g = new THREE.Group()
  g.position.set(0, -0.56, 0)
  g.rotation.set(-HOLD_AX, 0, HAND_ACC_SIDE * HOLD_AZ, 'XZY')

  if (id === 'bible') {
    const cover = new THREE.Mesh(G('hb-cov', () => box(0.24, 0.06, 0.3)), mat(0x5b3924, { roughness: 0.7 }))
    const pages = new THREE.Mesh(G('hb-pag', () => box(0.21, 0.046, 0.27)), mat(0xf6efe2, { roughness: 0.85 }))
    const crossV = new THREE.Mesh(G('hb-cv', () => box(0.025, 0.008, 0.12)), mat(0xe3c76b, { metalness: 0.5, roughness: 0.35 }))
    const crossH = new THREE.Mesh(G('hb-ch', () => box(0.08, 0.008, 0.025)), mat(0xe3c76b, { metalness: 0.5, roughness: 0.35 }))
    pages.position.set(0.01, 0, 0)
    crossV.position.set(0, 0.032, -0.01)
    crossH.position.set(0, 0.032, -0.035)
    g.add(cover, pages, crossV, crossH)
    g.position.set(0, -0.57, 0.11)
    g.rotation.x -= 0.35
    return g
  }
  if (id === 'bulletin') {
    const sheet = new THREE.Mesh(G('bul-p', () => box(0.22, 0.02, 0.28)), mat(0xfaf6ed, { roughness: 0.85 }))
    const band = new THREE.Mesh(G('bul-b', () => box(0.222, 0.022, 0.045)), mat(0xc4476e, { roughness: 0.6 }))
    band.position.z = -0.06
    g.add(sheet, band)
    g.position.set(0, -0.57, 0.11)
    g.rotation.x -= 0.45
    return g
  }
  if (id === 'qtbook') {
    // 얇은 큐티책: 초록 표지 · 흰 제목 칸 · 삐져나온 책갈피 끈
    const cover = new THREE.Mesh(G('qt-c', () => box(0.23, 0.045, 0.29)), mat(hex(P.accQtCover), { roughness: 0.75 }))
    const pages = new THREE.Mesh(G('qt-p', () => box(0.215, 0.032, 0.27)), mat(hex(P.accQtPage), { roughness: 0.9 }))
    const title = new THREE.Mesh(G('qt-t', () => box(0.14, 0.008, 0.07)), mat(hex(P.accQtPage)))
    const ribbon = new THREE.Mesh(G('qt-r', () => box(0.022, 0.008, 0.36)), mat(hex(P.accQtRibbon)))
    pages.position.x = 0.012
    title.position.set(0, 0.024, -0.05)
    ribbon.position.set(0.075, 0.024, 0.03)
    g.add(cover, pages, title, ribbon)
    g.position.set(0, -0.57, 0.11)
    g.rotation.x -= 0.4
    return g
  }
  if (id === 'snack') {
    // 과자 봉지: 주황 봉지 · 노란 상표 · 열린 위쪽으로 보이는 과자
    const bag = new THREE.Mesh(G('sn-b', () => box(0.21, 0.25, 0.1)), mat(hex(P.accSnackBag), { roughness: 0.4 }))
    const label = new THREE.Mesh(G('sn-l', () => box(0.15, 0.1, 0.106)), mat(hex(P.accSnackLabel), { roughness: 0.5 }))
    const seam = new THREE.Mesh(G('sn-s', () => box(0.23, 0.022, 0.07)), mat(hex(P.accSnackLabel), { roughness: 0.5 }))
    bag.position.set(0, 0.08, 0.11)
    label.position.set(0, 0.08, 0.11)
    seam.position.set(0, -0.05, 0.11)
    g.add(bag, label, seam)
    for (const [x, y, rz] of [[-0.055, 0.215, 0.5], [0.01, 0.23, -0.2], [0.06, 0.21, 0.9]] as const) {
      const chip = new THREE.Mesh(G('sn-c', () => cyl(0.045, 0.045, 0.014, 10).rotateX(Math.PI / 2)), mat(hex(P.accSnackChip)))
      chip.position.set(x, y, 0.11)
      chip.rotation.y = rz
      g.add(chip)
    }
    return g
  }
  if (id === 'phone') {
    // 화면(-z)은 얼굴 쪽, 카메라(+z)는 바깥쪽
    const body = new THREE.Mesh(G('ph-b', () => box(0.15, 0.28, 0.024)), mat(hex(P.accPhoneBody), { roughness: 0.35 }))
    const screen = new THREE.Mesh(G('ph-s', () => box(0.128, 0.244, 0.006)), mat(hex(P.accPhoneScreen), { emissive: hex(P.accPhoneScreen), emissiveIntensity: 0.55, roughness: 0.2 }))
    const lens = new THREE.Mesh(G('ph-l', () => box(0.05, 0.05, 0.01)), mat(hex(P.accPhoneLens), { metalness: 0.5, roughness: 0.3 }))
    body.position.set(0, 0.12, 0.07)
    screen.position.set(0, 0.12, 0.057)
    lens.position.set(0.035, 0.215, 0.085)
    g.add(body, screen, lens)
    g.rotateX(0.3)
    return g
  }
  if (id === 'guitar') {
    // 통기타: 왼손이 목을 잡고 몸통은 배 앞에 비스듬히 온다 (목 방향 = 기타의 +x)
    const top = mat(hex(P.accGuitarTop), { roughness: 0.5 })
    const side = mat(hex(P.accGuitarSide), { roughness: 0.6 })
    const dark = mat(hex(P.accGuitarDark), { roughness: 0.6 })
    const disc = (r: number, d: number) => cyl(r, r, d, 20).rotateX(Math.PI / 2)
    const part = (k: string, geo: () => THREE.BufferGeometry, m: THREE.Material, x: number, z = 0) => {
      const o = new THREE.Mesh(G(k, geo), m)
      o.position.set(x, 0, z)
      g.add(o)
    }
    part('gt-l', () => disc(0.2, 0.1), side, -0.45)
    part('gt-u', () => disc(0.15, 0.1), side, -0.24)
    part('gt-lt', () => disc(0.185, 0.012), top, -0.45, 0.05)
    part('gt-ut', () => disc(0.135, 0.012), top, -0.24, 0.05)
    part('gt-h', () => disc(0.055, 0.008), dark, -0.31, 0.058)
    part('gt-b', () => box(0.03, 0.13, 0.016), dark, -0.5, 0.06)
    part('gt-n', () => box(0.46, 0.05, 0.035), dark, 0.07, 0.045)
    part('gt-hd', () => box(0.13, 0.085, 0.03), side, 0.355, 0.045)
    part('gt-s', () => box(0.78, 0.016, 0.006), mat(hex(P.accGuitarString)), -0.11, 0.07)
    // 안쪽 묶음을 따로 두어 앉을 때 무릎 위로 올린다 (adjustGuitar)
    const body = new THREE.Group()
    body.name = GUITAR_NAME
    body.add(...g.children)
    g.add(body)
    g.position.set(0, -0.56, 0.04)
    body.rotation.z = GUITAR_TILT.stand
    return g
  }
  if (id === 'bouquet') {
    const wrap = new THREE.Mesh(G('bq-w', () => cyl(0.14, 0.03, 0.28, 12)), mat(0xd8c3a5, { roughness: 0.85 }))
    wrap.position.set(0, 0.04, 0.09)
    wrap.rotation.x = 0.25
    const ribbon = new THREE.Mesh(G('bq-r', () => cyl(0.055, 0.045, 0.035, 10)), mat(0xc4476e))
    ribbon.position.set(0, -0.02, 0.07)
    ribbon.rotation.x = 0.25
    g.add(wrap, ribbon)
    const leaf = new THREE.Mesh(G('bq-l', () => box(0.22, 0.05, 0.22)), mat(0x75a468))
    leaf.position.set(0, 0.17, 0.12)
    g.add(leaf)
    for (const [fx, fy, fz, col] of [
      [-0.06, 0.22, 0.1, 0xf2a7b8], [0.06, 0.22, 0.11, 0xf4dc6e],
      [0, 0.25, 0.14, 0xb9a6dc], [0, 0.2, 0.18, 0xfbf8f2],
    ] as const) {
      const fl = new THREE.Mesh(G('bq-f', () => new THREE.SphereGeometry(0.058, 10, 8)), mat(col))
      fl.position.set(fx, fy, fz)
      g.add(fl)
    }
    return g
  }
  if (id === 'tambourine') {
    const rim = new THREE.Mesh(G('tb-r', () => new THREE.TorusGeometry(0.13, 0.022, 10, 18)), mat(0xc29a64))
    const drum = new THREE.Mesh(G('tb-d', () => cyl(0.125, 0.125, 0.015, 18).rotateX(Math.PI / 2)), mat(0xf6efe2))
    g.add(rim, drum)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      const jg = new THREE.Mesh(G('tb-j', () => cyl(0.024, 0.024, 0.012, 8)), mat(0xf3d892, { metalness: 0.7, roughness: 0.25 }))
      jg.position.set(Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0)
      g.add(jg)
    }
    g.position.set(0, -0.56, 0.12)
    return g
  }
  if (id === 'lantern') {
    const cap = new THREE.Mesh(G('lt-c', () => cyl(0.05, 0.1, 0.07, 8)), mat(0x9a7246, { metalness: 0.5, roughness: 0.4 }))
    const glow = new THREE.Mesh(
      G('lt-g', () => cyl(0.075, 0.075, 0.15, 8)),
      mat(0xffe79c, { emissive: 0xffc65c, emissiveIntensity: 0.85, roughness: 0.25 }),
    )
    const base = new THREE.Mesh(G('lt-b', () => cyl(0.095, 0.085, 0.04, 8)), mat(0x9a7246, { metalness: 0.5, roughness: 0.4 }))
    const handle = new THREE.Mesh(G('lt-h', () => new THREE.TorusGeometry(0.06, 0.01, 6, 12, Math.PI)), mat(0xc9a24a, { metalness: 0.6 }))
    cap.position.y = -0.04
    glow.position.y = -0.14
    base.position.y = -0.23
    handle.position.y = 0
    g.add(cap, glow, base, handle)
    g.position.set(0, -0.55, 0.1)
    return g
  }
  return null
}

function buildBagItem(id: BagItemId): THREE.Group | null {
  const g = new THREE.Group()
  if (id === 'ecobag') {
    const bag = new THREE.Mesh(G('eb-b', () => box(0.09, 0.34, 0.26)), mat(0xf3ede0, { roughness: 0.85 }))
    const stripe = new THREE.Mesh(G('eb-s', () => box(0.094, 0.08, 0.14)), mat(0x5a4a3c, { roughness: 0.7 }))
    const strap = new THREE.Mesh(G('eb-st', () => box(0.04, 0.36, 0.04)), mat(0xdfd3be))
    bag.position.set(0.32, -0.12, -0.03)
    stripe.position.set(0.32, -0.12, -0.03)
    strap.position.set(0.28, 0.16, -0.02)
    g.add(bag, stripe, strap)
    return g
  }
  if (id === 'pouch') {
    const body = new THREE.Mesh(G('pc-b', () => box(0.09, 0.2, 0.22)), mat(0x8f9e8b, { roughness: 0.8 }))
    const flap = new THREE.Mesh(G('pc-f', () => box(0.096, 0.08, 0.222)), mat(0xdfd4be))
    body.position.set(0.3, -0.22, 0.02)
    flap.position.set(0.3, -0.16, 0.02)
    g.add(body, flap)
    return g
  }
  if (id === 'backpack') {
    const pack = new THREE.Mesh(G('bp-m', () => box(0.42, 0.48, 0.22)), mat(0x334866, { roughness: 0.8 }))
    const pocket = new THREE.Mesh(G('bp-p', () => box(0.34, 0.22, 0.07)), mat(0xc29a64, { roughness: 0.75 }))
    const top = new THREE.Mesh(G('bp-t', () => box(0.36, 0.06, 0.18)), mat(0x334866))
    pack.position.set(0, 0.02, -0.25)
    pocket.position.set(0, -0.09, -0.37)
    top.position.set(0, 0.27, -0.24)
    g.add(pack, pocket, top)
    return g
  }
  if (id === 'crossbag') {
    const strap = new THREE.Mesh(G('cb-s', () => box(0.62, 0.055, 0.33)), mat(0x784e32))
    strap.rotation.z = -0.68
    strap.position.set(0.02, 0.02, 0)
    const bag = new THREE.Mesh(G('cb-b', () => box(0.11, 0.24, 0.24)), mat(0x784e32, { roughness: 0.65 }))
    const buckle = new THREE.Mesh(G('cb-k', () => box(0.116, 0.045, 0.06)), mat(0xd8b467, { metalness: 0.6 }))
    bag.position.set(0.28, -0.18, -0.04)
    buckle.position.set(0.28, -0.15, -0.04)
    g.add(strap, bag, buckle)
    return g
  }
  if (id === 'angel_wings') {
    for (const s of [-1, 1]) {
      const wg = new THREE.Group()
      const upper = new THREE.Mesh(G('wg-u', () => box(0.46, 0.26, 0.06)), mat(0xffffff, { emissive: 0xf7e5b7, emissiveIntensity: 0.18 }))
      const mid = new THREE.Mesh(G('wg-m', () => box(0.34, 0.22, 0.055)), mat(0xffffff, { emissive: 0xf7e5b7, emissiveIntensity: 0.14 }))
      const low = new THREE.Mesh(G('wg-l', () => box(0.2, 0.16, 0.05)), mat(0xfbf8f2))
      upper.position.set(s * 0.28, 0.14, 0)
      mid.position.set(s * 0.22, -0.02, 0)
      low.position.set(s * 0.14, -0.14, 0)
      wg.position.set(s * 0.08, 0.05, -0.2)
      wg.rotation.y = -s * 0.32
      wg.add(upper, mid, low)
      g.add(wg)
    }
    return g
  }
  return null
}

function buildHeadItem(id: HeadItemId): THREE.Group | null {
  const g = new THREE.Group()
  if (id === 'glasses') {
    const rim = mat(0x2b2623, { metalness: 0.4, roughness: 0.3 })
    const lens = mat(0xcfe0ea, { transparent: true, opacity: 0.45, roughness: 0.1 })
    for (const s of [-1, 1]) {
      const f = new THREE.Mesh(G('gl-r', () => new THREE.TorusGeometry(0.08, 0.014, 6, 14)), rim)
      const l = new THREE.Mesh(G('gl-l', () => cyl(0.072, 0.072, 0.008, 14).rotateX(Math.PI / 2)), lens)
      f.position.set(s * 0.11, 0.02, 0.265)
      l.position.set(s * 0.11, 0.02, 0.26)
      g.add(f, l)
    }
    const bridge = new THREE.Mesh(G('gl-b', () => box(0.07, 0.015, 0.015)), rim)
    bridge.position.set(0, 0.025, 0.265)
    g.add(bridge)
    return g
  }
  if (id === 'sprout') {
    const stem = new THREE.Mesh(G('sp-s', () => cyl(0.015, 0.018, 0.16, 8)), mat(0x5c9c44))
    stem.position.set(0, 0.39, 0)
    for (const s of [-1, 1]) {
      const leaf = new THREE.Mesh(G('sp-l', () => box(0.13, 0.035, 0.07)), mat(0x88cc5a))
      leaf.position.set(s * 0.07, 0.46, 0)
      leaf.rotation.z = s * 0.38
      g.add(leaf)
    }
    g.add(stem)
    return g
  }
  if (id === 'beret') {
    const cap = new THREE.Mesh(G('br-c', () => cyl(0.28, 0.31, 0.12, 16)), mat(0x7a3b48, { roughness: 0.9 }))
    const band = new THREE.Mesh(G('br-b', () => cyl(0.27, 0.27, 0.04, 16)), mat(0x52242e))
    const tip = new THREE.Mesh(G('br-t', () => box(0.03, 0.06, 0.03)), mat(0x52242e))
    cap.position.set(0.03, 0.36, -0.02)
    cap.rotation.z = -0.14
    band.position.set(0, 0.3, 0)
    tip.position.set(0.04, 0.43, -0.02)
    g.add(band, cap, tip)
    return g
  }
  if (id === 'beanie') {
    const cuff = new THREE.Mesh(G('bn-c', () => box(0.56, 0.1, 0.56)), mat(0xf5ede0, { roughness: 0.95 }))
    const dome = new THREE.Mesh(G('bn-d', () => cyl(0.22, 0.28, 0.22, 16)), mat(0xc4874b, { roughness: 0.9 }))
    const pom = new THREE.Mesh(G('bn-p', () => new THREE.SphereGeometry(0.085, 10, 8)), mat(0xf5ede0))
    cuff.position.set(0, 0.3, 0)
    dome.position.set(0, 0.43, 0)
    pom.position.set(0, 0.57, 0)
    g.add(cuff, dome, pom)
    return g
  }
  if (id === 'flower_crown') {
    const vine = new THREE.Mesh(G('fc-v', () => new THREE.TorusGeometry(0.285, 0.022, 8, 20).rotateX(Math.PI / 2)), mat(0x6fae6a))
    vine.position.set(0, 0.32, 0)
    g.add(vine)
    const cols = [0xf2a7b8, 0xf4dc6e, 0xfbf8f2, 0xb9a6dc, 0x9ccbe8]
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      const fl = new THREE.Mesh(G('fc-f', () => new THREE.SphereGeometry(0.052, 8, 6)), mat(cols[i % cols.length]))
      fl.position.set(Math.cos(a) * 0.29, 0.33, Math.sin(a) * 0.29)
      g.add(fl)
    }
    return g
  }
  if (id === 'halo') {
    const ring = new THREE.Mesh(
      G('hl-r', () => new THREE.TorusGeometry(0.22, 0.028, 10, 24).rotateX(Math.PI / 2)),
      mat(0xffd966, { emissive: 0xffe484, emissiveIntensity: 0.75, metalness: 0.5, roughness: 0.25 }),
    )
    ring.position.set(0, 0.52, 0)
    g.add(ring)
    return g
  }
  return null
}

export function equipHandAccessory(ch: BlockyCharacter, handId?: HandItemId): void {
  const handMesh = ch.userData.arms.find(([, , s]) => s === HAND_ACC_SIDE)![1]
  attachSingle(handMesh, HAND_ACC_NAME, handId, () => (handId ? buildHandItem(handId) : null))
}

export function equipBagAccessory(ch: BlockyCharacter, bagId?: BagItemId): void {
  attachSingle(ch.userData.torsoMesh, BAG_ACC_NAME, bagId, () => (bagId ? buildBagItem(bagId) : null))
}

export function equipHeadAccessory(ch: BlockyCharacter, headId?: HeadItemId): void {
  attachSingle(ch.userData.headMesh, HEAD_ACC_NAME, headId, () => (headId ? buildHeadItem(headId) : null))
}

const _m = new THREE.Matrix4()
/** 손 소품을 든 왼팔을 앞으로 자연스럽게 들어 유지한다 */
export function holdAccessoryArm(ch: BlockyCharacter): void {
  for (const [a, h, s] of ch.userData.arms) {
    if (s !== HAND_ACC_SIDE) continue
    armLocal(s, HOLD_AX, HOLD_AZ, _m)
    a.matrix.copy(_m)
    h.matrix.copy(_m)
  }
}

/** 기타는 커서 자세에 맞춘다: 앉으면 허벅지에 파묻히지 않게 올리고, 두 손을 쓰는 표현(기도·찬양 등) 동안은 잠시 내려놓는다 */
export function adjustGuitar(ch: BlockyCharacter, sitting: boolean, emoting: boolean): void {
  const guitar = ch.getObjectByName(GUITAR_NAME)
  if (!guitar) return
  guitar.visible = !emoting
  guitar.position.y = sitting ? 0.17 : 0
  guitar.rotation.z = sitting ? GUITAR_TILT.sit : GUITAR_TILT.stand
}
