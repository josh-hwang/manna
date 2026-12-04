/**
 * 로비 소파·의자에 앉아 쉬는 사람들의 모습 (소정 작업, 사용자 요청:
 * '무릎 굽혀 자연스럽게 앉고, 커피 마시는 사람 · 책 읽는 사람 · 통화하는 사람 · 졸고 있는 사람 등 표정도 다양하게').
 * 팔 각도 [ax, az] 는 손이 입·귀·무릎에 닿도록 계산한 값. 순수 데이터 (three 없음).
 */
import type { FaceKey } from '../../../../avatar/blocky'
import type { CrowdProp } from '../../../../avatar/blockyCrowd'

export type RestKind = 'sip' | 'holdCup' | 'book' | 'call' | 'doze' | 'phone' | 'relax' | 'chat'
export interface RestPose {
  kind: RestKind
  face: FaceKey
  arms: [[number, number], [number, number]]
  head: { tilt: number; roll: number }
  lean: number
  prop?: CrowdProp
}
type A = [number, number]
const LAP: A = [-0.64, 0.45]
const SIP: A = [-2.09, -0.89] // 컵이 입 앞
const BOTH_FRONT: A = [-0.84, 0.87] // 두 손을 가슴 앞에 모음 (컵·휴대폰)
const BOOK: A = [-1.01, 0.72] // 책 양쪽 끝을 잡는다
const EAR: A = [-2.48, 0.18] // 휴대폰을 귀에
const CROSS_R: A = [-0.42, 1.2], CROSS_L: A = [-0.5, 1.12] // 팔짱
const GESTURE: A = [-1.75, -0.57] // 손짓하며 이야기

/** 같은 모습이어도 사람마다 조금씩 다르게 (j: 0~4) */
export function restPose(kind: RestKind, j: number): RestPose {
  const sgn = j % 2 ? 1 : -1
  switch (kind) {
    case 'sip': // 한 손으로 커피를 마신다, 다른 손은 무릎
      return { kind, face: j % 2 ? 'gentle' : 'calm', arms: j % 2 ? [LAP, SIP] : [SIP, LAP], head: { tilt: -0.06, roll: 0 }, lean: -0.08, prop: { kind: 'cup', hand: j % 2 ? 'R' : 'L' } }
    case 'holdCup': // 두 손으로 컵을 감싸 쥐고 쉰다
      return { kind, face: j % 3 ? 'smile' : 'blush', arms: [BOTH_FRONT, BOTH_FRONT], head: { tilt: 0.12, roll: sgn * 0.06 }, lean: -0.1, prop: { kind: 'cup', hand: 'both' } }
    case 'book': // 책을 들고 내려다본다
      return { kind, face: j % 2 ? 'glasses' : 'calm', arms: [BOOK, BOOK], head: { tilt: 0.32 + j * 0.02, roll: sgn * 0.04 }, lean: 0.04, prop: { kind: 'book', hand: 'both' } }
    case 'call': // 휴대폰을 귀에 대고 통화 (입을 벌리고 웃으며)
      return { kind, face: j % 2 ? 'grin' : 'joy', arms: j % 2 ? [LAP, EAR] : [EAR, LAP], head: { tilt: 0, roll: (j % 2 ? 1 : -1) * 0.16 }, lean: -0.06, prop: { kind: 'phone', hand: j % 2 ? 'R' : 'L', ear: true } }
    case 'doze': // 등받이에 기대 꾸벅꾸벅
      return { kind, face: 'doze', arms: [LAP, LAP], head: { tilt: 0.42, roll: sgn * 0.22 }, lean: -0.16, prop: { kind: 'zzz' } }
    case 'phone': // 두 손으로 휴대폰을 본다
      return { kind, face: j % 2 ? 'smile' : 'wink', arms: [BOTH_FRONT, BOTH_FRONT], head: { tilt: 0.45, roll: 0 }, lean: 0.06, prop: { kind: 'phone', hand: 'both' } }
    case 'relax': // 팔짱 끼고 등을 기댄다
      return { kind, face: j % 2 ? 'gentle' : 'calm', arms: [CROSS_L, CROSS_R], head: { tilt: -0.05, roll: sgn * 0.08 }, lean: -0.14 }
    case 'chat': // 옆 사람에게 손짓하며 이야기
      return { kind, face: j % 2 ? 'sing' : 'grin', arms: j % 2 ? [LAP, GESTURE] : [GESTURE, LAP], head: { tilt: -0.04, roll: sgn * 0.12 }, lean: 0.02 }
  }
}

/** 자리 순서대로 돌려 쓰는 모습 — 이웃한 자리끼리 겹치지 않게 섞은 순서 */
export const REST_ORDER: RestKind[] = ['sip', 'book', 'call', 'doze', 'phone', 'holdCup', 'relax', 'chat']
export const restFor = (i: number): RestPose => restPose(REST_ORDER[(i * 3) % REST_ORDER.length], (i * 7) % 5)
