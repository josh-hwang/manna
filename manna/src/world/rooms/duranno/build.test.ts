// @vitest-environment jsdom
import * as THREE from 'three'
import { beforeAll, describe, expect, it } from 'vitest'
import { buildDuranno1F, buildDuranno2F } from './build'

/** jsdom 에는 캔버스 2D 가 없다: 무엇을 불러도 조용히 받아 주는 가짜 컨텍스트 */
beforeAll(() => {
  const noop = () => {}
  const ctx = new Proxy({} as Record<string, unknown>, {
    get: (t, k) => (k in t ? t[k as string] : k === 'measureText' ? () => ({ width: 10 }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop: noop }) : k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : noop),
    set: (t, k, v) => ((t[k as string] = v), true),
  })
  HTMLCanvasElement.prototype.getContext = (() => ctx) as never
})

function stats(root: THREE.Object3D) {
  let points = 0, shadow = 0, meshes = 0, instanced = 0
  const names = new Set<string>()
  root.traverse((o) => {
    if (o instanceof THREE.PointLight) points++
    if (o.castShadow) shadow++
    if (o instanceof THREE.Light && o.castShadow) shadow++
    if (o instanceof THREE.InstancedMesh) instanced++
    else if (o instanceof THREE.Mesh) meshes++
    if (o.name) names.add(o.name.split(':')[0])
  })
  return { points, shadow, meshes, instanced, names }
}

describe.each([
  ['1F 서점', buildDuranno1F],
  ['2F 카페', buildDuranno2F],
])('%s 씬', (_, build) => {
  it('점광원 6개 이하, 그림자를 드리우는 물체·조명 없음', () => {
    const s = build()
    const st = stats(s.root)
    expect(st.points).toBeGreaterThan(0)
    expect(st.points).toBeLessThanOrEqual(6)
    expect(st.shadow).toBe(0)
    s.dispose()
  })

  it('반복 물체는 InstancedMesh, 정적 메시는 합쳐서 draw call 이 적다', () => {
    const s = build()
    const st = stats(s.root)
    expect(st.instanced).toBeGreaterThan(8)
    expect(st.meshes + st.instanced).toBeLessThan(220)
    s.dispose()
  })
})

describe('시안 물체·사인이 있다', () => {
  it('1F: duranno 사인, 계산대, 진열 테이블 6, 신간 테이블·사인, 카드 진열대, 굿즈벽, WHY JESUS 챌판 문구', () => {
    const s = buildDuranno1F()
    const { names } = stats(s.root)
    for (const n of ['duranno-sign', 'counter', 'cloth-table', 'new-books-tv', 'new-books-sign', 'card-stand', 'goods-wall', 'riser', 'frame', 'cafe-poster', 'book', 'track-lamp', 'stair-tread'])
      expect(names.has(n), n).toBe(true)
    const risers: string[] = []
    s.root.traverse((o) => { if (o.name.startsWith('riser:')) risers.push(o.name.slice(6)) })
    expect(risers).toContain('WHY JESUS')
    expect(risers).toContain('MY JESUS')
    expect(risers).toContain('많은 방황 끝에 만난 예수는')
    s.dispose()
  })

  it('2F: 메뉴보드·쇼케이스·로봇·아이비·기도 벽·반납하는 곳·GOD is LOVE·41 세미나실 사인·문 포스터·시계 9개·긴 테이블', () => {
    const s = buildDuranno2F()
    const { names } = stats(s.root)
    for (const n of ['menu-board', 'pastry-showcase', 'serving-robot', 'ivy-curtain', 'prayer-wall', 'sign-prayer', 'book-return', 'sign-return',
      'extinguisher', 'god-is-love', 'sign-lean', 'sign-41', 'sign-seminar', 'poster', 'art-gallery', 'clock', 'long-table', 'wall-fan',
      'guitar-case', 'cafe-seat', 'riser'])
      expect(names.has(n), n).toBe(true)
    let clocks = 0
    s.root.traverse((o) => { if (o.name === 'clock') clocks++ })
    expect(clocks).toBe(9)
    s.dispose()
  })
})
