/**
 * 서 있는 사람의 자연스러운 자세 (차렷 대신). 블록 사람은 팔·다리가 통짜라
 * 어깨·엉덩이 각도와 고개 기울기만으로 자세를 만든다.
 *
 * 팔: [ax, az] — armLocal 과 같은 뜻 (ax 음수 = 앞으로 듦, 양수 = 뒤로 / az 양수 = 몸 안쪽으로, 음수 = 바깥으로)
 * 다리: [rx, rz] — 엉덩이에서 앞뒤(rx 음수 = 앞으로) · 옆(rz, 바깥 = 양수)
 * 고개: [rx, rz] — 숙임(양수 = 아래) · 갸웃
 * 순서는 [왼쪽, 오른쪽]. mirror 면 좌우를 바꾼다.
 */
import * as THREE from 'three'
import { L, armLocal } from '../../../avatar/blocky'

type Pair = readonly [number, number]
export interface Stance {
  arms: readonly [Pair, Pair]
  legs: readonly [Pair, Pair]
  head: Pair
}

export const STANCES = {
  /** 힘 뺀 편한 자세 — 팔이 살짝 다르게, 한쪽 무릎 살짝 앞으로 */
  relaxed: { arms: [[0.1, -0.06], [-0.18, -0.02]], legs: [[0, 0.05], [-0.14, 0]], head: [0.04, 0.06] },
  /** 두 손 앞으로 모으기 */
  clasped: { arms: [[-0.42, 0.42], [-0.42, 0.42]], legs: [[0, 0.03], [0, 0.03]], head: [0.08, 0] },
  /** 뒷짐 */
  behind: { arms: [[0.42, 0.4], [0.42, 0.4]], legs: [[0, 0.07], [0, 0.07]], head: [-0.04, 0.05] },
  /** 한 손 가슴에 — 찬양할 때 */
  chest: { arms: [[0.06, -0.04], [-1.15, 0.85]], legs: [[0, 0.04], [-0.1, 0]], head: [-0.06, 0.08] },
  /** 짝다리 — 한쪽 다리에 무게, 다른 다리는 옆으로 */
  hip: { arms: [[0.05, -0.35], [-0.12, 0]], legs: [[0, 0.02], [-0.05, 0.16]], head: [0, -0.1] },
  /** 두 손으로 책 들고 읽기 — 고개 숙임 */
  reading: { arms: [[-0.95, 0.32], [-0.95, 0.32]], legs: [[0, 0.04], [-0.08, 0.02]], head: [0.3, 0] },
  /** 한 손으로 휴대폰 보기 */
  phone: { arms: [[0.05, -0.04], [-1.05, 0.28]], legs: [[-0.12, 0.03], [0, 0.04]], head: [0.32, 0.05] },
} satisfies Record<string, Stance>
export type StanceKey = keyof typeof STANCES

/** 서점 손님 / 예배 중 서 있는 사람이 고를 자세 */
export const BROWSE_STANCES: readonly StanceKey[] = ['relaxed', 'behind', 'hip', 'reading', 'reading', 'phone', 'clasped']
export const WORSHIP_STANCES: readonly StanceKey[] = ['relaxed', 'clasped', 'clasped', 'chest', 'chest', 'behind', 'hip']

/** 문자열 → 0..1 (같은 사람은 항상 같은 자세) */
export function seedUnit(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193)
  // 끝 글자만 다른 이름(손님-1, 손님-2 …)도 골고루 갈리게 한 번 더 섞는다
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

export function pickStance(keys: readonly StanceKey[], u: number): { key: StanceKey; mirror: boolean } {
  const i = Math.min(keys.length - 1, Math.floor(u * keys.length))
  return { key: keys[i], mirror: (u * keys.length * 2) % 2 >= 1 }
}

const _a = new THREE.Matrix4(), _b = new THREE.Matrix4()

/** 자세의 몸 기준(발 밑) 부위 행렬들. side: -1 왼쪽, +1 오른쪽 */
export function stanceLocals(key: StanceKey, mirror = false) {
  const st: Stance = STANCES[key]
  const at = (s: number) => (mirror ? -s : s) < 0 ? 0 : 1
  const arm = (s: number) => {
    const [ax, az] = st.arms[at(s)]
    return armLocal(s, ax, az, new THREE.Matrix4())
  }
  const leg = (s: number) => {
    const [rx, rz] = st.legs[at(s)]
    return new THREE.Matrix4().makeTranslation(s * 0.13, 0.62, 0)
      .multiply(_a.makeRotationZ(s * rz))
      .multiply(_b.makeRotationX(rx))
  }
  // 고개: 목(머리 아래 0.22) 기준으로 숙이고 갸웃 — 머리카락도 같이 돈다
  const [hx, hz] = st.head
  const neck = new THREE.Matrix4().makeTranslation(0, 1.25, 0)
    .multiply(_a.makeRotationZ(mirror ? -hz : hz))
    .multiply(_b.makeRotationX(hx))
    .multiply(new THREE.Matrix4().makeTranslation(0, -1.25, 0))
  const onHead = (local: THREE.Matrix4) => new THREE.Matrix4().multiplyMatrices(neck, local)
  return { arm, leg, head: onHead(L.head), onHead }
}
