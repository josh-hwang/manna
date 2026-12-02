import { describe, expect, it } from 'vitest'
import { CHURCH, isWalkable } from '../../../../../config/church'
import { NPCS, npcReply } from './npcs'

describe('광장·주차장·복도에 서 있는 사람들 (사용자 요청)', () => {
  it('광장·주차장·복도에 여럿, 서 있는 자리 둘레는 걸을 수 있고 문에서 떨어져 있다', () => {
    expect(NPCS.filter((n) => n.room === 'outside').length).toBeGreaterThanOrEqual(8)
    expect(NPCS.filter((n) => n.room === 'foyer').length).toBeGreaterThanOrEqual(5)
    for (const n of NPCS) {
      const r = CHURCH.rooms[n.room]
      expect(isWalkable(r, n.x, n.z), n.id).toBe(false) // 사람 자리는 막혀 있다
      // 한 걸음 옆(1.3m)은 걸을 수 있다 — 다가가서 대화한다
      expect([[1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3]].some(([dx, dz]) => isWalkable(r, n.x + dx, n.z + dz)), n.id).toBe(true)
      for (const d of r.doors) expect(Math.hypot(d.at[0] - n.x, d.at[1] - n.z), `${n.id} ${d.to}`).toBeGreaterThan(2)
    }
  })

  it('인사 · QT · 기도에 맞게 답한다', () => {
    expect(npcReply('안녕하세요', 'text')).toMatch(/안녕|샬롬|반가/)
    expect(npcReply('같이 QT해요', 'qt')).toMatch(/말씀|묵상|QT/)
    expect(npcReply('기도해 주세요', 'text')).toContain('기도')
  })
})
