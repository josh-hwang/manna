// @vitest-environment jsdom
import * as THREE from 'three'
import { beforeAll, expect, it } from 'vitest'
import { blockyCharacter, defaultLook, kneelPose, walkPose } from './blocky'
import { CUP_HAND, CUP_NAME, holdCup } from './cup'

beforeAll(() => {
  // jsdom 캔버스: 얼굴 픽셀 텍스처용 가짜 2D 컨텍스트
  HTMLCanvasElement.prototype.getContext = (() => ({ fillRect() {}, set fillStyle(_: string) {} })) as never
})

const make = () => blockyCharacter(defaultLook('u1'), { body: '#8fa3b8', accent: '#5b6f84' })
const cups = (ch: THREE.Object3D) => {
  const out: THREE.Object3D[] = []
  ch.traverse((o) => o.name === CUP_NAME && out.push(o))
  return out
}

it('컵은 한 손(손 메쉬)의 자식으로 붙고, 바꾸면 하나만 남고, null이면 사라진다', () => {
  const ch = make()
  holdCup(ch, 'latte')
  expect(cups(ch)).toHaveLength(1)
  const hand = ch.userData.arms.find(([, , s]) => s === CUP_HAND)![1]
  expect(cups(ch)[0].parent).toBe(hand)
  holdCup(ch, 'yuja')
  expect(cups(ch)).toHaveLength(1)
  expect(cups(ch)[0].userData.drink).toBe('yuja')
  holdCup(ch, null)
  expect(cups(ch)).toHaveLength(0)
})

it('걷기·무릎 꿇기 애니메이션 뒤에도 컵이 손에 남는다', () => {
  const ch = make()
  holdCup(ch, 'americano')
  walkPose(ch, 1.3, 1)
  kneelPose(ch, true)
  kneelPose(ch, false)
  expect(cups(ch)).toHaveLength(1)
  // 손을 따라 움직인다: 월드 위치가 손 끝 근처
  ch.updateMatrixWorld(true)
  const p = cups(ch)[0].getWorldPosition(new THREE.Vector3())
  expect(p.y).toBeGreaterThan(0.4)
  expect(p.y).toBeLessThan(1.4)
})
