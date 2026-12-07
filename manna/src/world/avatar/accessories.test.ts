// @vitest-environment jsdom
import * as THREE from 'three'
import { beforeAll, expect, it } from 'vitest'
import { blockyCharacter, defaultLook, walkPose } from './blocky'
import {
  HAND_ACC_SIDE, adjustGuitar, equipBagAccessory, equipHandAccessory, equipHeadAccessory, holdAccessoryArm,
} from './accessories'
import { HAND_ITEMS, sanitizeCustom } from './wardrobe'

beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => ({ fillRect() {}, set fillStyle(_: string) {} })) as never
})

const countMeshes = (root: THREE.Object3D) => {
  let n = 0
  root.traverse((o) => { if ((o as THREE.Mesh).isMesh) n++ })
  return n
}
const countByName = (root: THREE.Object3D, name: string) => {
  let n = 0
  root.traverse((o) => { if (o.name === name) n++ })
  return n
}

it('손 소품·가방·머리 장식이 각각 알맞은 부위(왼손·몸통·머리)에 장착되고 none 시 제거된다', () => {
  const ch = blockyCharacter({ ...defaultLook('u1'), hairStyle: 'ponytail' }, { body: '#f3f1ec', accent: '#2e4568', pattern: 'shirt' })
  equipHandAccessory(ch, 'bible')
  equipBagAccessory(ch, 'angel_wings')
  equipHeadAccessory(ch, 'halo')

  expect(countByName(ch, 'acc-hand')).toBe(1)
  expect(countByName(ch, 'acc-bag')).toBe(1)
  expect(countByName(ch, 'acc-head')).toBe(1)

  const leftHand = ch.userData.arms.find(([, , s]) => s === HAND_ACC_SIDE)![1]
  expect(leftHand.children.some((c) => c.name === 'acc-hand')).toBe(true)
  expect(ch.userData.torsoMesh.children.some((c) => c.name === 'acc-bag')).toBe(true)
  expect(ch.userData.headMesh.children.some((c) => c.name === 'acc-head')).toBe(true)

  walkPose(ch, 1.2, 1)
  holdAccessoryArm(ch)

  equipHandAccessory(ch, 'none')
  equipBagAccessory(ch, 'none')
  equipHeadAccessory(ch, 'none')
  expect(countByName(ch, 'acc-hand')).toBe(0)
  expect(countByName(ch, 'acc-bag')).toBe(0)
  expect(countByName(ch, 'acc-head')).toBe(0)
})

it('sanitizeCustom 은 유효하지 않은 ID 와 none 값을 걸러낸다', () => {
  expect(sanitizeCustom({
    clothes: 'hanbok_royal',
    hair: 'twintails',
    hand: 'bouquet',
    bag: 'none',
    head: 'invalid_hat',
  })).toEqual({
    clothes: 'hanbok_royal',
    hair: 'twintails',
    hand: 'bouquet',
  })
})

it('큐티책·과자·핸드폰·기타를 왼손에 들 수 있다 (큐티책은 무료)', () => {
  const ch = blockyCharacter(defaultLook('u1'), { body: '#f3f1ec', accent: '#2e4568' })
  const leftHand = ch.userData.arms.find(([, , s]) => s === HAND_ACC_SIDE)![1]
  for (const id of ['qtbook', 'snack', 'phone', 'guitar'] as const) {
    expect(HAND_ITEMS.some((i) => i.id === id), id).toBe(true)
    equipHandAccessory(ch, id)
    const held = leftHand.children.filter((c) => c.name === 'acc-hand')
    expect(held, id).toHaveLength(1)
    expect(held[0].userData.accId).toBe(id)
    expect(countMeshes(held[0]), id).toBeGreaterThanOrEqual(3)
    expect(sanitizeCustom({ hand: id })).toEqual({ hand: id })
  }
  expect(HAND_ITEMS.find((i) => i.id === 'qtbook')!.price).toBe(0)
})

it('기타는 앉으면 무릎 위로 올라오고, 표현 동작 중에는 잠시 숨는다', () => {
  const ch = blockyCharacter(defaultLook('u1'), { body: '#f3f1ec', accent: '#2e4568' })
  adjustGuitar(ch, true, true) // 기타가 없으면 아무 일도 없다
  equipHandAccessory(ch, 'guitar')
  const guitar = ch.getObjectByName('acc-guitar')!
  adjustGuitar(ch, false, false)
  const standY = guitar.position.y
  adjustGuitar(ch, true, false)
  expect(guitar.position.y).toBeGreaterThan(standY)
  adjustGuitar(ch, false, true)
  expect(guitar.visible).toBe(false)
  adjustGuitar(ch, false, false)
  expect(guitar.visible).toBe(true)
  expect(guitar.position.y).toBe(standY)
})
