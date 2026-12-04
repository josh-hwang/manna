/** 방에 서 있는 사람들 (npcs.ts) — 내 캐릭터와 같은 블록 모양, 바닥 높이(floorY)에 선다 */
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { CHURCH, type RoomId } from '../../../../../config/church'
import { buildCrowd } from '../../../../avatar/blockyCrowd'
import { PALETTE } from '../../../../palette'
import { npcsIn } from './npcs'

export default function StandingPeople({ room }: { room: RoomId }) {
  const crowd = useMemo(() => {
    const r = CHURCH.rooms[room]
    return buildCrowd(npcsIn(room).map((n) => ({
      m: new THREE.Matrix4().makeRotationY(n.facing).setPosition(n.x, r.floorY?.(n.x, n.z) ?? 0, n.z),
      top: n.top, bottom: n.bottom, sit: false, long: n.long, seed: n.id,
    })))
  }, [room])
  // 이름표 (tag 가 있는 사람만): 머리 위 작은 판 — 늘 카메라를 본다
  const tags = useMemo(() => {
    const r = CHURCH.rooms[room]
    return npcsIn(room).filter((n) => n.tag).map((n) => {
      const c = document.createElement('canvas')
      c.width = 512
      c.height = 112
      const g = c.getContext('2d')!
      g.fillStyle = PALETTE.dark
      g.beginPath()
      g.roundRect(4, 8, 504, 96, 48)
      g.fill()
      g.fillStyle = PALETTE.white
      g.font = '700 52px sans-serif'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText(n.tag!, 256, 58)
      const t = new THREE.CanvasTexture(c)
      t.colorSpace = THREE.SRGBColorSpace
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }))
      sp.scale.set(1.5, 0.33, 1)
      sp.position.set(n.x, (r.floorY?.(n.x, n.z) ?? 0) + 2.35, n.z)
      sp.renderOrder = 10
      return sp
    })
  }, [room])
  useEffect(() => () => {
    crowd.dispose()
    for (const sp of tags) {
      sp.material.map?.dispose()
      sp.material.dispose()
    }
  }, [crowd, tags])
  return (
    <>
      <primitive object={crowd.group} />
      {tags.map((sp) => <primitive key={sp.uuid} object={sp} />)}
    </>
  )
}
