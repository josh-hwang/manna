/** 사랑홀 강단 오른편 찬양팀 밴드 (소정 작업). SarangHall 안에 넣는다 (2층 사랑홀도 같은 장면이라 함께 보인다). */
import { useEffect, useMemo } from 'react'
import { buildBand } from './band'

export default function PraiseBand() {
  const band = useMemo(buildBand, [])
  useEffect(() => () => band.dispose(), [band])
  return <primitive object={band.root} />
}
