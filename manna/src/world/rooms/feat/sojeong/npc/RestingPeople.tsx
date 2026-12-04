/** 로비 소파·의자에 앉아 쉬는 사람들 (커피 · 책 · 통화 · 졸기 · 휴대폰 · 팔짱 · 수다). 모습은 restPoses.ts. */
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { buildCrowd } from '../../../../avatar/blockyCrowd'
import { PALETTE as P } from '../../../../palette'
import type { QtSitter } from '../qt/qtGroups'
import { restFor } from './restPoses'

const TOPS = [P.carNavy, P.carBeige, P.carGreen, P.carBurgundy, P.carMint, P.white, P.carSky, P.posterPurple, P.woodLight]
const BOTTOMS = [P.dark, P.carNavy, P.carGrey, P.carBeige]

/** 앉는 가구에 맞춤: forward 자리에서 앞으로(m) · lift 엉덩이 높이 더함 · thigh 넓적다리 길이 — 무릎이 방석 끝을 넘어 정강이가 앞으로 내려온다 */
export interface SeatFit { forward: number; lift: number; thigh: number }
export const SOFA_FIT: SeatFit = { forward: 0.12, lift: 0.1, thigh: 0.66 } // 1층 로비 1인 소파 (방석 위 0.54, 앞 끝 0.47)
export const ARMCHAIR_FIT: SeatFit = { forward: 0, lift: 0.1, thigh: 0.58 } // 2층 로비 나무 팔걸이 의자 (방석 위 0.54, 앞 끝 0.24)

export default function RestingPeople({ list, fit }: { list: QtSitter[]; fit?: SeatFit }) {
  const crowd = useMemo(() => buildCrowd(list.map((s, i) => {
    const r = restFor(i)
    return {
      m: new THREE.Matrix4().makeRotationY(s.ry).setPosition(s.x + Math.sin(s.ry) * (fit?.forward ?? 0), 0, s.z + Math.cos(s.ry) * (fit?.forward ?? 0)),
      top: TOPS[(i * 5 + 3) % TOPS.length],
      bottom: BOTTOMS[(i * 3) % BOTTOMS.length],
      sit: true,
      long: i % 3 === 1,
      seed: s.seed,
      face: r.face,
      arms: r.arms,
      head: r.head,
      lean: r.lean,
      prop: r.prop,
      sitLift: fit?.lift,
      thigh: fit?.thigh,
    }
  })), [list, fit])
  useEffect(() => () => crowd.dispose(), [crowd])
  return <primitive object={crowd.group} />
}
