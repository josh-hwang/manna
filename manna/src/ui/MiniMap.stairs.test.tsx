// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { usePlayer } from '../state/player'
import MiniMap, { MAP_PLACES, shapeBox } from './MiniMap'

afterEach(cleanup)
const box = (room: string) => shapeBox(MAP_PLACES.find((p) => p.room === room)!.shape)

it('B1 북쪽은 서쪽부터 꿈누리홀 · 믿음홀 · 계단 · 온유홀 순서이고 서로 겹치지 않는다', () => {
  const row = ['kumnuri', 'mideum', 'hpstair', 'onyu'].map(box)
  for (let i = 1; i < row.length; i++) expect(row[i - 1].x + row[i - 1].w).toBeLessThan(row[i].x)
})

it('화평홀 옆 계단은 로비 북쪽 벽 밖으로 튀어나오지 않는다', () => {
  const s = box('hpstair'), f = box('foyer')
  expect(s.y).toBeGreaterThanOrEqual(f.y)
  expect(s.x).toBeGreaterThanOrEqual(f.x)
  expect(s.x + s.w).toBeLessThanOrEqual(f.x + f.w)
})

it('꿈누리홀 · 믿음홀 이름은 약도를 어느 쪽으로 돌려도 겹치지 않는다', () => {
  usePlayer.setState({ ...usePlayer.getInitialState(), room: 'foyer' })
  render(<MiniMap />)
  fireEvent.click(screen.getByRole('button', { name: /약도/ }))
  const label = (t: string) => {
    const e = Array.from(document.querySelectorAll('svg text')).find((x) => x.textContent === t)!
    const n = (a: string) => Number(e.getAttribute(a))
    return { x: n('x'), y: n('y') - n('font-size') / 3, fs: n('font-size'), half: (n('font-size') * t.length * 0.92) / 2 }
  }
  const a = label('꿈누리홀'), b = label('믿음홀')
  for (let deg = 0; deg < 360; deg += 5) {
    const r = (deg * Math.PI) / 180, dx = b.x - a.x, dy = b.y - a.y
    const apartX = Math.abs(dx * Math.cos(r) - dy * Math.sin(r)) >= a.half + b.half
    const apartY = Math.abs(dx * Math.sin(r) + dy * Math.cos(r)) >= (a.fs + b.fs) / 2
    expect(apartX || apartY, `${deg}도`).toBe(true)
  }
})

it('B1 계단은 네모 안에 세로선이 여러 개 있는 모양으로 그린다', () => {
  usePlayer.setState({ ...usePlayer.getInitialState(), room: 'foyer' })
  render(<MiniMap />)
  fireEvent.click(screen.getByRole('button', { name: /약도/ }))
  for (const room of ['hpstair', 'sarangstair']) {
    const b = box(room)
    const lines = Array.from(document.querySelectorAll(`[data-stairs="${room}"] line`))
    expect(lines.length, room).toBeGreaterThanOrEqual(4)
    for (const l of lines) {
      expect(l.getAttribute('x1')).toBe(l.getAttribute('x2'))
      expect(Number(l.getAttribute('x1'))).toBeGreaterThan(b.x)
      expect(Number(l.getAttribute('x1'))).toBeLessThan(b.x + b.w)
    }
  }
})
