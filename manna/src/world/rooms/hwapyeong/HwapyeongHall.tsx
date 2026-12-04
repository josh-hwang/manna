/**
 * B1 화평홀 내부 — 사용자가 보낸 영상 재현. 건축은 build.ts, 좌표는 layout.ts. 여기서는 조명과 정리만 (점광원 6).
 */
import { useEffect, useMemo } from 'react'
import { PALETTE, hex } from '../../palette'
import { buildHwapyeong } from './build'
import { LIGHTS } from './layout'
import QtPeople from '../feat/sojeong/qt/QtPeople'
import { HWAPYEONG_QT, HWAPYEONG_QT_TABLES } from '../feat/sojeong/qt/qtGroups'

export default function HwapyeongHall() {
  const hall = useMemo(buildHwapyeong, [])
  useEffect(() => () => hall.dispose(), [hall])
  const lamp = hex(PALETTE.lamp)
  return (
    <group>
      <hemisphereLight args={[hex(PALETTE.hemiSky), hex(PALETTE.ground), 0.65]} />
      <ambientLight args={[hex(PALETTE.ambient), 0.18]} />
      {LIGHTS.map(([x, y, z, i, d]) => (
        <pointLight key={`${x},${z}`} args={[lamp, i, d, 1.4]} position={[x, y, z]} />
      ))}
      <primitive object={hall.root} />
      {/* QT 나눔 모임: 두 줄씩 마주 보고 앉아 QT 책을 펼친 사람들 (소정 작업) */}
      <QtPeople list={HWAPYEONG_QT} tables={HWAPYEONG_QT_TABLES} live />
    </group>
  )
}
