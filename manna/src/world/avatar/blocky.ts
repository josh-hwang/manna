/**
 * 블록(레고) 스타일 사람 — docs/reference/sarang_hall.html 의
 * pixTex · FACES · blockGeos · L · armLocal · blockyCharacter · walkPose 이식.
 * 모양 수치는 레퍼런스와 동일하게 유지한다.
 */
import * as THREE from 'three'
import type { Emote } from '../../state/player'
import type { HairStyleId, OutfitPattern } from './wardrobe'

// ---------- 픽셀 텍스처 ----------
const PX = 4 // 픽셀아트 배율
export type Paint = (x: number, y: number, w: number, h: number, col: string) => void

export function pixTex(w: number, h: number, draw: (p: Paint) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = w * PX
  c.height = h * PX
  const g = c.getContext('2d')!
  const p: Paint = (x, y, ww, hh, col) => {
    g.fillStyle = col
    g.fillRect(x * PX, y * PX, ww * PX, hh * PX)
  }
  draw(p)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.magFilter = THREE.NearestFilter
  t.minFilter = THREE.LinearMipmapLinearFilter
  return t
}

// ---------- 얼굴 (32x32, 흰 바탕 → 재질 color로 피부톤) ----------
const INK = '#2a1d17', BROW = '#4a3426', PINK = '#e8a0a0', MOUTH = '#6b2a2a', TONGUE = '#e07a7a'
function eyesOpen(p: Paint, lash?: boolean) {
  for (const [x, y] of [[7, 12], [19, 12]]) {
    p(x, y, 6, 6, INK); p(x + 1, y + 1, 4, 4, '#ffffff'); p(x + 2, y + 2, 3, 4, INK); p(x + 2, y + 2, 1, 1, '#ffffff')
    if (lash) { p(x - 1, y, 1, 2, INK); p(x + 6, y, 1, 2, INK) }
  }
}
function brows(p: Paint, dy = 0) { p(7, 9 + dy, 6, 1, BROW); p(19, 9 + dy, 6, 1, BROW) }
function smile(p: Paint) { p(12, 22, 1, 1, INK); p(13, 23, 6, 1, INK); p(19, 22, 1, 1, INK) }
function happyEyes(p: Paint) {
  for (const [x, y] of [[7, 15], [19, 15]]) {
    p(x, y, 1, 1, INK); p(x + 1, y - 1, 1, 1, INK); p(x + 2, y - 2, 2, 1, INK); p(x + 4, y - 1, 1, 1, INK); p(x + 5, y, 1, 1, INK)
  }
}
function closedEyes(p: Paint) { p(7, 15, 6, 1, INK); p(19, 15, 6, 1, INK); p(7, 14, 1, 1, INK); p(12, 14, 1, 1, INK); p(19, 14, 1, 1, INK); p(24, 14, 1, 1, INK) }
function cheeks(p: Paint) { p(4, 19, 4, 2, PINK); p(24, 19, 4, 2, PINK) }

export const FACES = {
  smile: (p: Paint) => { brows(p); eyesOpen(p); smile(p) },
  grin: (p: Paint) => { brows(p, -1); eyesOpen(p); p(12, 21, 8, 4, MOUTH); p(13, 21, 6, 1, '#ffffff'); p(14, 23, 4, 2, TONGUE) },
  joy: (p: Paint) => { brows(p, -1); happyEyes(p); p(12, 21, 8, 3, MOUTH); p(14, 23, 4, 1, TONGUE); cheeks(p) },
  pray: (p: Paint) => { brows(p, 1); closedEyes(p); p(14, 23, 4, 1, INK) },
  sing: (p: Paint) => { brows(p, -1); happyEyes(p); p(14, 20, 4, 5, MOUTH); p(15, 23, 2, 1, TONGUE) },
  wink: (p: Paint) => {
    brows(p)
    const [x, y] = [7, 12]
    p(x, y, 6, 6, INK); p(x + 1, y + 1, 4, 4, '#ffffff'); p(x + 2, y + 2, 3, 4, INK)
    p(19, 15, 6, 1, INK); p(24, 14, 1, 1, INK); smile(p); cheeks(p)
  },
  glasses: (p: Paint) => { brows(p, -1); p(6, 11, 8, 8, INK); p(7, 12, 6, 6, '#ffffff'); p(18, 11, 8, 8, INK); p(19, 12, 6, 6, '#ffffff'); p(14, 13, 4, 1, INK); p(9, 14, 2, 2, INK); p(21, 14, 2, 2, INK); smile(p) },
  calm: (p: Paint) => { brows(p); p(9, 14, 2, 3, INK); p(21, 14, 2, 3, INK); p(14, 22, 4, 1, INK) },
  blush: (p: Paint) => { brows(p); eyesOpen(p, true); smile(p); cheeks(p) },
  gentle: (p: Paint) => { brows(p, 1); happyEyes(p); smile(p) },
  /** 꾸벅꾸벅 조는 얼굴: 처진 눈썹 · 아래로 감은 눈 · 살짝 벌린 입 (앉아 쉬는 사람 전용, 무작위 얼굴에는 안 나온다) */
  doze: (p: Paint) => {
    p(7, 10, 5, 1, BROW); p(20, 10, 5, 1, BROW)
    for (const x of [7, 19]) { p(x, 15, 1, 1, INK); p(x + 1, 16, 4, 1, INK); p(x + 5, 15, 1, 1, INK) }
    p(14, 22, 3, 2, MOUTH)
  },
}
export type FaceKey = keyof typeof FACES
/** 무작위로 고르는 얼굴 (순서·개수가 바뀌면 모든 사람 얼굴이 바뀌므로 그대로 둔다) */
export const FACE_KEYS: FaceKey[] = ['smile', 'grin', 'joy', 'pray', 'sing', 'wink', 'glasses', 'calm', 'blush', 'gentle']

export const SKINS = ['#f4d6b8', '#efcaa6', '#e6bc95', '#ddb088']
export const HAIRS = ['#1a1512', '#1a1512', '#251b16', '#33241b', '#4a3426', '#6e6a66', '#a9a59f']
export const PANTS = ['#1f2433', '#2b2b2e', '#3a3530', '#4f4a44', '#b9a988', '#24324a']

// ---------- 생김새 ----------
export interface AvatarLook { face: FaceKey; skin: string; hair: string; long: number; fringe: boolean; pants: string; hairStyle?: HairStyleId }

/** FNV-1a 32bit */
function hash(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}
/** mulberry32 */
function rng(seed: number): () => number {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** userId 해시로 결정적 생성 — 같은 사람은 항상 같은 얼굴/머리 (레퍼런스 randomPerson 분포) */
export function defaultLook(userId: string): AvatarLook {
  const r = rng(hash(userId))
  const pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)]
  const longHair = r() < 0.5
  return {
    face: pick(FACE_KEYS),
    skin: pick(SKINS),
    hair: pick(HAIRS.slice(0, 5)),
    long: longHair ? 0.55 + r() * 0.3 : r() < 0.5 ? 0.42 : 0.3,
    fringe: r() < 0.6,
    pants: pick(PANTS),
  }
}

// ---------- 기하 (피벗 포함) ----------
export interface BlockGeos {
  head: THREE.BoxGeometry; torso: THREE.BoxGeometry; arm: THREE.BoxGeometry; hand: THREE.BoxGeometry
  leg: THREE.BoxGeometry; foot: THREE.BoxGeometry; skirt: THREE.BoxGeometry; hairTop: THREE.BoxGeometry
  hairBack: THREE.BoxGeometry; fringe: THREE.BoxGeometry; hairSide: THREE.BoxGeometry
}
let BG: BlockGeos | null = null
export function blockGeos(): BlockGeos {
  if (BG) return BG
  const B = (w: number, h: number, d: number, ty = 0, tz = 0) => {
    const g = new THREE.BoxGeometry(w, h, d)
    g.translate(0, ty, tz)
    return g
  }
  BG = {
    head: B(0.5, 0.5, 0.5), torso: B(0.52, 0.6, 0.3), arm: B(0.17, 0.5, 0.17, -0.25), hand: B(0.15, 0.12, 0.15, -0.56),
    leg: B(0.24, 0.6, 0.26, -0.3), foot: B(0.25, 0.1, 0.32, -0.62, 0.03),
    skirt: B(0.6, 0.34, 0.36), hairTop: B(0.55, 0.14, 0.55), hairBack: B(0.55, 1, 0.1, -0.5), fringe: B(0.55, 0.1, 0.06), hairSide: B(0.06, 1, 0.4, -0.5),
  }
  return BG
}

const T = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z)
export const L = {
  head: T(0, 1.47, 0), torso: T(0, 0.92, 0),
  legL: T(-0.13, 0.62, 0), legR: T(0.13, 0.62, 0), skirt: T(0, 0.5, 0),
  hairTop: T(0, 1.78, 0), fringe: T(0, 1.67, 0.27),
}
export const POSES = { down: [0, 0.06], raise: [-2.75, 0.28], pray: [-1.25, 0.5], book: [-1.0, 0.12], clap: [-1.2, 0.42] } as const

const _rz = new THREE.Matrix4(), _rx = new THREE.Matrix4()
export function armLocal(side: number, ax: number, az: number, out = new THREE.Matrix4()): THREE.Matrix4 {
  out.makeTranslation(side * 0.345, 1.18, 0)
  out.multiply(_rz.makeRotationZ(-side * az))
  out.multiply(_rx.makeRotationX(ax))
  return out
}
export const hairBackLocal = (len: number) => T(0, 1.78, -0.27).multiply(new THREE.Matrix4().makeScale(1, len, 1))
export const hairSideLocal = (s: number, len: number) => T(s * 0.275, 1.72, -0.05).multiply(new THREE.Matrix4().makeScale(1, len, 1))

// ---------- 공용 재질 (캐시) ----------
const FACE_TEX: Partial<Record<FaceKey, THREE.CanvasTexture>> = {}
export function faceTexture(k: FaceKey): THREE.CanvasTexture {
  return (FACE_TEX[k] ??= pixTex(32, 32, (p) => { p(0, 0, 32, 32, '#ffffff'); FACES[k](p) }))
}

/** 의복 몸통 앞면 (32x40): 패턴(robe·shirt·hoodie·denim·vest·knit·hanbok)별로 다르게 그린다 */
function drawOutfit(body: string, accent: string, pattern: OutfitPattern = 'robe'): (p: Paint) => void {
  return (p) => {
    p(0, 0, 32, 40, body)
    if (pattern === 'shirt') {
      // 셔츠 카라 + 넥타이
      p(9, 0, 5, 4, accent); p(18, 0, 5, 4, accent)
      p(14, 3, 4, 24, accent); p(15, 27, 2, 3, accent)
    } else if (pattern === 'hoodie') {
      // 후드 끈 + 앞 캥거루 주머니 + 소매/밑단 립
      p(11, 2, 2, 12, accent); p(19, 2, 2, 12, accent)
      p(6, 24, 20, 11, accent); p(7, 25, 18, 9, body)
      p(0, 36, 32, 4, accent)
    } else if (pattern === 'denim') {
      // 청재킷 라펠 + 흰 이너티 + 가슴 포켓/단추
      p(11, 0, 10, 36, accent)
      p(9, 2, 3, 18, '#36557d'); p(20, 2, 3, 18, '#36557d')
      p(3, 12, 6, 7, '#36557d'); p(23, 12, 6, 7, '#36557d')
    } else if (pattern === 'vest') {
      // 흰 셔츠 위 V넥 봉사 조끼 + 왼쪽 가슴 명찰
      p(0, 8, 32, 32, accent)
      p(10, 0, 12, 11, body)
      p(20, 14, 7, 4, '#faf6ed')
    } else if (pattern === 'knit') {
      // 성탄 노르딕 눈꽃 스웨터
      p(0, 0, 32, 4, accent); p(0, 36, 32, 4, accent)
      p(0, 11, 32, 3, accent); p(0, 24, 32, 3, accent)
      for (const x of [5, 15, 25]) {
        p(x, 16, 2, 6, '#faf6ed'); p(x - 2, 18, 6, 2, '#faf6ed')
      }
    } else if (pattern === 'hanbok') {
      // 한복 동정 + 긴 고름
      p(11, 0, 10, 4, '#faf6ed')
      p(10, 3, 4, 9, accent); p(18, 3, 4, 9, accent)
      p(16, 10, 4, 24, accent); p(12, 12, 4, 18, '#e3c76b')
    } else {
      p(10, 0, 12, 3, accent) // 깃
      p(14, 3, 4, 37, accent) // 가운데 띠
      for (let y = 8; y < 38; y += 7) { p(11, y, 2, 2, accent); p(19, y, 2, 2, accent) } // 단추
    }
  }
}
const OUT_MAT: Record<string, THREE.Material[]> = {}
/** BoxGeometry 6면 재질 [+x,-x,+y,-y,+z(앞),-z] — 레퍼런스 OUT_MAT 과 같은 배열 */
export function outfitMaterials(body: string, accent: string, pattern: OutfitPattern = 'robe'): THREE.Material[] {
  const k = `${body}:${accent}:${pattern}`
  if (OUT_MAT[k]) return OUT_MAT[k]
  const side = new THREE.MeshStandardMaterial({ color: body, roughness: 0.85 })
  const front = new THREE.MeshStandardMaterial({ map: pixTex(32, 40, drawOutfit(body, accent, pattern)), roughness: 0.85 })
  return (OUT_MAT[k] = [side, side, side, side, front, side])
}
let FOOT_MAT: THREE.MeshStandardMaterial | null = null

// ---------- 단일 캐릭터 ----------
type Limb = [THREE.Mesh, THREE.Mesh, number]
export interface BlockyCharacter extends THREE.Group {
  userData: {
    arms: Limb[]
    legs: Limb[]
    shins: Limb[]
    body: THREE.Group
    headMesh: THREE.Mesh
    torsoMesh: THREE.Mesh
    headMat: THREE.MeshStandardMaterial
    face: FaceKey
    owned: THREE.Material[]
  }
}

/** 레퍼런스 blockyCharacter(p) — 의복 색/패턴·헤어 스타일 커스터마이징 지원 */
export function blockyCharacter(look: AvatarLook, outfit: { body: string; accent: string; pattern?: OutfitPattern }): BlockyCharacter {
  const G = blockGeos()
  const root = new THREE.Group() as BlockyCharacter
  const g = new THREE.Group() // 걷기 bob·무릎 꿇기용 몸 그룹
  root.add(g)
  const sk = new THREE.MeshStandardMaterial({ color: look.skin, roughness: 0.8 })
  const headMat = new THREE.MeshStandardMaterial({ color: look.skin, map: faceTexture(look.face), roughness: 0.8 })
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], m: THREE.Matrix4) => {
    const mesh = new THREE.Mesh(geo, mat)
    mesh.matrixAutoUpdate = false
    mesh.matrix.copy(m)
    g.add(mesh)
    return mesh
  }
  const headMesh = add(G.head, [sk, sk, sk, sk, headMat, sk], L.head)
  const torsoMesh = add(G.torso, outfitMaterials(outfit.body, outfit.accent, outfit.pattern ?? 'robe'), L.torso)
  const armM = new THREE.MeshStandardMaterial({ color: outfit.body, roughness: 0.85 })
  const legM = new THREE.MeshStandardMaterial({ color: look.pants, roughness: 0.85 })
  const hm = new THREE.MeshStandardMaterial({ color: look.hair, roughness: 0.7 })
  FOOT_MAT ??= new THREE.MeshStandardMaterial({ color: 0x2a211c })
  const arms: Limb[] = [-1, 1].map((s) => {
    const a = add(G.arm, armM, armLocal(s, 0, 0.06))
    const h = add(G.hand, sk, armLocal(s, 0, 0.06))
    return [a, h, s]
  })
  const legs: Limb[] = [-1, 1].map((s) => {
    const lm = s < 0 ? L.legL : L.legR
    return [add(G.leg, legM, lm), add(G.foot, FOOT_MAT!, lm), s]
  })
  const hairStyle = look.hairStyle ?? (look.long >= 0.55 ? 'long' : look.long >= 0.4 ? 'bob' : 'short')
  add(G.hairTop, hm, L.hairTop)
  if (hairStyle === 'bob') {
    add(G.hairBack, hm, hairBackLocal(0.62))
    for (const s of [-1, 1]) add(G.hairSide, hm, hairSideLocal(s, 0.56))
    if (look.fringe) add(G.fringe, hm, L.fringe)
  } else if (hairStyle === 'long') {
    add(G.hairBack, hm, hairBackLocal(1.12))
    for (const s of [-1, 1]) add(G.hairSide, hm, hairSideLocal(s, 0.72))
    if (look.fringe) add(G.fringe, hm, L.fringe)
  } else if (hairStyle === 'parted') {
    add(G.hairBack, hm, hairBackLocal(0.36))
    add(G.hairTop, hm, T(0, 1.84, 0.02).multiply(new THREE.Matrix4().makeScale(0.92, 0.7, 0.92)))
    for (const s of [-1, 1]) {
      add(G.fringe, hm, T(s * 0.14, 1.66, 0.27).multiply(new THREE.Matrix4().makeRotationZ(-s * 0.18)).multiply(new THREE.Matrix4().makeScale(0.45, 1.1, 1)))
    }
  } else if (hairStyle === 'ponytail') {
    add(G.hairBack, hm, hairBackLocal(0.34))
    add(G.hairBack, hm, T(0, 1.62, -0.34).multiply(new THREE.Matrix4().makeRotationX(0.28)).multiply(new THREE.Matrix4().makeScale(0.34, 0.62, 1.1)))
    if (look.fringe) add(G.fringe, hm, L.fringe)
  } else if (hairStyle === 'twintails') {
    add(G.hairBack, hm, hairBackLocal(0.36))
    for (const s of [-1, 1]) {
      add(G.hairSide, hm, hairSideLocal(s, 0.38))
      add(G.hairSide, hm, T(s * 0.33, 1.56, -0.06).multiply(new THREE.Matrix4().makeRotationZ(s * 0.12)).multiply(new THREE.Matrix4().makeScale(1.7, 0.68, 0.35)))
    }
    if (look.fringe) add(G.fringe, hm, L.fringe)
  } else if (hairStyle === 'bun') {
    add(G.hairBack, hm, hairBackLocal(0.32))
    add(G.hairTop, hm, T(0, 1.62, -0.34).multiply(new THREE.Matrix4().makeScale(0.45, 1.5, 0.4)))
    if (look.fringe) add(G.fringe, hm, L.fringe)
  } else {
    add(G.hairBack, hm, hairBackLocal(Math.min(look.long, 0.36)))
    if (look.fringe) add(G.fringe, hm, L.fringe)
  }
  // 앉을 때만 보이는 정강이 + 발 (무릎 아래로 내려온다)
  const shins: Limb[] = [-1, 1].map((s) => {
    const sh = add(G.leg, legM, L.legL), ft = add(G.foot, FOOT_MAT!, L.legL)
    sh.visible = ft.visible = false
    return [sh, ft, s]
  })
  root.userData = { arms, legs, shins, body: g, headMesh, torsoMesh, headMat, face: look.face, owned: [sk, headMat, armM, legM, hm] }
  return root
}

/** 캐릭터별로 만든 재질만 정리 (공용 기하·얼굴·의복 텍스처는 캐시라 남긴다) */
export function disposeCharacter(ch: BlockyCharacter) {
  for (const m of ch.userData.owned) m.dispose()
}

const _m = new THREE.Matrix4(), _r = new THREE.Matrix4()
/** 레퍼런스 walkPose: 팔다리 흔들기 */
export function walkPose(ch: BlockyCharacter, phase: number, amt: number) {
  const sw = Math.sin(phase) * 0.7 * amt
  for (const [a, h, s] of ch.userData.arms) {
    armLocal(s, sw * s, 0.06, _m)
    a.matrix.copy(_m)
    h.matrix.copy(_m)
  }
  for (const [l, f, s] of ch.userData.legs) {
    _m.makeTranslation(s * 0.13, 0.62, 0).multiply(_r.makeRotationX(-sw * s))
    l.matrix.copy(_m)
    f.matrix.copy(_m)
  }
}

/** 방석 위 무릎 꿇기: 몸을 낮추고 다리를 뒤로 접고, 팔은 레퍼런스 'pray' 자세, 눈 감은 얼굴 */
export function kneelPose(ch: BlockyCharacter, on: boolean) {
  const { body, headMat, face } = ch.userData
  body.position.y = on ? -0.32 : 0
  const want = faceTexture(on ? 'pray' : face)
  if (headMat.map !== want) {
    headMat.map = want
    headMat.needsUpdate = true
  }
  if (!on) return walkPose(ch, 0, 0)
  const [ax, az] = POSES.pray
  for (const [a, h, s] of ch.userData.arms) {
    armLocal(s, ax, az, _m)
    a.matrix.copy(_m)
    h.matrix.copy(_m)
  }
  for (const [l, f, s] of ch.userData.legs) {
    _m.makeTranslation(s * 0.13, 0.62, 0).multiply(_r.makeRotationX(1.2))
    l.matrix.copy(_m)
    f.matrix.copy(_m)
  }
}

/** 선·앉은·무릎 꿇은 자세 중 하나. 끄는 쪽을 먼저 불러야 한다 (나중에 끄면 방금 잡은 자세가 선 자세로 되돌아간다) */
export function bodyPose(ch: BlockyCharacter, pose: 'stand' | 'sit' | 'kneel') {
  if (pose === 'kneel') {
    sitPose(ch, false)
    kneelPose(ch, true)
  } else {
    kneelPose(ch, false)
    sitPose(ch, pose === 'sit')
  }
}

/** 아바타 모션(아멘·기도·찬양·샬롬) 프레임 계산 */
export function emoteArms(emote: Emote, side: number, t: number): [number, number] {
  if (emote === 'amen') return [-2.15 + Math.sin(t * 7) * 0.22, 0.28]
  if (emote === 'pray') return [POSES.pray[0] + Math.sin(t * 2.5) * 0.05, POSES.pray[1]]
  if (emote === 'praise') return [POSES.raise[0] + Math.sin(t * 4.5 + (side < 0 ? 0 : 0.6)) * 0.2, POSES.raise[1] + Math.cos(t * 4.5) * 0.08]
  // shalom: 오른팔을 높이 들어 좌우 인사, 왼팔은 편안히 내림
  return side > 0 ? [-2.55, 0.35 + Math.sin(t * 9) * 0.32] : [-0.18, 0.1]
}

const EMOTE_FACE: Record<Emote, FaceKey> = {
  amen: 'joy',
  pray: 'pray',
  praise: 'sing',
  shalom: 'grin',
}

/** 아바타 모션 적용 (아멘·기도·찬양·샬롬). emote가 null이면 원래 얼굴로 복구 */
export function emotePose(ch: BlockyCharacter, emote: Emote | null, t: number, kneeling = false, sitting = false) {
  const { arms, legs, body, headMat, face } = ch.userData
  const faceKey = kneeling ? 'pray' : emote ? EMOTE_FACE[emote] : face
  const want = faceTexture(faceKey)
  if (headMat.map !== want) {
    headMat.map = want
    headMat.needsUpdate = true
  }
  if (!emote) return
  body.position.y = (kneeling ? -0.32 : sitting ? -0.17 + SIT_LIFT : 0) + (emote === 'amen' ? Math.max(0, Math.sin(t * 7)) * 0.04 : emote === 'praise' ? Math.abs(Math.sin(t * 4.5)) * 0.025 : 0)
  for (const [a, h, s] of arms) {
    const [ax, az] = emoteArms(emote, s, t)
    armLocal(s, ax, az, _m)
    a.matrix.copy(_m)
    h.matrix.copy(_m)
  }
  // 앉아 있으면 다리는 앉은 모양 그대로 둔다 (펴면 의자 앞에 서 있는 것처럼 보인다)
  if (!kneeling && !sitting) {
    for (const [l, f, s] of legs) {
      _m.makeTranslation(s * 0.13, 0.62, 0)
      l.matrix.copy(_m)
      f.matrix.copy(_m)
    }
  }
}

/**
 * 의자에 앉기 (주변 앉은 사람들 buildCrowd 와 같은 모양): 몸을 0.17 낮추고, 넓적다리는 앞으로 · 정강이는 아래로 · 발은 바닥에,
 * 두 손은 무릎 위. on=false 면 서 있는 모습으로 되돌린다.
 */
export function sitPose(ch: BlockyCharacter, on: boolean) {
  const { arms, legs, shins, body } = ch.userData
  for (const [sh, ft] of shins) sh.visible = ft.visible = on
  for (const [, f] of legs) f.visible = !on
  if (!on) {
    body.position.y = 0
    return walkPose(ch, 0, 0)
  }
  body.position.y = -0.17 + SIT_LIFT
  for (const [a, h, s] of arms) {
    armLocal(s, -0.64, 0.45, _m)
    a.matrix.copy(_m)
    h.matrix.copy(_m)
  }
  const kz = -0.08 + SIT_THIGH - 0.13
  for (const [l, , s] of legs) l.matrix.copy(_m.makeTranslation(s * 0.13, 0.62, -0.08).multiply(_r.makeRotationX(-Math.PI / 2)).multiply(_s.makeScale(1, SIT_THIGH / 0.6, 1)))
  for (const [sh, ft, s] of shins) {
    sh.matrix.copy(_m.makeTranslation(s * 0.13, 0.62, kz).multiply(_r.makeScale(1, (0.35 + SIT_LIFT) / 0.6, 1)))
    ft.matrix.copy(_m.makeTranslation(s * 0.13, 0.84 - SIT_LIFT, kz))
  }
}
/** 내 캐릭터는 의자 가운데에 앉으니, 푹신한 소파 방석 위에 올라앉고(엉덩이 +0.08) 넓적다리를 길게(0.62) — 무릎이 방석 끝을 넘어 정강이가 앞으로 내려온다 */
const SIT_LIFT = 0.08, SIT_THIGH = 0.62
const _s = new THREE.Matrix4()
