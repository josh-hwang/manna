/**
 * 움직이지 않는 여러 사람(서점 손님·직원 등)을 내 캐릭터와 같은 블록(레고) 모양으로, 몇 번의 그리기로 한꺼번에 그린다.
 * 부위마다 InstancedMesh 하나 (사람마다 색은 인스턴스 색). 얼굴·옷 앞면 무늬는 흰 바탕 텍스처 × 인스턴스 색.
 */
import * as THREE from 'three'
import { L, POSES, armLocal, blockGeos, defaultLook, faceTexture, hairBackLocal, pixTex, type FaceKey } from './blocky'

export interface CrowdPerson {
  /** 서 있는 자리·방향 (발 밑 기준 행렬) */
  m: THREE.Matrix4
  top: string
  bottom: string
  sit: boolean
  long: boolean
  /** 생김새(피부·머리색·앞머리) 고르기용 */
  seed: string
  /** (선택) 표정 · 팔 [왼, 오] 각도 [ax, az] · 고개 숙임(+)/젖힘(-) tilt · 갸웃 roll — 없으면 웃는 얼굴·기본 자세 */
  face?: FaceKey
  arms?: [[number, number], [number, number]]
  head?: { tilt?: number; roll?: number }
}

const FOOT = '#2a211c'
const INK = '#2a1f1a'

/** 흰 옷 + 가운데 띠·단추 (인스턴스 색을 곱하면 그 색 옷) */
let SHIRT: THREE.CanvasTexture | null = null
function shirtTex() {
  return (SHIRT ??= pixTex(32, 40, (p) => {
    p(0, 0, 32, 40, '#ffffff')
    p(14, 3, 4, 37, INK)
    for (let y = 8; y < 38; y += 7) {
      p(11, y, 2, 2, INK)
      p(19, y, 2, 2, INK)
    }
  }))
}

const _m = new THREE.Matrix4(), _r = new THREE.Matrix4(), _b = new THREE.Matrix4()

export function buildCrowd(people: CrowdPerson[]): { group: THREE.Group; dispose(): void } {
  const G = blockGeos()
  const group = new THREE.Group()
  group.name = 'people'
  const mats: THREE.Material[] = []
  const tint = (o: THREE.MeshStandardMaterialParameters = {}) => {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, ...o })
    mats.push(m)
    return m
  }
  const plain = tint()
  const face = tint({ map: faceTexture('smile') })
  const faces = new Map<FaceKey, THREE.Material>()
  const faceOf = (k: FaceKey) => faces.get(k) ?? (faces.set(k, tint({ map: faceTexture(k) })), faces.get(k)!)
  const shirt = tint({ map: shirtTex() })
  const parts = new Map<string, { geo: THREE.BufferGeometry; mat: THREE.Material | THREE.Material[]; list: { m: THREE.Matrix4; c: THREE.Color }[] }>()
  const put = (key: string, geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], m: THREE.Matrix4, col: string) => {
    let p = parts.get(key)
    if (!p) parts.set(key, (p = { geo, mat, list: [] }))
    p.list.push({ m: m.clone(), c: new THREE.Color(col) })
  }

  for (const p of people) {
    const look = defaultLook(p.seed)
    const body = _b.copy(p.m).multiply(_m.makeTranslation(0, p.sit ? -0.17 : 0, 0)).clone()
    const at = (local: THREE.Matrix4) => new THREE.Matrix4().multiplyMatrices(body, local)
    // 고개: 목(1.36) 을 축으로 숙이거나 갸웃 — 머리·머리카락이 함께 움직인다
    const neck = p.head ? new THREE.Matrix4().makeTranslation(0, 1.36, 0)
      .multiply(new THREE.Matrix4().makeRotationX(p.head.tilt ?? 0))
      .multiply(new THREE.Matrix4().makeRotationZ(p.head.roll ?? 0))
      .multiply(new THREE.Matrix4().makeTranslation(0, -1.36, 0)) : null
    const atHead = (local: THREE.Matrix4) => at(neck ? new THREE.Matrix4().multiplyMatrices(neck, local) : local)
    const faceMat = p.face && p.face !== 'smile' ? faceOf(p.face) : face
    put(p.face && p.face !== 'smile' ? `head-${p.face}` : 'head', G.head, [plain, plain, plain, plain, faceMat, plain], atHead(L.head), look.skin)
    put('torso', G.torso, [plain, plain, plain, plain, shirt, plain], at(L.torso), p.top)
    const [ax, az] = p.sit ? POSES.book : POSES.down
    for (const s of [-1, 1]) {
      const [pax, paz] = p.arms ? p.arms[s < 0 ? 0 : 1] : [ax, az]
      const arm = at(armLocal(s, pax, paz, new THREE.Matrix4()))
      put('arm', G.arm, plain, arm, p.top)
      put('hand', G.hand, plain, arm, look.skin)
      const leg = at(_m.makeTranslation(s * 0.13, 0.62, 0).multiply(_r.makeRotationX(p.sit ? -Math.PI / 2 : 0)))
      put('leg', G.leg, plain, leg, p.bottom)
      put('foot', G.foot, plain, leg, FOOT)
    }
    put('hairTop', G.hairTop, plain, atHead(L.hairTop), look.hair)
    put('hairBack', G.hairBack, plain, atHead(hairBackLocal(p.long ? 1.15 : 0.35)), look.hair)
    if (look.fringe) put('fringe', G.fringe, plain, atHead(L.fringe), look.hair)
  }

  const meshes: THREE.InstancedMesh[] = []
  for (const [key, { geo, mat, list }] of parts) {
    const im = new THREE.InstancedMesh(geo, mat, list.length)
    im.name = `person-${key}`
    list.forEach(({ m, c }, i) => {
      im.setMatrixAt(i, m)
      im.setColorAt(i, c)
    })
    im.frustumCulled = false
    group.add(im)
    meshes.push(im)
  }
  return {
    group,
    // 공용 기하(blockGeos)·얼굴·옷 텍스처는 캐시라 남기고, 여기서 만든 재질·인스턴스만 정리
    dispose() {
      group.removeFromParent()
      meshes.forEach((m) => m.dispose())
      mats.forEach((m) => m.dispose())
    },
  }
}
