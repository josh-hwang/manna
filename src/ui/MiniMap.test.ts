import { beforeEach, expect, it } from 'vitest'
import { CHURCH, isWalkable } from '../config/church'
import { usePlayer } from '../state/player'
import { MAP_PLACES, jumpTo } from './MiniMap'

beforeEach(() => usePlayer.setState(usePlayer.getInitialState()))

it('약도에 기쁨홀·화평홀·원형커피숍·사랑홀 등 주요 장소가 있다', () => {
  const labels = MAP_PLACES.map((p) => p.label)
  for (const l of ['기쁨홀', '화평홀', '원형커피숍', '사랑홀', '사랑홀 로비', '지상주차장', '사랑홀 앞 광장', '두란노 서점']) expect(labels).toContain(l)
})

it('어느 장소를 눌러도 그 방, 걸을 수 있는 자리로 바로 간다 (앉아 있었어도 일어나서)', () => {
  for (const p of MAP_PLACES) {
    usePlayer.setState({ room: 'cafe', seated: true, pose: 'sit' })
    jumpTo(p)
    const s = usePlayer.getState()
    expect(s.room, p.label).toBe(p.room)
    expect(s.seated).toBe(false)
    expect(isWalkable(CHURCH.rooms[p.room], ...s.pos), `${p.label} ${s.pos}`).toBe(true)
  }
})

import { recordTrail, toMap, useTrail } from './MiniMap'
it('어느 방에 있든 내 위치를 약도 안에 찍는다', () => {
  for (const id of Object.keys(CHURCH.rooms) as (keyof typeof CHURCH.rooms)[]) {
    const r = CHURCH.rooms[id]
    const m = toMap(id, ...r.spawn)
    expect(m, id).not.toBeNull()
    expect(m![0]).toBeGreaterThanOrEqual(0)
    expect(m![0]).toBeLessThanOrEqual(200)
    expect(m![1]).toBeGreaterThanOrEqual(0)
    expect(m![1]).toBeLessThanOrEqual(150)
  }
})
it('동선은 0.5m 마다 한 점씩, 방이 바뀌면 새 점', () => {
  useTrail.setState({ points: [] })
  recordTrail('lobby', 0, 0)
  recordTrail('lobby', 0.2, 0)
  recordTrail('lobby', 0.8, 0)
  recordTrail('lobby2f', 0.8, 0)
  expect(useTrail.getState().points.map((p) => [p.room, p.x])).toEqual([['lobby', 0], ['lobby', 0.8], ['lobby2f', 0.8]])
})
