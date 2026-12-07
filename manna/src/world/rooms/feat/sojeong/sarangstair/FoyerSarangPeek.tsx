/** B1 로비 남벽 입구 너머로 보이는 사랑홀 계단(남) — 같은 건물을 180° 돌려 벽 뒤에 붙인다 (로비 안에서 계단이 바로 보이게). FoyerHall 안에 넣는다 */
import { useEffect, useMemo } from 'react'
import { buildSarangStair } from './build'
import { SHAFT, SOUTH } from './layout'

export default function FoyerSarangPeek() {
  const scene = useMemo(() => {
    const s = buildSarangStair({ peek: true })
    s.root.rotation.y = Math.PI
    s.root.position.set(SOUTH.x, 0, SOUTH.zWall + SHAFT.z1)
    return s
  }, [])
  useEffect(() => () => scene.dispose(), [scene])
  return <primitive object={scene.root} />
}
