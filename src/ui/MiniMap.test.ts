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
