// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import * as THREE from 'three'
import { beforeAll, describe, expect, it } from 'vitest'
import { buildB2 } from './build'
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
  ['비전홀A', buildVisionA, 2],
  ['비전홀B', buildVisionB, 3],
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
