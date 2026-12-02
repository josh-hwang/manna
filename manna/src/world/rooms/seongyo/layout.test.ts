import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CHURCH, isWalkable } from '../../../config/church'
import { pickArrival } from '../../movement'
import { areaOf, placeLabel } from '../../place'
import { toMap } from '../../../ui/MiniMap'
import { LOBBY_LANDING, SEONGYO_DOOR } from '../outside/layout'
import { AREAS, ENTRY_DOOR, ENTRY_LAND, LIGHTS, constrainSeongyoCamera, CEIL } from './layout'

const room = CHURCH.rooms.seongyo
const outside = CHURCH.rooms.outside
const dist = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1])
const center = (name: string): [number, number] => { const a = AREAS.find((q) => q.name === name)!; return [(a.x0 + a.x1) / 2, (a.z0 + a.z1) / 2] }
const reach = (from: [number, number], to: [number, number], r = room) => {
  const key = (x: number, z: number) => `${x},${z}`
  const q: [number, number][] = [from.map((v) => Math.round(v * 4) / 4) as [number, number]]
  const seen = new Set([key(...q[0])])
  while (q.length) {
    const [x, z] = q.shift()!
    if (dist([x, z], to) < 0.8) return true
    for (const [dx, dz] of [[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]]) {
      const n: [number, number] = [Math.round((x + dx) * 100) / 100, Math.round((z + dz) * 100) / 100]
      if (seen.has(key(...n)) || !isWalkable(r, ...n)) continue
      seen.add(key(...n))
      q.push(n)
    }
  }
  return false
}

describe('1F 선교동 · 두란노홀 (영상)', () => {
  it('HUD 는 1F, 서 있는 칸 이름이 나온다', () => {
    expect(placeLabel('seongyo', 'stand')).toEqual({ tag: '1F', name: '선교동 · 두란노홀' })
    expect(areaOf('seongyo', center('두란노홀'))).toBe('두란노홀')
    expect(areaOf('seongyo', center('큐티나눔방'))).toBe('큐티나눔방')
    expect(areaOf('seongyo', center('안뜰'))).toBe('안뜰')
  })

  it('광장 북쪽 길과 서로 이어진다 (같은 pair, 도착은 걸을 수 있고 문에서 1.5m 이상)', () => {
    expect(room.doors).toEqual([{ to: 'outside', at: ENTRY_DOOR, pair: 'plaza-seongyo' }])
    const back = outside.doors.find((d) => d.pair === 'plaza-seongyo')!
    expect(back.to).toBe('seongyo')
    expect(pickArrival(room, 'outside', 'plaza-seongyo').at).toEqual(ENTRY_LAND)
    const land = pickArrival(outside, 'seongyo', 'plaza-seongyo').at as [number, number]
    for (const [r, p] of [[room, ENTRY_LAND], [outside, land]] as [typeof room, [number, number]][]) {
      expect(isWalkable(r, ...p), `${r.id} ${p}`).toBe(true)
      for (const d of r.doors) expect(dist(p, d.at), `${r.id} ${p}`).toBeGreaterThanOrEqual(1.5)
    }
  })

  it('영상 순서대로 입구 → 안뜰 → 로비 → 복도 → 노란 벽 앞 → 큐티나눔방 · 두란노홀 까지 걸어간다', () => {
    for (const name of ['안뜰', '로비', '복도', '두란노홀 · 큐티나눔방 앞', '큐티나눔방', '두란노홀'])
      expect(reach(ENTRY_LAND, center(name === '로비' ? '로비' : name).map((v, i) => (name === '로비' && i === 0 ? 3 : v)) as [number, number]), name).toBe(true)
  })

  it('광장(사랑홀 로비 유리문 앞)에서 사랑홀 · TRINITY 사이 통로 끝 문까지 걸어간다', () => {
    expect(reach(LOBBY_LANDING, SEONGYO_DOOR, outside)).toBe(true)
  })

  it('약도에 1F 두란노홀이 있고 내 위치가 그 안에 찍힌다', () => {
    const m = toMap('seongyo', ...center('두란노홀'))!
    expect(m[0]).toBeGreaterThanOrEqual(4)
    expect(m[0]).toBeLessThanOrEqual(22)
    expect(m[1]).toBeGreaterThanOrEqual(2)
    expect(m[1]).toBeLessThanOrEqual(46)
  })

  it('점광원 6개 이하, 실내 카메라는 천장 아래', () => {
    expect(LIGHTS.length).toBeLessThanOrEqual(6)
    const cam = { x: 0, y: 9, z: -40 }
    constrainSeongyoCamera(cam, ...center('두란노홀'))
    expect(cam.y).toBeLessThanOrEqual(CEIL)
  })

  it('색은 palette 에서만, 그림자 없음', () => {
    for (const f of ['layout.ts', 'build.ts', 'SeongyoHall.tsx']) {
      const src = readFileSync(resolve(__dirname, f), 'utf8')
      expect(src, f).not.toMatch(/['"]#[0-9a-fA-F]{3,8}['"]|castShadow/)
    }
  })
})
