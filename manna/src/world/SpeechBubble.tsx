/** 말풍선 모양(꼬리 달린 흰 풍선) + 서 있는 사람(npc) 머리 위 말풍선 */
import { Html } from '@react-three/drei'
import { CHURCH, type RoomId } from '../config/church'
import { npcsIn } from './rooms/feat/sojeong/npc/npcs'
import { useSpeech } from './speech'

export function SpeechBubble({ text }: { text: string }) {
  return <div className="speech">{text}</div>
}

export function NpcBubbles({ room }: { room: RoomId }) {
  const npc = useSpeech((s) => s.npc)
  const floorY = CHURCH.rooms[room].floorY
  return (
    <>
      {npcsIn(room).filter((n) => npc[n.id]).map((n) => (
        <Html key={n.id} position={[n.x, (floorY?.(n.x, n.z) ?? 0) + 2.35, n.z]} center zIndexRange={[1, 0]} style={{ pointerEvents: 'none' }}>
          <SpeechBubble text={npc[n.id].text} />
        </Html>
      ))}
    </>
  )
}
