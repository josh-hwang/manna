/**
 * 움직이지 않는 여러 사람(서점 손님·직원 등)을 내 캐릭터와 같은 블록(레고) 모양으로, 몇 번의 그리기로 한꺼번에 그린다.
 * 부위마다 InstancedMesh 하나 (사람마다 색은 인스턴스 색). 얼굴·옷 앞면 무늬는 흰 바탕 텍스처 × 인스턴스 색.
 */
import * as THREE from 'three'
import { L, POSES, armLocal, blockGeos, defaultLook, faceTexture, hairBackLocal, pixTex, type FaceKey } from './blocky'
import { PALETTE } from '../palette'
import { BROWSE_STANCES, pickStance, seedUnit, stanceLocals, type StanceKey } from '../rooms/feat/sojeong/stance'

export interface CrowdPerson {
  /** 서 있는 자리·방향 (발 밑 기준 행렬) */
  m: THREE.Matrix4
  top: string
  bottom: string
  sit: boolean
  /** (선택) 의자 없이 바닥·방석 위에 둘러앉기 */
  floorSit?: boolean
  long: boolean
  /** 생김새(피부·머리색·앞머리) 고르기용 */
  seed: string
  /** (선택) 표정 · 팔 [왼, 오] 각도 [ax, az] · 고개 숙임(+)/젖힘(-) tilt · 갸웃 roll — 없으면 웃는 얼굴·기본 자세 */
  face?: FaceKey
  arms?: [[number, number], [number, number]]
  head?: { tilt?: number; roll?: number }
  /** (선택, 앉은 사람) 윗몸을 등받이 쪽으로 기대기(-) · 앞으로 숙이기(+) — 엉덩이를 축으로 */
  lean?: number
  /** (선택, 앉은 사람) 엉덩이를 기본(0.45m)보다 더 높이 — 정강이가 그만큼 길어져 발은 바닥에 닿는다 (푹신한 소파 방석 위) */
  sitLift?: number
  /** (선택, 앉은 사람) 넓적다리 길이 (기본 0.5) — 깊은 소파에서 무릎이 방석 끝을 넘어 다리가 앞으로 내려오게 */
  thigh?: number
  /** (선택) 손에 든 물건: 커피 컵 · 휴대폰(귀에 대거나 두 손으로 보기) · 펼친 책 · 조는 사람 머리 위 'Zz' */
  prop?: CrowdProp
  /** 서 있을 때 자세 (없으면 seed 로 서점 손님 자세 중 하나) */
  stance?: StanceKey
}
export type CrowdProp =
  | { kind: 'cup'; hand: 'L' | 'R' | 'both' }
  | { kind: 'phone'; hand: 'L' | 'R' | 'both'; ear?: boolean }
  | { kind: 'book'; hand: 'both' }
  | { kind: 'zzz' }
  | { kind: 'mic'; hand: 'L' | 'R' }

/** 앉은 사람 기본 팔: 무릎 위에 손을 편히 올린다 (예전엔 팔을 앞으로 쭉 뻗은 자세) */
export const SIT_LAP: [number, number] = [-0.64, 0.45]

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

export interface CrowdScene {
  group: THREE.Group
  pose(i: number, head: { tilt: number; roll: number }, arms?: [[number, number], [number, number]]): void
  commit(): void
  dispose(): void
}

export function buildCrowd(people: CrowdPerson[]): CrowdScene {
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
    return { key, idx: p.list.length - 1 }
  }
  type Ref = { key: string; idx: number }
  /** 그린 뒤에도 고개·팔을 움직일 수 있게 사람마다 머리·팔 조각 자리를 기억한다 (pose()) */
  const handles: { upper: THREE.Matrix4; heads: (Ref & { local: THREE.Matrix4 })[]; arms: (Ref & { s: number })[] }[] = []

  // 손에 드는 물건 (공용 기하는 여기서 만들고 dispose 에서 정리)
  const geos: THREE.BufferGeometry[] = []
  const own = <G extends THREE.BufferGeometry>(g: G) => (geos.push(g), g)
  const PG = {
    cup: own(new THREE.CylinderGeometry(0.055, 0.045, 0.13, 10)),
    sleeve: own(new THREE.CylinderGeometry(0.058, 0.05, 0.05, 10)),
    phone: own(new THREE.BoxGeometry(0.085, 0.015, 0.16)),
    micBody: own(new THREE.CylinderGeometry(0.025, 0.018, 0.18, 10)),
    micHead: own(new THREE.SphereGeometry(0.045, 12, 8)),
    cover: own(new THREE.BoxGeometry(0.32, 0.02, 0.23)),
    pages: own(new THREE.BoxGeometry(0.29, 0.035, 0.21)),
  }
  let zzzMat: THREE.SpriteMaterial | null = null
  const zzzTex = () => pixTex(16, 12, (q) => {
    q(1, 6, 4, 1, PALETTE.white); q(3, 7, 1, 1, PALETTE.white); q(2, 8, 1, 1, PALETTE.white); q(1, 9, 4, 1, PALETTE.white)
    q(8, 1, 6, 1, PALETTE.white); q(12, 2, 1, 1, PALETTE.white); q(11, 3, 1, 1, PALETTE.white); q(10, 4, 1, 1, PALETTE.white); q(9, 5, 1, 1, PALETTE.white); q(8, 6, 6, 1, PALETTE.white)
  })
  const sprites: THREE.Sprite[] = []
  const handPt = (s: number, ax: number, az: number) => new THREE.Vector3(0, -0.6, 0).applyMatrix4(armLocal(s, ax, az, new THREE.Matrix4()))
  const TRS = (pos: THREE.Vector3, rx = 0, ry = 0, rz = 0) =>
    new THREE.Matrix4().compose(pos, new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1))

  for (const p of people) {
    const look = defaultLook(p.seed)
    const lift = p.sit && !p.floorSit ? p.sitLift ?? 0 : 0, thigh = p.thigh ?? 0.5
    const dy = p.floorSit ? -0.46 : p.sit ? -0.17 + lift : 0
    const body = _b.copy(p.m).multiply(_m.makeTranslation(0, dy, 0)).clone()
    const lower = (local: THREE.Matrix4) => new THREE.Matrix4().multiplyMatrices(body, local)
    // 따로 자세를 주지 않은 서 있는 사람: 차렷 대신 자연스러운 자세 (뒷짐·책 읽기·휴대폰·짝다리 …) — main 의 stance
    if (!p.sit && !p.floorSit && !p.arms && !p.head && !p.prop && !p.lean) {
      const u = seedUnit(p.seed)
      const pk = p.stance ? { key: p.stance, mirror: u >= 0.5 } : pickStance(BROWSE_STANCES, u)
      const st = stanceLocals(pk.key, pk.mirror)
      const hd = { upper: body.clone(), heads: [] as (Ref & { local: THREE.Matrix4 })[], arms: [] as (Ref & { s: number })[] }
      handles.push(hd)
      const faceMat = p.face && p.face !== 'smile' ? faceOf(p.face) : face
      const headKey = p.face && p.face !== 'smile' ? `head-${p.face}` : 'head'
      const putHead = (key: string, geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], local: THREE.Matrix4, col: string) =>
        hd.heads.push({ ...put(key, geo, mat, lower(local), col), local: local.clone() })
      putHead(headKey, G.head, [plain, plain, plain, plain, faceMat, plain], st.head, look.skin)
      put('torso', G.torso, [plain, plain, plain, plain, shirt, plain], lower(L.torso), p.top)
      for (const s of [-1, 1]) {
        const arm = lower(st.arm(s))
        hd.arms.push({ ...put('arm', G.arm, plain, arm, p.top), s }, { ...put('hand', G.hand, plain, arm, look.skin), s })
        const leg = lower(st.leg(s))
        put('leg', G.leg, plain, leg, p.bottom)
        put('foot', G.foot, plain, leg, FOOT)
      }
      putHead('hairTop', G.hairTop, plain, st.onHead(L.hairTop), look.hair)
      putHead('hairBack', G.hairBack, plain, st.onHead(hairBackLocal(p.long ? 1.15 : 0.35)), look.hair)
      if (look.fringe) putHead('fringe', G.fringe, plain, st.onHead(L.fringe), look.hair)
      continue
    }
    // 윗몸(몸통·팔·머리·든 물건): 엉덩이(0.62)를 축으로 기대거나 숙인다
    const upper = p.lean ? new THREE.Matrix4().multiplyMatrices(body, new THREE.Matrix4().makeTranslation(0, 0.62, 0)
      .multiply(new THREE.Matrix4().makeRotationX(p.lean)).multiply(new THREE.Matrix4().makeTranslation(0, -0.62, 0))) : body
    const at = (local: THREE.Matrix4) => new THREE.Matrix4().multiplyMatrices(upper, local)
    // 고개: 목(1.36) 을 축으로 숙이거나 갸웃 — 머리·머리카락이 함께 움직인다
    const neck = p.head ? new THREE.Matrix4().makeTranslation(0, 1.36, 0)
      .multiply(new THREE.Matrix4().makeRotationX(p.head.tilt ?? 0))
      .multiply(new THREE.Matrix4().makeRotationZ(p.head.roll ?? 0))
      .multiply(new THREE.Matrix4().makeTranslation(0, -1.36, 0)) : null
    const atHead = (local: THREE.Matrix4) => at(neck ? new THREE.Matrix4().multiplyMatrices(neck, local) : local)
    const hd = { upper: upper.clone(), heads: [] as (Ref & { local: THREE.Matrix4 })[], arms: [] as (Ref & { s: number })[] }
    handles.push(hd)
    const putHead = (key: string, geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], local: THREE.Matrix4, col: string) =>
      hd.heads.push({ ...put(key, geo, mat, atHead(local), col), local: local.clone() })
    const faceMat = p.face && p.face !== 'smile' ? faceOf(p.face) : face
    putHead(p.face && p.face !== 'smile' ? `head-${p.face}` : 'head', G.head, [plain, plain, plain, plain, faceMat, plain], L.head, look.skin)
    put('torso', G.torso, [plain, plain, plain, plain, shirt, plain], at(L.torso), p.top)
    const [ax, az] = p.sit || p.floorSit ? SIT_LAP : POSES.down
    const armAngles = (s: number) => (p.arms ? p.arms[s < 0 ? 0 : 1] : [ax, az]) as [number, number]
    for (const s of [-1, 1]) {
      const [pax, paz] = armAngles(s)
      const arm = at(armLocal(s, pax, paz, new THREE.Matrix4()))
      hd.arms.push({ ...put('arm', G.arm, plain, arm, p.top), s }, { ...put('hand', G.hand, plain, arm, look.skin), s })
      if (p.floorSit) {
        // 바닥·방석 위에 편히 다리를 벌려 앞으로 뻗고 둘러앉는다
        const floorLeg = lower(
          _m.makeTranslation(s * 0.14, 0.62, -0.06)
            .multiply(new THREE.Matrix4().makeRotationY(s * 0.42))
            .multiply(_r.makeRotationX(-Math.PI / 2))
            .multiply(new THREE.Matrix4().makeScale(1, 0.85, 1)),
        )
        put('leg', G.leg, plain, floorLeg, p.bottom)
        put('foot', G.foot, plain, floorLeg, FOOT)
      } else if (p.sit) {
        // 무릎을 굽혀 앉는다: 넓적다리는 앞으로(엉덩이 뒤 0.08 ~ 무릎 0.42), 정강이는 아래로, 발은 바닥에
        const kz = -0.08 + thigh - 0.13 // 정강이 자리 (무릎 앞끝에서 반 두께 안쪽)
        put('leg', G.leg, plain, lower(_m.makeTranslation(s * 0.13, 0.62, -0.08).multiply(_r.makeRotationX(-Math.PI / 2)).multiply(new THREE.Matrix4().makeScale(1, thigh / 0.6, 1))), p.bottom)
        put('leg', G.leg, plain, lower(_m.makeTranslation(s * 0.13, 0.62, kz).multiply(_r.makeScale(1, (0.35 + lift) / 0.6, 1))), p.bottom)
        put('foot', G.foot, plain, lower(_m.makeTranslation(s * 0.13, 0.84 - lift, kz)), FOOT)
      } else {
        const leg = lower(_m.makeTranslation(s * 0.13, 0.62, 0))
        put('leg', G.leg, plain, leg, p.bottom)
        put('foot', G.foot, plain, leg, FOOT)
      }
    }
    // 손에 든 물건
    const pr = p.prop
    if (pr && pr.kind !== 'zzz') {
      const hp = (s: number) => handPt(s, ...armAngles(s))
      const a = pr.hand === 'both' ? hp(-1).add(hp(1)).multiplyScalar(0.5) : hp(pr.hand === 'L' ? -1 : 1)
      if (pr.kind === 'cup') {
        put('prop-cup', PG.cup, plain, at(TRS(a.clone().add(new THREE.Vector3(0, 0.05, 0.02)))), PALETTE.drCup)
        put('prop-sleeve', PG.sleeve, plain, at(TRS(a.clone().add(new THREE.Vector3(0, 0.04, 0.02)))), PALETTE.hallWood)
      } else if (pr.kind === 'phone' && pr.ear) {
        // 귀에 댄 휴대폰: 손에서 귀 쪽으로, 뺨에 붙여 세운다
        const s = pr.hand === 'L' ? -1 : 1
        const ear = new THREE.Vector3(s * 0.28, 1.47, 0.04)
        put('prop-phone', PG.phone, plain, at(TRS(a.clone().lerp(ear, 0.75), 0, 0, s * Math.PI / 2).multiply(_r.makeRotationX(0.2))), PALETTE.drInk)
      } else if (pr.kind === 'phone') {
        put('prop-phone', PG.phone, plain, at(TRS(a.clone().add(new THREE.Vector3(0, 0.04, 0.01)), -1.0)), PALETTE.drInk)
      } else if (pr.kind === 'book') {
        const c = a.clone().add(new THREE.Vector3(0, 0.06, 0))
        put('prop-book', PG.cover, plain, at(TRS(c, -1.05)), PALETTE.hallWood)
        put('prop-pages', PG.pages, plain, at(TRS(c, -1.05).multiply(_m.makeTranslation(0, 0.02, 0))), PALETTE.bookCream)
      } else if (pr.kind === 'mic') {
        // 손에 쥔 마이크: 윗부분이 입 쪽으로 기운다
        put('prop-mic', PG.micBody, plain, at(TRS(a.clone().add(new THREE.Vector3(0, 0.05, 0)), -0.5)), PALETTE.bandBlack)
        put('prop-mic-head', PG.micHead, plain, at(TRS(a.clone().add(new THREE.Vector3(0, 0.05 + 0.13 * 0.88, -0.13 * 0.48)))), PALETTE.bandSteel)
      }
    }
    if (pr?.kind === 'zzz') {
      zzzMat ??= (mats.push(new THREE.SpriteMaterial({ map: zzzTex(), transparent: true, depthWrite: false })), mats[mats.length - 1] as THREE.SpriteMaterial)
      const sp = new THREE.Sprite(zzzMat)
      sp.scale.set(0.34, 0.26, 1)
      sp.position.copy(new THREE.Vector3(0.32, 1.95, 0).applyMatrix4(upper))
      sp.name = 'person-zzz'
      group.add(sp)
      sprites.push(sp)
    }
    putHead('hairTop', G.hairTop, plain, L.hairTop, look.hair)
    putHead('hairBack', G.hairBack, plain, hairBackLocal(p.long ? 1.15 : 0.35), look.hair)
    if (look.fringe) putHead('fringe', G.fringe, plain, L.fringe, look.hair)
  }

  const meshes: THREE.InstancedMesh[] = []
  const byKey = new Map<string, THREE.InstancedMesh>()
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
    byKey.set(key, im)
  }
  const _n = new THREE.Matrix4(), _w = new THREE.Matrix4(), _q = new THREE.Matrix4()
  const dirty = new Set<THREE.InstancedMesh>()
  return {
    group,
    /**
     * i 번째 사람의 고개(목 축 tilt 숙임 + · roll 갸웃)와 팔 [왼, 오] 각도를 바꾼다 (손에 든 물건은 따라가지 않는다).
     * 한 프레임에 여러 사람을 바꾼 뒤 commit() 한 번.
     */
    pose(i: number, head: { tilt: number; roll: number }, arms?: [[number, number], [number, number]]) {
      const h = handles[i]
      if (!h) return
      _n.makeTranslation(0, 1.36, 0).multiply(_q.makeRotationX(head.tilt)).multiply(_q.makeRotationZ(head.roll)).multiply(_q.makeTranslation(0, -1.36, 0))
      for (const r of h.heads) {
        const im = byKey.get(r.key)!
        im.setMatrixAt(r.idx, _w.multiplyMatrices(h.upper, _q.multiplyMatrices(_n, r.local)))
        dirty.add(im)
      }
      if (arms) for (const r of h.arms) {
        const [ax, az] = arms[r.s < 0 ? 0 : 1]
        const im = byKey.get(r.key)!
        im.setMatrixAt(r.idx, _w.multiplyMatrices(h.upper, armLocal(r.s, ax, az, _q)))
        dirty.add(im)
      }
    },
    commit() {
      for (const im of dirty) im.instanceMatrix.needsUpdate = true
      dirty.clear()
    },
    // 공용 기하(blockGeos)·얼굴·옷 텍스처는 캐시라 남기고, 여기서 만든 재질·인스턴스만 정리
    dispose() {
      group.removeFromParent()
      meshes.forEach((m) => m.dispose())
      mats.forEach((m) => m.dispose())
      geos.forEach((g) => g.dispose())
      zzzMat?.map?.dispose()
    },
  }
}
