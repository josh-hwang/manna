// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import * as THREE from 'three'
import { beforeAll, describe, expect, it } from 'vitest'
import { buildB2 } from './build'
import { buildB2People } from './b2People'
import { buildDream } from '../dream/build'
import { buildVisionA } from '../visionA/VisionAHall'
import { buildVisionB } from '../visionB/VisionBHall'
import { buildSharon } from '../sharon/SharonHall'
import { buildB2Parking } from '../b2parking/B2Parking'
import { buildTrinity } from '../trinity/TrinityHall'
import { buildZion } from '../zion/ZionHall'
import { buildChungseong } from '../chungseong/ChungseongHall'
import { buildJds } from '../jds/JdsHall'

beforeAll(() => {
  const noop = () => {}
  const ctx = new Proxy({} as Record<string, unknown>, {
    get: (t, k) =>
      k in t
        ? t[k as string]
        : k === 'measureText'
          ? () => ({ width: 10 })
          : k === 'createLinearGradient' || k === 'createRadialGradient'
            ? () => ({ addColorStop: noop })
            : k === 'getImageData'
              ? () => ({ data: new Uint8ClampedArray(4) })
              : noop,
    set: (t, k, v) => ((t[k as string] = v), true),
  })
  HTMLCanvasElement.prototype.getContext = (() => ctx) as never
})

describe.each([
  ['B2 식당 · 로비', buildB2],
  ['B2 드림홀', buildDream],
  ['B2 비전홀A', buildVisionA],
  ['B2 비전홀B', buildVisionB],
  ['B2 샤론홀', buildSharon],
  ['B2 주차장', buildB2Parking],
  ['B2 트리니티 학생식당', buildTrinity],
  ['B2 시온홀', buildZion],
  ['B2 충성홀', buildChungseong],
  ['B2 JDS홀', buildJds],
])('%s 씬', (_, build) => {
  it('그림자 없음 · instanced 사용 · dispose 정상 동작', () => {
    const s = build()
    let shadow = 0, points = 0
    s.root.traverse((o) => {
      if (o instanceof THREE.PointLight) points++
      if (o.castShadow) shadow++
    })
    expect(shadow).toBe(0)
    expect(points).toBeLessThanOrEqual(6)
    s.dispose()
  })
})

it.each([
  ['비전홀A', buildVisionA, 8],
  ['비전홀B', buildVisionB, 8],
  ['트리니티 학생식당', buildTrinity, 4],
  ['드림홀', buildDream, 8],
  ['샤론홀', buildSharon, 1],
  ['시온홀', buildZion, 4],
  ['충성홀', buildChungseong, 4],
  ['JDS홀', buildJds, 7],
] as const)('%s 에 요청 인원(%i명)이 배치된다', (_, build, expected) => {
  const s = build()
  const heads = s.root.getObjectByName('person-head') as THREE.InstancedMesh | undefined
  expect(heads?.count).toBe(expected)
  s.dispose()
})

it('B2 새 방 소스에는 #rrggbb 색 리터럴이 없다 (PALETTE 만 사용)', () => {
  const files = [
    '../b2/layout.ts', '../b2/textures.ts', '../b2/build.ts', '../b2/roomKit.ts',
    '../dream/layout.ts', '../dream/textures.ts', '../dream/build.ts',
    '../visionA/layout.ts', '../visionA/VisionAHall.tsx',
    '../visionB/layout.ts', '../visionB/VisionBHall.tsx',
    '../sharon/layout.ts', '../sharon/SharonHall.tsx',
    '../b2parking/layout.ts', '../b2parking/B2Parking.tsx',
    '../trinity/layout.ts', '../trinity/TrinityHall.tsx',
    '../zion/layout.ts', '../zion/ZionHall.tsx',
    '../chungseong/layout.ts', '../chungseong/ChungseongHall.tsx',
    '../jds/layout.ts', '../jds/JdsHall.tsx',
  ]
  for (const f of files) {
    const src = readFileSync(resolve(__dirname, f), 'utf8')
    expect(src.match(/#[0-9a-fA-F]{3,8}\b/g), f).toBeNull()
  }
})

it('B2 식당 사람(8명)과 드림홀 사람(8명)이 시간에 따라 팔·고개 움직임을 갱신한다', () => {
  const mA = new THREE.Matrix4(), mB = new THREE.Matrix4()
  const b2p = buildB2People()
  const b2Arm = b2p.group.getObjectByName('person-arm') as THREE.InstancedMesh
  b2p.update(0)
  b2Arm.getMatrixAt(1, mA)
  b2p.update(1.4)
  b2Arm.getMatrixAt(1, mB)
  expect(mA.equals(mB)).toBe(false)
  b2p.dispose()

  const dr = buildDream()
  const drArm = dr.root.getObjectByName('person-arm') as THREE.InstancedMesh
  const drHead = dr.root.getObjectByName('person-head') as THREE.InstancedMesh
  dr.update(0)
  drArm.getMatrixAt(2, mA)
  dr.update(1.5)
  drArm.getMatrixAt(2, mB)
  expect(mA.equals(mB)).toBe(false)
  drHead.getMatrixAt(1, mA)
  dr.update(2.7)
  drHead.getMatrixAt(1, mB)
  expect(mA.equals(mB)).toBe(false)
  dr.dispose()
})

it('드림홀 출입문 3개는 내·외부 모두 유리 반사 효과 없이 목문으로 통일된다', () => {
  const b2 = buildB2()
  const dr = buildDream()
  for (const pair of ['dream-w', 'dream-n', 'dream-s']) {
    expect(b2.root.getObjectByName(`door-${pair}`)?.children.length).toBe(0)
    expect(dr.root.getObjectByName(`door-${pair}`)?.children.length).toBe(0)
  }
  b2.dispose()
  dr.dispose()
})

it('시온홀·충성홀은 테이블 없이 바닥 방석에 둥글게 둘러앉는 배치로 구성된다', () => {
  const zion = buildZion()
  expect(zion.root.getObjectByName('zion-table')).toBeUndefined()
  expect(zion.root.getObjectByName('zion-floor-cushions')).toBeDefined()
  zion.dispose()

  const cs = buildChungseong()
  expect(cs.root.getObjectByName('chungseong-cushion-0')).toBeDefined()
  expect(cs.root.getObjectByName('chungseong-cushion-5')).toBeDefined()
  cs.dispose()
})

it('비전홀A에는 테이블 다리(6테이블 × 4개 = 24개)와 앞 칠판이 배치되고 사람들이 움직이며 대화한다', () => {
  const va = buildVisionA()
  const legs = va.root.getObjectByName('visionA-table-legs') as THREE.InstancedMesh | undefined
  expect(legs?.count).toBe(24)
  expect(va.root.getObjectByName('visionA-board')).toBeDefined()
  const arm = va.root.getObjectByName('person-arm') as THREE.InstancedMesh
  const mA = new THREE.Matrix4(), mB = new THREE.Matrix4()
  va.update(0)
  arm.getMatrixAt(8, mA)
  va.update(1.4)
  arm.getMatrixAt(8, mB)
  expect(mA.equals(mB)).toBe(false)
  va.dispose()

  const vb = buildVisionB()
  expect(vb.root.getObjectByName('visionB-banner')).toBeDefined()
  const armB = vb.root.getObjectByName('person-arm') as THREE.InstancedMesh
  vb.update(0)
  armB.getMatrixAt(8, mA)
  vb.update(1.4)
  armB.getMatrixAt(8, mB)
  expect(mA.equals(mB)).toBe(false)
  vb.dispose()
})
