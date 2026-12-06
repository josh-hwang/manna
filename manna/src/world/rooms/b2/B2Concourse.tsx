/**
 * B2 식당 · 로비 복도 — 지하2층 도면도.png + 레퍼런스 영상 재현.
 * 점광원 6개 이하, 그림자 없음.
 */
import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { PALETTE, hex } from '../../palette'
import { buildB2 } from './build'
import { buildB2People } from './b2People'
import { B2_LIGHTS, B2_STAIRS } from './layout'
import { buildCafePeek } from '../feat/sojeong/b2CafePeek'

export default function B2Concourse() {
  const b2 = useMemo(buildB2, [])
  const people = useMemo(buildB2People, [])
  useEffect(() => () => { b2.dispose(); people.dispose() }, [b2, people])
  // 커피숍 계단 꼭대기 개구부 너머 원형커피숍 한 귀퉁이 (소정 작업, 사용자 요청)
  const peek = useMemo(() => {
    const s = B2_STAIRS.find((t) => t.id === 'cafe')!
    return buildCafePeek({ x: s.x, z: s.zEnd - 0.13, y: s.baseY + s.steps * s.rise })
  }, [])
  useEffect(() => () => peek.dispose(), [peek])
  useFrame(({ clock }) => {
    people.update(clock.elapsedTime)
  })
  const lamp = hex(PALETTE.lamp)
  return (
    <group>
      <hemisphereLight args={[hex(PALETTE.hemiSky), hex(PALETTE.ground), 0.56]} />
      <ambientLight args={[hex(PALETTE.ambient), 0.16]} />
      {B2_LIGHTS.map(([x, y, z, i, d]) => (
        <pointLight key={`${x},${z}`} args={[lamp, i, d, 1.4]} position={[x, y, z]} />
      ))}
      <primitive object={b2.root} />
      <primitive object={peek.root} />
      <primitive object={people.group} />
    </group>
  )
}
