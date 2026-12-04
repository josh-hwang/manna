/** 로비 소파·의자에 앉아 쉬는 사람들 (커피 · 책 · 통화 · 졸기 · 휴대폰 · 팔짱 · 수다). 모습은 restPoses.ts. */
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { buildCrowd } from '../../../../avatar/blockyCrowd'
import { PALETTE as P } from '../../../../palette'
import type { QtSitter } from '../qt/qtGroups'
import { restFor } from './restPoses'

const TOPS = [P.carNavy, P.carBeige, P.carGreen, P.carBurgundy, P.carMint, P.white, P.carSky, P.posterPurple, P.woodLight]
const BOTTOMS = [P.dark, P.carNavy, P.carGrey, P.carBeige]

export default function RestingPeople({ list }: { list: QtSitter[] }) {
  const crowd = useMemo(() => buildCrowd(list.map((s, i) => {
    const r = restFor(i)
    return {
      m: new THREE.Matrix4().makeRotationY(s.ry).setPosition(s.x, 0, s.z),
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
    }
  })), [list])
  useEffect(() => () => crowd.dispose(), [crowd])
  return <primitive object={crowd.group} />
}
