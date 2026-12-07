import { beforeEach, expect, it } from 'vitest'
import { CHURCH, isWalkable } from '../config/church'
import { usePlayer } from '../state/player'
import { B2_STAIRS, CAFETERIA_SPAWN, b2Area } from '../world/rooms/b2/layout'
import { MAP_PLACES, TAB_PLACES, hideMapName, jumpTo, shapeBox } from './MiniMap'

it('약도 그림에는 계단 · 복도 · 로비 · 길 · 통로 이름을 쓰지 않는다 (중요한 홀 이름은 그대로)', () => {
  for (const n of ['계단', '복도 로비', '로비', '길', '통로']) expect(hideMapName(n), n).toBe(true)
  for (const [, n] of TAB_PLACES) expect(hideMapName(n), n).toBe(false)
})

beforeEach(() => usePlayer.setState(usePlayer.getInitialState()))

it('약도 아래 장소 버튼은 사용자 목록의 중요한 홀만, 모두 약도에 있는 곳', () => {
  for (const [label] of TAB_PLACES) expect(MAP_PLACES.some((p) => p.label === label), label).toBe(true)
  const byFloor = (f: string) => TAB_PLACES.filter(([l]) => MAP_PLACES.find((p) => p.label === l)!.floor === f).map(([, n]) => n)
  expect(byFloor('B2')).toEqual(['드림홀', '비전홀A', '비전홀B', '샤론홀', '충성홀', '시온홀', 'JDS홀', 'B2 주차장'])
  expect(byFloor('B1')).toEqual(['원형커피숍', '화평홀', '기쁨홀', '믿음홀', '온유홀', '두란노서점'])
  expect(byFloor('1F')).toEqual(['사랑홀', '원형광장', '선교동(두란노홀)', '지상주차장'])
  expect(byFloor('2F')).toEqual(['사랑홀2층'])
})

it('약도에 기쁨홀·화평홀·원형커피숍·사랑홀·드림홀·식당·비전홀·샤론홀·B2주차장 등 주요 장소가 있다', () => {
  const labels = MAP_PLACES.map((p) => p.label)
  for (const l of ['기쁨홀', '화평홀', '원형커피숍', '사랑홀', '사랑홀 로비', '지상주차장', '사랑홀 앞 광장', '두란노 서점', '드림홀', '식당', '트리니티 학생식당', '비전홀A', '비전홀B', '샤론홀', '충성홀', '시온홀', 'JDS홀', 'B2주차장'])
    expect(labels).toContain(l)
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
  const b2Cafeteria = MAP_PLACES.find((p) => p.label === '식당')!
  usePlayer.setState({ room: 'cafe' })
  jumpTo(b2Cafeteria)
  expect(usePlayer.getState().pos).toEqual(CAFETERIA_SPAWN)
  expect(usePlayer.getState().pos).not.toEqual(B2_STAIRS[0].landAt)
  expect(b2Area(...usePlayer.getState().pos)).toBe('식당')
})

import { UNMAPPED_ROOMS, toMap } from './MiniMap'
it('약도에서 뺀 두란노 2층 카페는 장소·내 위치 모두 없다', () => {
  expect(MAP_PLACES.some((p) => p.room === 'duranno2f' || p.label.includes('두란노 2층'))).toBe(false)
  expect(toMap('duranno2f', 0, 0)).toBeNull()
})
it('어느 방에 있든 내 위치를 약도 안에 찍는다 (약도에서 뺀 방 빼고)', () => {
  for (const id of (Object.keys(CHURCH.rooms) as (keyof typeof CHURCH.rooms)[]).filter((r) => !UNMAPPED_ROOMS.includes(r))) {
    const r = CHURCH.rooms[id]
    const m = toMap(id, ...r.spawn)
    expect(m, id).not.toBeNull()
    expect(m![0]).toBeGreaterThanOrEqual(0)
    expect(m![0]).toBeLessThanOrEqual(200)
    expect(m![1]).toBeGreaterThanOrEqual(0)
    expect(m![1]).toBeLessThanOrEqual(150)
  }
})

it('B1 약도의 믿음홀·꿈누리홀은 실제 비율에 맞게 넉넉히 그려지고 온유홀·서로와 글자/영역이 겹치지 않는다', () => {
  const kum = MAP_PLACES.find((p) => p.room === 'kumnuri')!
  const mid = MAP_PLACES.find((p) => p.room === 'mideum')!
  const ony = MAP_PLACES.find((p) => p.room === 'onyu')!
  const kb = shapeBox(kum.shape), mb = shapeBox(mid.shape), ob = shapeBox(ony.shape)
  expect(kb.w * kb.h).toBeGreaterThanOrEqual(200)
  expect(mb.w * mb.h).toBeGreaterThanOrEqual(200)
  expect(kb.x + kb.w).toBeLessThan(mb.x)
  expect(mb.x + mb.w).toBeLessThan(ob.x)
  const mcx = mid.shape.kind === 'path' && mid.shape.lx !== undefined ? mid.shape.lx : mb.x + mb.w / 2
  const ocx = ony.shape.kind === 'path' && ony.shape.lx !== undefined ? ony.shape.lx : ob.x + ob.w / 2
  expect(Math.abs(ocx - mcx)).toBeGreaterThan(15)
})
