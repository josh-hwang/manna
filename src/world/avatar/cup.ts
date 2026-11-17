/**
 * 손에 든 커피 컵 — 원형커피숍에서 받은 음료. 오른손 메쉬의 자식으로 붙어서
 * walkPose/kneelPose 가 손 행렬을 바꿔도 함께 움직인다. 컵을 들면 그 팔은 앞으로 들어 고정(holdArm).
 * 기하·재질은 모든 캐릭터가 같이 쓰는 캐시라 dispose 하지 않는다.
 */
import * as THREE from 'three'
import type { DrinkId } from '../../cafe/drinks'
import { PALETTE as P, hex } from '../palette'
import { armLocal, type BlockyCharacter } from './blocky'

export const CUP_NAME = 'drink-cup'
/** 오른손 (캐릭터가 +z를 볼 때 -x 쪽) */
export const CUP_HAND = -1
/** 컵 든 팔: 앞으로 든 각도 (레퍼런스 POSES.book 과 비슷) */
const HOLD_AX = -0.95
const HOLD_AZ = 0.08

/** 음료마다 뚜껑·슬리브 색 */
const LOOK: Record<DrinkId, { lid: string; sleeve: string }> = {
  americano: { lid: P.dark, sleeve: P.wood },
  latte: { lid: P.cream, sleeve: P.woodLight },
  yuja: { lid: P.flyerYellow, sleeve: P.goldWarm },
  choco: { lid: P.ring, sleeve: P.woodDeep },
}

let GEO: { body: THREE.CylinderGeometry; sleeve: THREE.CylinderGeometry; lid: THREE.CylinderGeometry } | null = null
const MAT = new Map<string, THREE.MeshStandardMaterial>()
const mat = (c: string) => {
  let m = MAT.get(c)
  if (!m) MAT.set(c, (m = new THREE.MeshStandardMaterial({ color: hex(c), roughness: 0.6 })))
  return m
}

/** 컵 하나 (바닥이 원점, 위로 0.19m) */
export function makeCup(drink: DrinkId): THREE.Group {
  GEO ??= {
    body: new THREE.CylinderGeometry(0.075, 0.058, 0.17, 14).translate(0, 0.085, 0),
    sleeve: new THREE.CylinderGeometry(0.079, 0.07, 0.07, 14).translate(0, 0.085, 0),
    lid: new THREE.CylinderGeometry(0.082, 0.08, 0.025, 14).translate(0, 0.18, 0),
  }
  const g = new THREE.Group()
  const { lid, sleeve } = LOOK[drink]
  g.add(new THREE.Mesh(GEO.body, mat(P.white)), new THREE.Mesh(GEO.sleeve, mat(sleeve)), new THREE.Mesh(GEO.lid, mat(lid)))
  return g
}

function hand(ch: BlockyCharacter): THREE.Mesh {
  return ch.userData.arms.find(([, , s]) => s === CUP_HAND)![1]
}

/** 손에 컵을 쥐여 준다 (null 이면 내려놓는다). 같은 음료면 그대로 */
export function holdCup(ch: BlockyCharacter, drink: DrinkId | null): void {
  const h = hand(ch)
  const old = h.children.find((c) => c.name === CUP_NAME)
  if (old && old.userData.drink === drink) return
  if (old) h.remove(old)
  if (!drink) return
  // 손 메쉬 좌표 = 팔 좌표 (손 상자 중심 y -0.56). 팔을 HOLD_AX 만큼 든 상태에서 컵이 똑바로 서도록 되돌린다
  const holder = new THREE.Group()
  holder.name = CUP_NAME
  holder.userData.drink = drink
  holder.position.set(0, -0.56, 0)
  holder.rotation.set(-HOLD_AX, 0, CUP_HAND * HOLD_AZ, 'XZY') // armLocal 회전(Rz·Rx)의 역
  const cup = makeCup(drink)
  cup.scale.setScalar(1.3) // 휴대폰 화면에서도 보이게 조금 크게
  cup.position.set(0, -0.07, 0.1) // 손 앞쪽, 손바닥에 걸치게
  holder.add(cup)
  h.add(holder)
}

const _m = new THREE.Matrix4()
/** 컵 든 팔을 앞으로 들어 고정 (walkPose 뒤에 부른다) */
export function holdArm(ch: BlockyCharacter): void {
  for (const [a, h, s] of ch.userData.arms) {
    if (s !== CUP_HAND) continue
    armLocal(s, HOLD_AX, HOLD_AZ, _m)
    a.matrix.copy(_m)
    h.matrix.copy(_m)
  }
}
