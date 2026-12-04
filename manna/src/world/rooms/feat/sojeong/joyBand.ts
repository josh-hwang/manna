/**
 * 기쁨홀 무대 위 찬양 중인 찬양팀 (소정 작업, 사용자 요청: '무대에서도 찬양중인 찬양팀들 세워줘. 기타랑 피아노 치는 것도').
 * 인도자(어쿠스틱 기타 + 마이크 스탠드) · 싱어 셋(손 마이크, 손 들고 찬양) · 일렉 기타 · 그랜드피아노 반주자(앉음) ·
 * 건반 연주자(X 스탠드) · 드럼 부스 안 드러머(앉음). 모두 회중석(서쪽, -x)을 본다 — 피아노 반주자만 피아노를 향해 옆으로.
 * 좌표는 기쁨홀(joy/layout.ts)과 같다. 팔 각도 [ax, az] 는 손이 기타 넥·몸통 · 입 · 건반에 닿게 계산한 값.
 */
import * as THREE from 'three'
import { buildCrowd } from '../../../avatar/blockyCrowd'
import type { FaceKey } from '../../../avatar/blocky'
import { PALETTE as P, hex } from '../../../palette'
import { DRUM_BOOTH, PIANO, STAGE } from '../../joy/layout'

type A = [number, number]
const FRET: A = [-1.02, -1.0], STRUM: A = [-0.58, 0.79] // 왼손(+x 쪽) 넥 · 오른손 몸통
const MIC: A = [-2.2, -1.06], RAISE: A = [-2.75, 0.28], CHEST: A = [-1.2, 0.42]
const KEYS: A = [-0.93, 0.48], STICK: A = [-0.99, 0.5]
const WAVE: A = [-2.6, 0.62], CLAP_OPEN: A = [-1.2, 0.12], CLAP: A = [-1.2, 0.44], STRUM_UP: A = [-0.85, 0.79]
const KEYS_A: A = [-0.86, 0.36], KEYS_B: A = [-1.0, 0.58], STICK_UP: A = [-1.45, 0.5]
const WEST = -Math.PI / 2

export interface JoyMember {
  role: 'leader' | 'singer' | 'guitar' | 'piano' | 'keys' | 'drums'
  at: [number, number]
  ry: number
  sit: boolean
  face: FaceKey
  /** [왼팔(s=-1), 오른팔(s=+1)] */
  arms: [A, A]
  mic?: boolean
  top: string
  /** 무대에 다가오면 arms ↔ alt.arms 를 박자에 맞춰 번갈아 (손 흔들기 · 박수 · 스트럼 · 건반) */
  alt: { arms: [A, A]; face?: FaceKey }
}
const Y = STAGE.h
export const JOY_BAND: JoyMember[] = [
  { role: 'leader', at: [5.8, -0.6], ry: WEST, sit: false, face: 'sing', arms: [STRUM, FRET], top: P.white, alt: { arms: [STRUM_UP, FRET] } },
  { role: 'singer', at: [5.8, -2.4], ry: WEST, sit: false, face: 'joy', arms: [MIC, RAISE], mic: true, top: P.teamShirt, alt: { arms: [MIC, WAVE], face: 'sing' } },
  { role: 'singer', at: [5.8, 1.3], ry: WEST, sit: false, face: 'sing', arms: [MIC, CHEST], mic: true, top: P.teamShirt, alt: { arms: [MIC, RAISE], face: 'joy' } },
  // 박수 치는 싱어 (마이크 없이)
  { role: 'singer', at: [5.7, 2.6], ry: WEST, sit: false, face: 'joy', arms: [CLAP_OPEN, CLAP_OPEN], top: P.teamShirt, alt: { arms: [CLAP, CLAP], face: 'sing' } },
  { role: 'guitar', at: [6.9, -4.2], ry: WEST + 0.25, sit: false, face: 'grin', arms: [STRUM, FRET], top: P.carNavy, alt: { arms: [STRUM_UP, FRET] } },
  { role: 'piano', at: [PIANO.x, PIANO.z + 1.05], ry: Math.PI, sit: true, face: 'calm', arms: [KEYS, KEYS], top: P.teamShirt, alt: { arms: [KEYS_A, KEYS_B], face: 'gentle' } },
  { role: 'keys', at: [6.7, 5.0], ry: WEST, sit: false, face: 'smile', arms: [KEYS, KEYS], top: P.carBeige, alt: { arms: [KEYS_B, KEYS_A] } },
  { role: 'drums', at: [DRUM_BOOTH.x + 0.95, DRUM_BOOTH.z], ry: WEST, sit: true, face: 'joy', arms: [STICK, STICK_UP], top: P.dark, alt: { arms: [STICK_UP, STICK], face: 'grin' } },
]

const personM = (m: JoyMember) => new THREE.Matrix4().makeRotationY(m.ry).setPosition(m.at[0], Y, m.at[1])

export function buildJoyBand(): { root: THREE.Group; animate(t: number, active: boolean): void; dispose(): void } {
  const S = new THREE.Group()
  S.name = 'joy-praise-team'
  // 사람마다 묶음(자리·방향) 하나 + 자세 두 장(번갈아 보여 준다). 든 물건(기타·스탠드 등)도 그 묶음에 붙어 같이 흔들린다
  const crowds: { dispose(): void }[] = []
  const members = JOY_BAND.map((m, i) => {
    const g = new THREE.Group()
    g.matrixAutoUpdate = false
    g.matrix.copy(personM(m))
    S.add(g)
    const frames = [{ arms: m.arms, face: m.face }, { arms: m.alt.arms, face: m.alt.face ?? m.face }].map((f) => {
      const c = buildCrowd([{
        m: new THREE.Matrix4(), top: m.top, bottom: P.teamPants, sit: m.sit, long: i % 2 === 1, seed: `joy-band-${i}`,
        face: f.face, arms: f.arms, head: { tilt: m.role === 'piano' || m.role === 'keys' ? 0.25 : -0.06, roll: 0 },
        prop: m.mic ? { kind: 'mic', hand: 'L' } : undefined,
      }])
      crowds.push(c)
      g.add(c.group)
      return c.group
    })
    frames[1].visible = false
    return { m, g, frames, phase: i * 0.37 }
  })

  const geos: THREE.BufferGeometry[] = [], mats: THREE.Material[] = []
  const M = (c: string, o?: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial({ color: hex(c), roughness: 0.55, ...o })
    mats.push(m)
    return m
  }
  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D = S) => {
    geos.push(geo)
    const o = new THREE.Mesh(geo, mat)
    parent.add(o)
    return o
  }
  /** 사람 기준(앞 +z, 왼쪽 +x) 자리에 붙는 묶음 */
  const local = (m: JoyMember) => members.find((x) => x.m === m)!.g

  const black = M(P.bandBlack), steel = M(P.bandSteel, { metalness: 0.6, roughness: 0.35 })

  // 기타: 몸통(두 겹 둥근 판) + 넥 — 몸통 가운데에서 왼손(넥)으로 뻗는다
  const guitar = (m: JoyMember, body: string, acoustic: boolean) => {
    const g = local(m)
    const c = new THREE.Vector3(0.02, 0.86, 0.3), fret = new THREE.Vector3(0.59, 1.02, 0.48)
    const dir = fret.clone().sub(c).normalize()
    const gg = new THREE.Group()
    gg.position.copy(c)
    gg.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir)
    g.add(gg)
    const bodyM = M(body, { roughness: 0.35 })
    for (const [r, x] of [[acoustic ? 0.2 : 0.17, -0.06], [acoustic ? 0.16 : 0.13, 0.14]] as const) {
      const lobe = mesh(new THREE.CylinderGeometry(r, r, acoustic ? 0.1 : 0.05, 22), bodyM, gg)
      lobe.rotation.x = Math.PI / 2
      lobe.position.x = x
    }
    if (acoustic) {
      const hole = mesh(new THREE.CircleGeometry(0.05, 16), black, gg)
      hole.position.set(0.08, 0, 0.051)
    }
    const neck = mesh(new THREE.BoxGeometry(0.62, 0.05, 0.03), M(P.woodDeep, { roughness: 0.5 }), gg)
    neck.position.set(0.55, 0, 0.02)
    const head = mesh(new THREE.BoxGeometry(0.14, 0.08, 0.035), black, gg)
    head.position.set(0.92, 0, 0.02)
    const strap = mesh(new THREE.BoxGeometry(0.04, 0.75, 0.02), black, g)
    strap.position.set(0, 1.12, 0.17)
    strap.rotation.z = -0.75
  }
  for (const m of JOY_BAND) {
    if (m.role === 'leader') {
      guitar(m, P.woodLight, true)
      // 마이크 스탠드 (입 앞)
      const g = local(m)
      mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 18), black, g).position.set(0, 0.01, 0.55)
      mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.35, 8), steel, g).position.set(0, 0.68, 0.55)
      const mic = mesh(new THREE.CylinderGeometry(0.022, 0.016, 0.16, 10), black, g)
      mic.position.set(0, 1.38, 0.45)
      mic.rotation.x = -1.1
      mesh(new THREE.SphereGeometry(0.04, 12, 8), steel, g).position.set(0, 1.4, 0.37)
    } else if (m.role === 'guitar') {
      guitar(m, P.bandRed, false)
    } else if (m.role === 'keys') {
      // 건반: X 스탠드 + 검은 몸통 + 흰 건반
      const g = local(m)
      for (const s of [-1, 1]) for (const t of [-1, 1]) {
        const leg = mesh(new THREE.BoxGeometry(0.03, 0.95, 0.03), steel, g)
        leg.position.set(s * 0.42, 0.4, 0.45)
        leg.rotation.z = t * 0.5
      }
      mesh(new THREE.BoxGeometry(1.2, 0.09, 0.34), black, g).position.set(0, 0.8, 0.5)
      mesh(new THREE.BoxGeometry(1.1, 0.02, 0.15), M(P.white, { roughness: 0.4 }), g).position.set(0, 0.85, 0.4)
    } else if (m.role === 'piano') {
      // 피아노 의자 + 피아노 앞 건반 줄
      const g = local(m)
      mesh(new THREE.BoxGeometry(0.7, 0.08, 0.36), black, g).position.set(0, 0.46, 0)
      for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.05, 0.42, 0.3), black, g).position.set(s * 0.3, 0.21, 0)
      mesh(new THREE.BoxGeometry(1.2, 0.03, 0.16), M(P.white, { roughness: 0.4 }), g).position.set(0, 0.72, 0.47)
      mesh(new THREE.BoxGeometry(1.3, 0.12, 0.22), black, g).position.set(0, 0.66, 0.5)
    } else if (m.role === 'drums') {
      const g = local(m)
      mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.42, 14), black, g).position.set(0, 0.21, -0.02)
      for (const s of [-1, 1]) {
        const stick = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.38, 6), M(P.woodLight), g)
        stick.position.set(s * 0.17, 0.82, 0.6)
        stick.rotation.x = 1.2
      }
    }
  }
  const _sway = new THREE.Matrix4(), _bob = new THREE.Matrix4()
  return {
    root: S,
    /** active: 내가 무대 가까이 있으면 박자(약 2박/초)에 맞춰 자세를 번갈아 바꾸고 몸을 좌우로 흔든다 */
    animate(t: number, active: boolean) {
      for (const { m, g, frames, phase } of members) {
        const beat = active ? Math.floor(t * 2.2 + phase) % 2 : 0
        frames[0].visible = beat === 0
        frames[1].visible = beat === 1
        const sway = active && !m.sit ? Math.sin(t * Math.PI * 1.1 + phase * 3) * 0.12 : 0
        const bob = active && !m.sit ? Math.abs(Math.sin(t * Math.PI * 2.2 + phase)) * 0.04 : 0
        g.matrix.copy(personM(m)).multiply(_sway.makeRotationY(sway)).multiply(_bob.makeTranslation(0, bob, 0))
        g.matrixWorldNeedsUpdate = true
      }
    },
    dispose() {
      crowds.forEach((c) => c.dispose())
      geos.forEach((g) => g.dispose())
      mats.forEach((m) => m.dispose())
    },
  }
}
