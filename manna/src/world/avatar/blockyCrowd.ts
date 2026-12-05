/**
 * 움직이지 않는 여러 사람(서점 손님·직원 등)을 내 캐릭터와 같은 블록(레고) 모양으로, 몇 번의 그리기로 한꺼번에 그린다.
 * 부위마다 InstancedMesh 하나 (사람마다 색은 인스턴스 색). 얼굴·옷 앞면 무늬는 흰 바탕 텍스처 × 인스턴스 색.
 */
import * as THREE from 'three'
import { L, POSES, armLocal, blockGeos, defaultLook, faceTexture, hairBackLocal, pixTex } from './blocky'
import { BROWSE_STANCES, pickStance, seedUnit, stanceLocals, type StanceKey } from '../rooms/feat/sojeong/stance'

export interface CrowdPerson {
  /** 서 있는 자리·방향 (발 밑 기준 행렬) */
  m: THREE.Matrix4
  top: string
  bottom: string
  sit: boolean
  long: boolean
  /** 생김새(피부·머리색·앞머리) 고르기용 */
  seed: string
  /** 서 있을 때 자세 (없으면 seed 로 서점 손님 자세 중 하나) */
  stance?: StanceKey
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
    if (p.sit) {
      put('head', G.head, [plain, plain, plain, plain, face, plain], at(L.head), look.skin)
      put('torso', G.torso, [plain, plain, plain, plain, shirt, plain], at(L.torso), p.top)
      const [ax, az] = POSES.book
      for (const s of [-1, 1]) {
        const arm = at(armLocal(s, ax, az, new THREE.Matrix4()))
        put('arm', G.arm, plain, arm, p.top)
        put('hand', G.hand, plain, arm, look.skin)
        const leg = at(_m.makeTranslation(s * 0.13, 0.62, 0).multiply(_r.makeRotationX(-Math.PI / 2)))
        put('leg', G.leg, plain, leg, p.bottom)
        put('foot', G.foot, plain, leg, FOOT)
      }
      put('hairTop', G.hairTop, plain, at(L.hairTop), look.hair)
      put('hairBack', G.hairBack, plain, at(hairBackLocal(p.long ? 1.15 : 0.35)), look.hair)
      if (look.fringe) put('fringe', G.fringe, plain, at(L.fringe), look.hair)
      continue
    }
    // 서 있는 사람: 차렷 대신 자연스러운 자세 (뒷짐·책 읽기·휴대폰·짝다리 …)
    const u = seedUnit(p.seed)
    const pk = p.stance ? { key: p.stance, mirror: u >= 0.5 } : pickStance(BROWSE_STANCES, u)
    const st = stanceLocals(pk.key, pk.mirror)
    put('head', G.head, [plain, plain, plain, plain, face, plain], at(st.head), look.skin)
    put('torso', G.torso, [plain, plain, plain, plain, shirt, plain], at(L.torso), p.top)
    for (const s of [-1, 1]) {
      const arm = at(st.arm(s))
      put('arm', G.arm, plain, arm, p.top)
      put('hand', G.hand, plain, arm, look.skin)
      const leg = at(st.leg(s))
      put('leg', G.leg, plain, leg, p.bottom)
      put('foot', G.foot, plain, leg, FOOT)
    }
    put('hairTop', G.hairTop, plain, at(st.onHead(L.hairTop)), look.hair)
    put('hairBack', G.hairBack, plain, at(st.onHead(hairBackLocal(p.long ? 1.15 : 0.35))), look.hair)
    if (look.fringe) put('fringe', G.fringe, plain, at(st.onHead(L.fringe)), look.hair)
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
