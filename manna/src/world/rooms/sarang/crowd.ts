/**
 * 사랑홀 블록 군중 — 레퍼런스 OUTFITS · randomPerson · blockMaterials · crowd · animateCrowd 이식.
 * 기하·얼굴·팔 행렬은 avatar/blocky.ts 것을 그대로 쓴다 (공용 캐시라 여기서 dispose 하지 않는다).
 */
import { SEAT_ROWS, SLAB_Y } from './balcony'
import { STAGE_H } from './layout'
import * as THREE from 'three'
import {
  FACE_KEYS, HAIRS, L, PANTS, POSES, SKINS, armLocal, blockGeos, faceTexture, hairBackLocal, hairSideLocal, pixTex,
  type FaceKey, type Paint,
} from '../../avatar/blocky'

const rnd = (a: number, b: number) => a + Math.random() * (b - a)
const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)]

// ---------- 옷 (32x40 픽셀) — 교회 스타일 차분한 톤 ----------
interface Outfit { main: string; pants?: string; skirt?: string; draw: (p: Paint) => void }
export const OUTFITS = {
  navySuit: { main: '#24304a', pants: '#24304a', draw: (p) => { p(0, 0, 32, 40, '#24304a'); p(12, 0, 8, 14, '#f4f2ec'); p(15, 2, 2, 15, '#7a2a35'); p(14, 1, 4, 2, '#7a2a35'); p(10, 0, 2, 16, '#33405c'); p(20, 0, 2, 16, '#33405c'); p(13, 26, 1, 1, '#11182a'); p(13, 32, 1, 1, '#11182a'); p(4, 22, 6, 1, '#33405c') } },
  charcoalSuit: { main: '#3a3b40', pants: '#3a3b40', draw: (p) => { p(0, 0, 32, 40, '#3a3b40'); p(12, 0, 8, 12, '#f4f2ec'); p(13, 0, 2, 3, '#ffffff'); p(17, 0, 2, 3, '#ffffff'); p(10, 0, 2, 14, '#4a4b52'); p(20, 0, 2, 14, '#4a4b52'); p(15, 18, 2, 1, '#222'); p(15, 26, 2, 1, '#222') } },
  beigeCardigan: { main: '#c9b18e', draw: (p) => { p(0, 0, 32, 40, '#c9b18e'); p(12, 0, 8, 40, '#f6f3ec'); p(13, 0, 6, 2, '#ffffff'); for (let y = 6; y < 38; y += 7) { p(11, y, 1, 1, '#7a5f3e'); p(20, y, 1, 1, '#7a5f3e') } p(3, 26, 6, 6, '#bda482'); p(23, 26, 6, 6, '#bda482'); p(0, 37, 32, 3, '#b9a07e') } },
  skyShirt: { main: '#bcd0e3', draw: (p) => { p(0, 0, 32, 40, '#bcd0e3'); p(10, 0, 5, 4, '#e8f0f7'); p(17, 0, 5, 4, '#e8f0f7'); p(15, 0, 2, 40, '#a9bfd5'); for (let y = 6; y < 40; y += 7) p(15, y, 2, 1, '#ffffff'); p(5, 10, 6, 6, '#a9bfd5') } },
  creamKnit: { main: '#ebe2d1', draw: (p) => { p(0, 0, 32, 40, '#ebe2d1'); p(10, 0, 12, 3, '#ddd2be'); for (let x = 4; x < 32; x += 6) p(x, 4, 1, 32, '#e0d6c3'); p(0, 35, 32, 5, '#ddd2be'); for (let x = 0; x < 32; x += 2) p(x, 35, 1, 5, '#d2c6b0') } },
  roseDress: { main: '#9a6b74', skirt: '#9a6b74', draw: (p) => { p(0, 0, 32, 40, '#9a6b74'); p(9, 0, 14, 4, '#f6f2ec'); p(10, 4, 4, 1, '#f6f2ec'); p(18, 4, 4, 1, '#f6f2ec'); p(0, 33, 32, 3, '#7f5660'); p(15, 34, 2, 1, '#e9d6a8') } },
  navyDress: { main: '#2c3a55', skirt: '#2c3a55', draw: (p) => { p(0, 0, 32, 40, '#2c3a55'); p(9, 0, 14, 4, '#f6f2ec'); p(10, 4, 4, 1, '#f6f2ec'); p(18, 4, 4, 1, '#f6f2ec'); for (let y = 10; y < 30; y += 6) p(15, y, 2, 2, '#f6f2ec'); p(0, 33, 32, 3, '#22304a') } },
  greySweater: { main: '#878a90', draw: (p) => { p(0, 0, 32, 40, '#878a90'); p(12, 0, 8, 8, '#f4f2ec'); p(13, 0, 3, 4, '#ffffff'); p(16, 0, 3, 4, '#ffffff'); p(11, 0, 1, 9, '#73767c'); p(20, 0, 1, 9, '#73767c'); p(0, 35, 32, 5, '#73767c') } },
  vest: { main: '#f2efe8', pants: '#2b3142', draw: (p) => { p(0, 0, 32, 40, '#f2efe8'); p(0, 0, 12, 40, '#2f3b55'); p(20, 0, 12, 40, '#2f3b55'); p(14, 0, 4, 2, '#ffffff'); for (let y = 12; y < 38; y += 7) { p(11, y, 1, 1, '#ddd'); p(20, y, 1, 1, '#ddd') } p(3, 18, 6, 1, '#40506e') } },
  oliveJacket: { main: '#5f6148', draw: (p) => { p(0, 0, 32, 40, '#5f6148'); p(11, 0, 10, 40, '#ece4d4'); p(10, 0, 1, 40, '#4c4e39'); p(21, 0, 1, 40, '#4c4e39'); p(3, 24, 7, 7, '#55573f'); p(22, 24, 7, 7, '#55573f') } },
  burgundyCardigan: { main: '#6b2f3a', draw: (p) => { p(0, 0, 32, 40, '#6b2f3a'); p(12, 0, 8, 40, '#f3efe7'); for (let y = 6; y < 38; y += 7) { p(11, y, 1, 1, '#e9d6a8'); p(20, y, 1, 1, '#e9d6a8') } p(0, 37, 32, 3, '#5a2530') } },
  camelCoat: { main: '#a8835a', draw: (p) => { p(0, 0, 32, 40, '#a8835a'); p(12, 0, 8, 10, '#2c2c30'); p(9, 0, 3, 22, '#94704a'); p(20, 0, 3, 22, '#94704a'); for (let y = 14; y < 36; y += 8) { p(10, y, 2, 2, '#5a4028'); p(20, y, 2, 2, '#5a4028') } } },
  team: { main: '#a8bfd6', pants: '#3a4152', draw: (p) => { p(0, 0, 32, 40, '#a8bfd6'); p(10, 0, 5, 4, '#93abc4'); p(17, 0, 5, 4, '#93abc4'); p(15, 0, 2, 40, '#93abc4'); for (let y = 6; y < 40; y += 7) p(15, y, 2, 1, '#e8eef5'); p(5, 9, 6, 6, '#93abc4'); p(6, 9, 4, 1, '#7f97b0') } },
} satisfies Record<string, Outfit>
export type OutfitKey = keyof typeof OUTFITS
const OUT_KEYS = Object.keys(OUTFITS) as OutfitKey[]
type PoseKey = keyof typeof POSES

export interface Person {
  x: number; y: number; z: number; ry: number; h: number
  face: FaceKey; outfit: OutfitKey; skin: string; hair: string
  long: number; fringe: boolean; side: boolean; pants: string; skirt: string | null
  pose: PoseKey; ph: number
}

/** 레퍼런스 randomPerson(x,y,z,ry,o) */
export function randomPerson(x: number, y: number, z: number, ry: number, o: { outfit?: OutfitKey; face?: FaceKey; pose?: PoseKey; h?: number } = {}): Person {
  const fem = Math.random() < 0.55
  const outfit: OutfitKey = o.outfit || (fem
    ? pick(['beigeCardigan', 'creamKnit', 'roseDress', 'navyDress', 'burgundyCardigan', 'skyShirt', 'camelCoat', 'greySweater'] as const)
    : pick(['navySuit', 'charcoalSuit', 'vest', 'skyShirt', 'greySweater', 'oliveJacket', 'creamKnit', 'camelCoat'] as const))
  const old = Math.random() < 0.15
  const of: Outfit = OUTFITS[outfit]
  return {
    x, y, z, ry,
    h: o.h || (fem ? rnd(0.9, 0.98) : rnd(0.97, 1.06)),
    face: o.face || pick(FACE_KEYS),
    outfit,
    skin: pick(SKINS),
    hair: old ? pick(['#6e6a66', '#a9a59f', '#8b8680']) : pick(HAIRS.slice(0, 5)),
    long: fem && Math.random() < 0.7 ? rnd(0.55, 0.85) : fem ? 0.42 : 0.3,
    fringe: Math.random() < 0.6,
    side: fem && Math.random() < 0.6,
    pants: of.pants || pick(PANTS),
    skirt: of.skirt || (fem && Math.random() < 0.35 ? pick(['#2c3a55', '#6b4d57', '#4a4f45', '#d8cbb3', '#3a3a40']) : null),
    pose: o.pose || (Math.random() < 0.22 ? 'raise' : Math.random() < 0.2 ? 'pray' : Math.random() < 0.15 ? 'clap' : Math.random() < 0.1 ? 'book' : 'down'),
    ph: Math.random() * 6.28,
  }
}

/** 회중석·발코니에서 옆 사람까지 거리 (m) — 한 사람 폭 0.6 이라 두세 자리씩 빈다 */
export const SEAT_GAP: [number, number] = [1.9, 2.8]

/**
 * 레퍼런스 build()의 '사람들' 부분. 회중석·발코니 인원을 target 근처로 솎아 낸다(찬양팀은 항상).
 * pews: [x0,x1,z][] , zf: 뒤 발코니 앞선, skipPew: 비워 둘 줄
 */
export function gatherPeople(
  pews: [number, number, number][],
  _zf: (x: number) => number,
  skipPew: (x0: number, z: number) => boolean,
  target: number,
): Person[] {
  const audience: Person[] = []
  // 옆 사람과 두세 자리씩 띄워 앉는다 (사용자: 다닥다닥 붙이지 말 것) — 이웃 간격 SEAT_GAP
  const gap = () => rnd(SEAT_GAP[0], SEAT_GAP[1])
  for (const [x0, x1, z] of pews) {
    if (skipPew(x0, z)) continue
    for (let x = x0 + rnd(0.38, 1.2); x < x1 - 0.3; x += gap())
      audience.push(randomPerson(x + rnd(-0.05, 0.05), 0, z - 0.4, Math.PI + rnd(-0.3, 0.3)))
  }
  // 2층 장의자 · 3층 주황 의자 (계단식 발코니, balcony.ts) — 같은 띄워 앉기, 앉는 판 위에 강단을 보고
  for (const r of SEAT_ROWS)
    for (let x = r.x0 + rnd(0.3, 1.2); x < r.x1 - 0.3; x += gap())
      audience.push(randomPerson(x, SLAB_Y + r.y, r.z + 0.5, Math.PI + rnd(-0.25, 0.25)))

  const team: Person[] = []
  // 찬양팀
  for (let r = 0; r < 3; r++)
    for (let k = 0; k < (r ? 9 : 12); k++) {
      const x = -6.6 + k * (r ? 1.5 : 1.15) + (r ? 0.5 : 0)
      team.push(randomPerson(x, STAGE_H + 0.3 * (r + 1), -5.2 - r * 0.95 + 0.1, 0, {
        outfit: 'team', face: pick(['sing', 'joy', 'sing', 'gentle', 'smile'] as const), pose: pick(['raise', 'down', 'down', 'clap'] as const),
      }))
    }
  for (const [x, z] of [[-3.8, -3.6], [-1.6, -3.7], [3.6, -3.8], [6.8, -4.2], [10.6, -5.2], [11.8, -4]])
    team.push(randomPerson(x, STAGE_H, z, 0, { outfit: 'team', face: 'sing', pose: 'down' }))
  team.push(randomPerson(1.2, STAGE_H, -3.6, 0, { outfit: 'team', face: 'joy', pose: 'book' })) // 기타 연주자

  // 목표 인원에 딱 맞춰 무작위로 고른다 (확률로 거르면 인원이 들쭉날쭉) — 자리에서 빼기만 하니 띄워 앉기는 그대로
  const n = Math.min(audience.length, Math.max(0, target - team.length))
  for (let i = audience.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[audience[i], audience[j]] = [audience[j], audience[i]]
  }
  return [...audience.slice(0, n), ...team]
}

/**
 * 박스 6면 그룹 → [옆·위·아래·뒤, 앞(+z)] 2그룹. 인스턴스 메시는 그룹마다 draw call 이라
 * 얼굴·의상별 메시가 6번이 아니라 2번만 그려진다. 모양은 같다.
 */
function frontSplit(box: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = box.clone()
  const src = g.index!.array
  const front = g.groups[4] // BoxGeometry 순서: +x,-x,+y,-y,+z,-z
  const rest: number[] = [], fr: number[] = []
  g.groups.forEach((gr, gi) => {
    for (let i = gr.start; i < gr.start + gr.count; i++) (gi === 4 ? fr : rest).push(src[i])
  })
  g.setIndex([...rest, ...fr])
  g.clearGroups()
  g.addGroup(0, rest.length, 0)
  g.addGroup(rest.length, front.count, 1)
  return g
}

export interface Crowd {
  group: THREE.Group
  /** 손 드는/박수 치는 사람 팔 흔들기 (레퍼런스 animateCrowd). hype 0~1: 무대에 다가가면 찬양팀 모두 손 들고·박수 치며 찬양 (소정 작업, 사용자 요청) */
  animate(t: number, hype?: number): void
  dispose(): void
}

/** 레퍼런스 crowd(list): 부위·얼굴·의상별 InstancedMesh */
export function buildCrowd(list: Person[]): Crowd {
  const G = blockGeos()
  const group = new THREE.Group()
  const n = list.length
  const col = new THREE.Color(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), tmp = new THREE.Matrix4()
  const owned: { dispose(): void }[] = []
  const std = (o: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial(o)
    owned.push(m)
    return m
  }
  const base = list.map((p) => {
    q.setFromAxisAngle(up, p.ry)
    return new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.y, p.z), q, new THREE.Vector3(p.h, p.h, p.h))
  })
  const meshes: THREE.InstancedMesh[] = []
  const mk = (geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], count: number) => {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, count))
    m.count = count
    group.add(m)
    meshes.push(m)
    return m
  }
  const white = std({ color: 0xffffff, roughness: 0.8 })
  const headG = frontSplit(G.head), torsoG = frontSplit(G.torso)
  owned.push(headG, torsoG)

  // 머리 (표정별)
  for (const k of FACE_KEYS) {
    const idx = list.map((p, i) => (p.face === k ? i : -1)).filter((i) => i >= 0)
    if (!idx.length) continue
    const m = mk(headG, [white, std({ map: faceTexture(k), roughness: 0.8 })], idx.length)
    idx.forEach((i, j) => {
      m.setMatrixAt(j, tmp.multiplyMatrices(base[i], L.head))
      m.setColorAt(j, col.set(list[i].skin))
    })
  }
  // 몸통 (의상별)
  for (const k of OUT_KEYS) {
    const idx = list.map((p, i) => (p.outfit === k ? i : -1)).filter((i) => i >= 0)
    if (!idx.length) continue
    const o: Outfit = OUTFITS[k]
    const side = std({ color: o.main, roughness: 0.85 })
    const front = pixTex(32, 40, (p) => o.draw(p))
    owned.push(front)
    const m = mk(torsoG, [side, std({ map: front, roughness: 0.85 })], idx.length)
    idx.forEach((i, j) => m.setMatrixAt(j, tmp.multiplyMatrices(base[i], L.torso)))
  }
  // 팔/손/다리/발/치마/머리카락
  const arms = mk(G.arm, std({ color: 0xffffff, roughness: 0.85 }), n * 2)
  const hands = mk(G.hand, white, n * 2)
  const legs = mk(G.leg, std({ color: 0xffffff, roughness: 0.85 }), n * 2)
  const feet = mk(G.foot, std({ color: 0x2a211c, roughness: 0.6 }), n * 2)
  const sk = list.filter((p) => p.skirt)
  const skirts = mk(G.skirt, std({ color: 0xffffff, roughness: 0.85 }), sk.length)
  const hairM = std({ color: 0xffffff, roughness: 0.7 })
  const hTop = mk(G.hairTop, hairM, n), hBack = mk(G.hairBack, hairM, n)
  const hFr = mk(G.fringe, hairM, list.filter((p) => p.fringe).length)
  const hSide = mk(G.hairSide, hairM, list.filter((p) => p.side).length * 2)
  let si = 0, fi = 0, di = 0
  const a = new THREE.Matrix4()
  list.forEach((p, i) => {
    const B = base[i], o: Outfit = OUTFITS[p.outfit], [ax, az] = POSES[p.pose]
    ;[-1, 1].forEach((s, k) => {
      armLocal(s, p.pose === 'book' && s > 0 ? 0 : ax, p.pose === 'book' && s > 0 ? 0.06 : az, a)
      tmp.multiplyMatrices(B, a)
      arms.setMatrixAt(i * 2 + k, tmp); hands.setMatrixAt(i * 2 + k, tmp)
      arms.setColorAt(i * 2 + k, col.set(o.main)); hands.setColorAt(i * 2 + k, col.set(p.skin))
      tmp.multiplyMatrices(B, s < 0 ? L.legL : L.legR)
      legs.setMatrixAt(i * 2 + k, tmp); feet.setMatrixAt(i * 2 + k, tmp)
      legs.setColorAt(i * 2 + k, col.set(p.skirt ? '#e9d2bd' : p.pants))
    })
    if (p.skirt) { skirts.setMatrixAt(si, tmp.multiplyMatrices(B, L.skirt)); skirts.setColorAt(si, col.set(p.skirt)); si++ }
    hTop.setMatrixAt(i, tmp.multiplyMatrices(B, L.hairTop)); hTop.setColorAt(i, col.set(p.hair))
    hBack.setMatrixAt(i, tmp.multiplyMatrices(B, hairBackLocal(p.long))); hBack.setColorAt(i, col.set(p.hair))
    if (p.fringe) { hFr.setMatrixAt(fi, tmp.multiplyMatrices(B, L.fringe)); hFr.setColorAt(fi, col.set(p.hair)); fi++ }
    if (p.side) for (const s of [-1, 1]) { hSide.setMatrixAt(di, tmp.multiplyMatrices(B, hairSideLocal(s, p.long * 0.9))); hSide.setColorAt(di, col.set(p.hair)); di++ }
  })
  for (const m of meshes) {
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
    // 인스턴스가 방 전체에 퍼져 있어 기하 바운딩으로 컬링하면 사라진다
    m.frustumCulled = false
  }
  // 팔 애니메이션 대상 (레퍼런스 ANIM.raise)
  const raise = list.map((p, i) => (p.pose === 'raise' || p.pose === 'clap' ? i : -1)).filter((i) => i >= 0)
  // 찬양팀 (기타 연주자 'book' 빼고): 다가가면 저마다 정해진 몸짓으로
  const team = list.map((p, i) => (p.outfit === 'team' && p.pose !== 'book' ? i : -1)).filter((i) => i >= 0)
  const teamSet = new Set(team)
  const STYLE = ['raise', 'clap', 'one', 'clap', 'raise', 'one'] as const
  arms.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  hands.instanceMatrix.setUsage(THREE.DynamicDrawUsage)

  return {
    group,
    animate(t, hype = 0) {
      if (hype > 0.02) {
        // 무대 가까이: 찬양팀 전원 — 두 손 들고 흔들기 · 빠른 박수 · 한 손 들고 흔들기 (사람마다 다르게, hype 만큼 섞는다)
        for (const i of team) {
          const p = list[i], B = base[i], st = STYLE[i % STYLE.length]
          const [bx, bz] = POSES[p.pose]
          for (let k = 0; k < 2; k++) {
            const s = k ? 1 : -1
            let ax: number, az: number
            if (st === 'raise' || (st === 'one' && s > 0)) {
              ax = -2.8 + Math.sin(t * 2.2 + p.ph) * 0.18
              az = 0.3 + Math.sin(t * 2.2 + p.ph + s) * 0.22
            } else if (st === 'clap') {
              const c = Math.abs(Math.sin(t * 4.4 + p.ph))
              ax = -1.35 + Math.sin(t * 2.2 + p.ph) * 0.15
              az = 0.1 + c * 0.38
            } else {
              ax = -0.5 + Math.sin(t * 2.2 + p.ph) * 0.15 // 다른 손은 가슴께로 흔든다
              az = 0.2
            }
            const fx = bx + (ax - bx) * hype, fz = bz + (az - bz) * hype
            tmp.multiplyMatrices(B, armLocal(s, fx, fz, a))
            arms.setMatrixAt(i * 2 + k, tmp)
            hands.setMatrixAt(i * 2 + k, tmp)
          }
        }
      } else {
        // 멀어지면 원래 자세로 (손 들던 사람·박수 치던 사람만 아래 루프가 움직인다)
        for (const i of team) {
          const p = list[i]
          if (p.pose === 'raise' || p.pose === 'clap') continue
          const [bx, bz] = POSES[p.pose]
          for (let k = 0; k < 2; k++) {
            tmp.multiplyMatrices(base[i], armLocal(k ? 1 : -1, bx, bz, a))
            arms.setMatrixAt(i * 2 + k, tmp)
            hands.setMatrixAt(i * 2 + k, tmp)
          }
        }
      }
      for (const i of raise) {
        if (hype > 0.02 && teamSet.has(i)) continue
        const p = list[i], B = base[i]
        for (let k = 0; k < 2; k++) {
          const s = k ? 1 : -1
          let ax: number, az: number
          if (p.pose === 'raise') {
            ax = -2.75 + Math.sin(t * 1.4 + p.ph) * 0.12
            az = 0.28 + Math.sin(t * 1.4 + p.ph + s) * 0.12
          } else {
            const c = Math.abs(Math.sin(t * 3.2 + p.ph))
            ax = -1.2
            az = 0.15 + c * 0.32
          }
          tmp.multiplyMatrices(B, armLocal(s, ax, az, a))
          arms.setMatrixAt(i * 2 + k, tmp)
          hands.setMatrixAt(i * 2 + k, tmp)
        }
      }
      arms.instanceMatrix.needsUpdate = true
      hands.instanceMatrix.needsUpdate = true
    },
    dispose() {
      for (const m of meshes) m.dispose() // instance 버퍼 (공용 기하는 남긴다)
      for (const o of owned) o.dispose()
    },
  }
}
