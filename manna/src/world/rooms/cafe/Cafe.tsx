/**
 * B1 원형커피숍 — 실제 교회 지하 원형 커피숍 영상 + docs/reference/phase2/cafe-layout.html 재현.
 * 건축은 build.ts, 좌표는 layout.ts. 여기서는 조명과 정리만 (점광원 5개).
 */
import { useEffect, useMemo } from 'react'
import { PALETTE, hex } from '../../palette'
import { buildCafe } from './build'
import { buildCafePeople } from './cafePeople'
import { polar } from './layout'
import ParkingPassPeek from '../feat/sojeong/cafe/ParkingPassPeek'
import BaristaGreeter from '../feat/sojeong/cafe/BaristaGreeter'

const LIGHTS: [number, number, number, number, number][] = [
  // x, y, z, 세기, 거리 — 가운데 하나 + 빛 천장 띠 아래 넷
  [0, 4.4, 0, 0.38, 16],
  ...[45, 135, 225, 315].map((b): [number, number, number, number, number] => {
    const [x, z] = polar(b, 9.2)
    return [x, 4.5, z, 0.36, 15]
  }),
]

export default function Cafe() {
  const cafe = useMemo(buildCafe, [])
  const people = useMemo(buildCafePeople, [])
  useEffect(() => () => { cafe.dispose(); people.dispose() }, [cafe, people])
  const lamp = hex(PALETTE.lamp)
  return (
    <group>
      <hemisphereLight args={[hex(PALETTE.hemiSky), hex(PALETTE.ground), 0.58]} />
      <ambientLight args={[hex(PALETTE.ambient), 0.18]} />
      {LIGHTS.map(([x, y, z, i, d]) => (
        <pointLight key={`${x},${z}`} args={[lamp, i, d, 1.4]} position={[x, y, z]} />
      ))}
      <primitive object={cafe.root} />
      {/* 지상주차장 유리문 너머 앞 통로 (소정 작업) */}
      <ParkingPassPeek />
      <primitive object={people.group} />
      {/* 카운터 점원: 가까워지면 손 흔들며 '어서오세요~' (소정 작업) */}
      <BaristaGreeter />
    </group>
  )
}
