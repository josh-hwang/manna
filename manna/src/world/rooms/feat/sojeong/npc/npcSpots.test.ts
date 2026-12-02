import { describe, expect, it } from 'vitest'
import { usePlayer } from '../../../../../state/player'
import { FOYER_SPOTS } from '../../../foyer/spots'
import { useDm } from '../chat/dm'
import { FOYER_SOFA_SITTERS } from '../qt/qtGroups'
import { npcChatSpots } from './npcSpots'

describe('소파에 앉은 사람과도 대화 (사용자 요청)', () => {
  it('복도 소파에 앉은 사람마다 대화 지점이 있고, 누르면 대화창이 열린다', () => {
    const spots = npcChatSpots('foyer').filter((s) => FOYER_SOFA_SITTERS.some((q) => q.x === s.x && q.z === s.z))
    expect(spots).toHaveLength(FOYER_SOFA_SITTERS.length)
    spots[0].run()
    expect(useDm.getState().partner?.id).toMatch(/^npc:sofa:/)
    useDm.getState().close()
  })

  it('소파에 앉기는 사람이 앉아 있는 소파를 피한다', () => {
    usePlayer.setState({ room: 'foyer', pos: [FOYER_SOFA_SITTERS[0].x, FOYER_SOFA_SITTERS[0].z + 1] })
    for (const s of FOYER_SPOTS.filter((x) => x.label === '소파에 앉기')) {
      s.run()
      const p = usePlayer.getState().pos
      expect(FOYER_SOFA_SITTERS.some((q) => Math.hypot(q.x - p[0], q.z - p[1]) < 0.3)).toBe(false)
      usePlayer.getState().stand()
    }
  })
})
