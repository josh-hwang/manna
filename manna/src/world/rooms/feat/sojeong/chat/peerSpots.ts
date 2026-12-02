/** 가까이 있는 사람마다 '💬 OO님과 대화하기' 지점 — 위치는 그 사람이 움직이는 대로 따라간다 (getter) */
import type { ActionSpot } from '../../../../Controls'
import { usePeers } from '../../../../../net/presence'
import { useDm } from './dm'

export const CHAT_RADIUS = 1.8

export function peerChatSpots(ids: string[]): ActionSpot[] {
  return ids.map((id): ActionSpot => {
    const peer = () => usePeers.getState().peers[id]
    return {
      get x() { return peer()?.pos[0] ?? 1e6 },
      get z() { return peer()?.pos[1] ?? 1e6 },
      get label() { return `💬 ${peer()?.nickname || '만나 친구'}님과 대화하기` },
      radius: CHAT_RADIUS,
      run() {
        const p = peer()
        if (p) useDm.getState().open({ id, nickname: p.nickname || '만나 친구' })
      },
    }
  })
}
