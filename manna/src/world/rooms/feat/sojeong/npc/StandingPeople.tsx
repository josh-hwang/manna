/** 방에 서 있는 사람들 (npcs.ts) — 내 캐릭터와 같은 블록 모양, 바닥 높이(floorY)에 선다 */
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { CHURCH, type RoomId } from '../../../../../config/church'
import { buildCrowd } from '../../../../avatar/blockyCrowd'
import { npcsIn } from './npcs'

export default function StandingPeople({ room }: { room: RoomId }) {
  const crowd = useMemo(() => {
    const r = CHURCH.rooms[room]
    return buildCrowd(npcsIn(room).map((n) => ({
      m: new THREE.Matrix4().makeRotationY(n.facing).setPosition(n.x, r.floorY?.(n.x, n.z) ?? 0, n.z),
      top: n.top, bottom: n.bottom, sit: false, long: n.long, seed: n.id,
    })))
  }, [room])
  useEffect(() => () => crowd.dispose(), [crowd])
  return <primitive object={crowd.group} />
}
