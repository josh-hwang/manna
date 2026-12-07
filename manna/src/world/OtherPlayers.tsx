import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { CHURCH } from '../config/church'
import { BROADCAST_MS, interpolate, joinRoom, usePeers, type PeerState } from '../net/presence'
import { isPreview } from '../state/previewData'
import { usePlayer } from '../state/player'
import { useProfile } from '../state/profile'
import { useWardrobe } from '../state/wardrobe'
import { badgesFor } from '../ui/badges'
import { useSpeech } from './speech'
import { Avatar } from './avatar/Avatar'
import { defaultLook } from './avatar/blocky'

const WALK_MS = 300

function Peer({ id }: { id: string }) {
  const group = useRef<THREE.Group>(null)
  const head = usePeers((s) => s.peers[id])
  const look = useMemo(() => defaultLook(id), [id])
  const [walking, setWalking] = useState(false)
  const walkRef = useRef(false)

  useFrame(() => {
    const { peers, prevs, movedAt } = usePeers.getState()
    const next = peers[id], prev = prevs[id]
    if (!next || !prev || !group.current) return
    // 한 간격만큼 늦춰 그려서 항상 두 샘플 사이를 보간
    const now = Date.now()
    const [x, z] = next.seated ? next.pos : interpolate(prev, next, now - BROADCAST_MS)
    // 커피숍 가운데 단처럼 한 칸 높은 바닥
    const room = CHURCH.rooms[usePlayer.getState().room]
    group.current.position.set(x, room.floorY?.(x, z) ?? 0, z)
    group.current.rotation.y = next.facing
    const w = !next.seated && now - (movedAt[id] ?? 0) < WALK_MS
    if (w !== walkRef.current) {
      walkRef.current = w
      setWalking(w)
    }
  })

  if (!head) return null
  return (
    <group ref={group} position={[head.pos[0], 0, head.pos[1]]} rotation-y={head.facing}>
      <Avatar nickname={head.nickname} outfitId={head.outfitId} look={look} position={[0, 0]} facing={0} walking={walking} badges={head.badges} kneeling={head.pose === 'kneel'} sitting={head.pose === 'sit'} drink={head.drink} emote={head.emote} say={head.say?.text} custom={head.custom} />
    </group>
  )
}

/** 같은 방의 다른 방문자들. 미리보기(Supabase 없음)에서는 채널에 들어가지 않는다. */
export default function OtherPlayers() {
  const room = usePlayer((s) => s.room)
  const ids = usePeers((s) => Object.keys(s.peers).join('|'))

  useEffect(() => {
    if (isPreview(import.meta.env)) return
    return joinRoom(room, (): PeerState => {
      const { pos, facing, pose, drink, emote } = usePlayer.getState()
      const say = useSpeech.getState().mine
      const p = useProfile.getState().profile!
      const custom = useWardrobe.getState().equipped
      const hasCustom = Object.keys(custom).length > 0
      return {
        id: p.id, nickname: p.nickname ?? '', outfitId: p.equipped_outfit,
        pos, facing, seated: pose !== 'stand', pose, drink, ...(emote ? { emote } : {}), ...(say ? { say } : {}), ...(hasCustom ? { custom } : {}), badges: badgesFor(p), t: Date.now(),
      }
    })
  }, [room])

  return <>{ids ? ids.split('|').map((id) => <Peer key={id} id={id} />) : null}</>
}
