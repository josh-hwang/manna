// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { cleanup, render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeAll, expect, it, vi } from 'vitest'

vi.mock('@react-three/fiber', () => ({ useFrame: () => {} }))
vi.mock('@react-three/drei', () => ({ Html: ({ children }: { children: ReactNode }) => <div>{children}</div> }))

import { sanitizePeer } from '../../net/presence'
import * as THREE from 'three'
import { equipHeadAccessory } from './accessories'
import { Avatar, defaultLook, labelY } from './Avatar'
import { blockyCharacter, bodyPose } from './blocky'
import { MoodIcon } from './MoodIcon'
import { HEAD_ITEMS, MOODS, sanitizeCustom } from './wardrobe'

beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => ({ fillRect() {}, set fillStyle(_: string) {} })) as never
  vi.spyOn(console, 'error').mockImplementation(() => {}) // three 태그를 DOM 으로 그릴 때 나는 경고
})
afterEach(cleanup)

const base = { nickname: '손님', outfitId: 'basic', look: defaultLook('u1'), position: [0, 0] as [number, number], facing: 0, walking: false }
const mood = () => document.querySelector('[data-mood]')

it('기분 12종 모두 서로 다른 고해상도(벡터) 그림이 있다', () => {
  expect(MOODS.map((m) => m.id)).toEqual(['none', 'smile', 'heart', 'cloud', 'star', 'sun', 'drop', 'bang', 'bolt', 'cross', 'note', 'rainbow', 'fire'])
  const arts = MOODS.flatMap((m) => (m.id === 'none' ? [] : [m.id])).map((id) => {
    const { container, unmount } = render(<MoodIcon id={id} size={34} />)
    const paths = Array.from(container.querySelectorAll('path')).map((p) => p.getAttribute('d'))
    expect(paths.length, id).toBeGreaterThan(0)
    expect(paths.join(' '), id).not.toMatch(/NaN|undefined/)
    unmount()
    return paths.join('|')
  })
  expect(new Set(arts).size).toBe(12)
})

it('고른 기분이 머리 위에 뜨고, 없음이거나 1인칭이면 뜨지 않는다', () => {
  const { rerender } = render(<Avatar {...base} custom={{ mood: 'heart' }} />)
  expect(mood()?.getAttribute('data-mood')).toBe('heart')
  rerender(<Avatar {...base} custom={{ mood: 'none' }} />)
  expect(mood()).toBeNull()
  rerender(<Avatar {...base} />)
  expect(mood()).toBeNull()
  rerender(<Avatar {...base} custom={{ mood: 'heart' }} hideLabel say="안녕하세요" />)
  expect(mood()).toBeNull()
})

it('기분은 다른 사람에게 전해지고, 모르는 값은 버린다', () => {
  expect(sanitizeCustom({ mood: 'cross' })).toEqual({ mood: 'cross' })
  expect(sanitizeCustom({ mood: 'none' })).toBeUndefined()
  expect(sanitizeCustom({ mood: 'toString' })).toBeUndefined()
  const peer = sanitizePeer({ id: 'a', nickname: 'ㄱ', pos: [0, 0], facing: 0, outfitId: 'basic', custom: { mood: 'sun' } }, new Set(['a']), ['basic'])
  expect(peer?.custom?.mood).toBe('sun')
})

it('기분은 이름표 바로 왼쪽에 붙는다', () => {
  render(<Avatar {...base} custom={{ mood: 'heart' }} />)
  const tag = mood()!.closest('.nametag')!
  expect(tag.textContent).toContain('손님')
  expect(tag.firstElementChild!.className).toBe('mood-float')
  expect(readFileSync('src/index.css', 'utf8')).toMatch(/\.mood-float \{ position: absolute; right: 100%;/)
})

it('이름표는 어떤 자세·머리 장식에서도 머리 꼭대기에서 0.15~0.25m 위에 있다', () => {
  for (const pose of ['stand', 'sit', 'kneel'] as const)
    for (const { id } of HEAD_ITEMS) {
      const ch = blockyCharacter({ ...defaultLook('u1'), hairStyle: 'short' }, { body: '#f3f1ec', accent: '#2e4568' })
      equipHeadAccessory(ch, id)
      bodyPose(ch, pose)
      ch.updateMatrixWorld(true)
      const gap = labelY(pose, id) - new THREE.Box3().setFromObject(ch).max.y
      expect(gap, `${pose} ${id}`).toBeGreaterThan(0.15)
      expect(gap, `${pose} ${id}`).toBeLessThan(0.25)
    }
})
