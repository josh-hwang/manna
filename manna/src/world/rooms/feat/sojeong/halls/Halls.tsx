/** B1 온유홀 · 믿음홀 · 꿈누리홀 (영상 '온유홀, 믿음홀, 꿈누리홀 내부'). 건축은 build.ts, 좌표는 layout.ts, 여기서는 빛만 */
import { useEffect, useMemo } from 'react'
import { PALETTE, hex } from '../../../../palette'
import { buildKumnuri, buildMideum, buildOnyu, type HallScene } from './build'
import { KUM_LIGHTS, MIDEUM_LIGHTS, ONYU_LIGHTS } from './layout'
import QtPeople from '../qt/QtPeople'
import { ONYU_QT } from '../qt/qtGroups'

function Hall({ build, lights, warm }: { build: () => HallScene; lights: [number, number, number, number, number][]; warm?: boolean }) {
  const scene = useMemo(build, [build])
  useEffect(() => () => scene.dispose(), [scene])
  const lamp = hex(warm ? PALETTE.hallLamp : PALETTE.lamp)
  return (
    <group>
      <hemisphereLight args={[hex(PALETTE.hemiSky), hex(PALETTE.ground), 0.6]} />
      <ambientLight args={[hex(PALETTE.ambient), 0.28]} />
      {lights.map(([x, y, z, i, d]) => (
        <pointLight key={`${x},${y},${z}`} args={[lamp, i, d, 1.4]} position={[x, y, z]} />
      ))}
      <primitive object={scene.root} />
    </group>
  )
}

// 온유홀: 탁자에 둘러앉아 QT 나누는 사람들 (화평홀처럼 이야기하고 끄덕이고 읽는다, 사용자 요청)
export const OnyuHall = () => (
  <>
    <Hall build={buildOnyu} lights={ONYU_LIGHTS} />
    <QtPeople list={ONYU_QT} live />
  </>
)
export const MideumHall = () => <Hall build={buildMideum} lights={MIDEUM_LIGHTS} warm />
export const KumnuriHall = () => <Hall build={buildKumnuri} lights={KUM_LIGHTS} warm />
