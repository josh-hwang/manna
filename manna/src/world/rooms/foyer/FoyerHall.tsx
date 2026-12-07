/**
 * B1 화평홀·기쁨홀 로비 — 실제 교회 영상(커피숍 → 계단 → 화평홀·기쁨홀 → Information·유리 양문) 재현.
 * 건축은 build.ts, 좌표는 layout.ts. 여기서는 조명과 정리만 (점광원 FOYER_LIGHTS ≤ 6).
 */
import { useEffect, useMemo } from 'react'
import { PALETTE, hex } from '../../palette'
import { buildFoyer } from './build'
import { FOYER_LIGHTS } from './layout'
import WelcomeDesk from '../feat/sojeong/WelcomeDesk'
import StandingPeople from '../feat/sojeong/npc/StandingPeople'
import RestingPeople, { SOFA_FIT } from '../feat/sojeong/npc/RestingPeople'
import { FOYER_SOFA_SITTERS } from '../feat/sojeong/qt/qtGroups'
import FoyerStairDoor from '../feat/sojeong/hpstair/FoyerStairDoor'
import FoyerSarangPeek from '../feat/sojeong/sarangstair/FoyerSarangPeek'

export default function FoyerHall() {
  const foyer = useMemo(buildFoyer, [])
  useEffect(() => () => foyer.dispose(), [foyer])
  const lamp = hex(PALETTE.lamp)
  return (
    <group>
      <hemisphereLight args={[hex(PALETTE.hemiSky), hex(PALETTE.ground), 0.6]} />
      <ambientLight args={[hex(PALETTE.ambient), 0.16]} />
      {FOYER_LIGHTS.map(([x, y, z, i, d]) => (
        <pointLight key={`${x},${z}`} args={[lamp, i, d, 1.4]} position={[x, y, z]} />
      ))}
      <primitive object={foyer.root} />
      {/* Information 데스크 안내 직원: 지나갈 때마다 '환영합니다~' (소정 작업) */}
      <WelcomeDesk />
      <StandingPeople room="foyer" />
      {/* 복도 1인 소파에 앉은 사람들 (소정 작업, 사용자 요청) */}
      <RestingPeople list={FOYER_SOFA_SITTERS} fit={SOFA_FIT} />
      {/* 북벽 화평홀 옆 계단실 문 (→ 1F 사랑홀 로비, 소정 작업) */}
      <FoyerStairDoor />
      <FoyerSarangPeek />
    </group>
  )
}
