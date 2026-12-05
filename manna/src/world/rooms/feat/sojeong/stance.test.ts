import * as THREE from 'three'
import { expect, it } from 'vitest'
import { BROWSE_STANCES, STANCES, WORSHIP_STANCES, pickStance, seedUnit, stanceLocals, type StanceKey } from './stance'

const handAt = (m: THREE.Matrix4) => new THREE.Vector3(0, -0.56, 0).applyMatrix4(m)

it('같은 사람은 항상 같은 자세, 여러 사람이면 여러 자세가 섞인다', () => {
  expect(pickStance(BROWSE_STANCES, seedUnit('a'))).toEqual(pickStance(BROWSE_STANCES, seedUnit('a')))
  const keys = new Set(Array.from({ length: 40 }, (_, i) => pickStance(WORSHIP_STANCES, seedUnit(`p${i}`)).key))
  expect(keys.size).toBeGreaterThanOrEqual(4)
})

it('차렷이 아니다: 모든 자세에서 손이 몸 옆에 곧게 내려와 있지 않다', () => {
  const straight = handAt(new THREE.Matrix4().makeTranslation(0.345, 1.18, 0))
  for (const k of Object.keys(STANCES) as StanceKey[]) {
    const st = stanceLocals(k)
    const moved = Math.max(...[-1, 1].map((s) => handAt(st.arm(s)).distanceTo(straight.clone().setX(s * 0.345))))
    expect(moved, k).toBeGreaterThan(0.05)
  }
})

it('손이 바닥이나 머리 위로 가지 않고, 발은 바닥 근처에 있다', () => {
  for (const k of Object.keys(STANCES) as StanceKey[])
    for (const mirror of [false, true]) {
      const st = stanceLocals(k, mirror)
      for (const s of [-1, 1]) {
        const h = handAt(st.arm(s))
        expect(h.y, `${k} hand`).toBeGreaterThan(0.4)
        expect(h.y, `${k} hand`).toBeLessThan(1.5)
        const foot = new THREE.Vector3(0, -0.62, 0).applyMatrix4(st.leg(s))
        expect(Math.abs(foot.y), `${k} foot`).toBeLessThan(0.06)
      }
    }
})
