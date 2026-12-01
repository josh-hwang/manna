import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CHURCH, isWalkable } from '../../../../config/church'
import { DESK } from '../../foyer/layout'
import { GREETER, GREET_FAR, GREET_NEAR, GREET_POINT, distToGreet, greetStep } from './welcome'

const foyer = CHURCH.rooms.foyer

describe('Information 데스크 안내 직원 — 지나갈 때마다 "환영합니다~"', () => {
  it('직원은 데스크 뒤(남쪽) 걸을 수 없는 자리에 앉아 데스크 앞(북)을 본다', () => {
    expect(GREETER.x).toBeGreaterThan(DESK.x0)
    expect(GREETER.x).toBeLessThan(DESK.x1)
    expect(GREETER.z).toBeGreaterThan(DESK.z1)
    expect(isWalkable(foyer, GREETER.x, GREETER.z)).toBe(false)
    expect(GREETER.facing).toBeCloseTo(Math.PI)
  })

  it('인사 기준점(데스크 앞)은 걸을 수 있는 곳이다', () => {
    expect(isWalkable(foyer, ...GREET_POINT)).toBe(true)
    expect(distToGreet(...GREET_POINT)).toBe(0)
  })

  it('멀리서 다가오면 한 번 인사, 가까이서 서성이면 다시 인사하지 않는다', () => {
    let s = greetStep(false, GREET_FAR + 3)
    expect(s).toEqual({ near: false, greet: false })
    s = greetStep(s.near, GREET_NEAR - 0.5)
    expect(s).toEqual({ near: true, greet: true })
    // 가까이 / 조금 멀어짐(사이 구간) 을 오가도 인사 없음
    for (const d of [1, GREET_NEAR + 0.5, 2, GREET_FAR - 0.1]) {
      s = greetStep(s.near, d)
      expect(s.greet).toBe(false)
      expect(s.near).toBe(true)
    }
  })

  it('지나간 뒤(멀어졌다가) 다시 오면 또 인사한다 — 지나갈 때마다', () => {
    let s = { near: false, greet: false }
    let greets = 0
    // 두 번 지나감: 멀리 → 가까이 → 멀리 → 가까이 → 멀리
    for (const d of [10, 6, 3.5, 1, 3, 7, 12, 4, 0.5, 9]) {
      s = greetStep(s.near, d)
      if (s.greet) greets++
    }
    expect(greets).toBe(2)
  })

  it('색은 PALETTE 만 (#rrggbb 직접 쓰지 않기), 그림자 없음', () => {
    for (const f of ['WelcomeDesk.tsx', 'welcome.ts']) {
      const src = readFileSync(resolve(__dirname, f), 'utf8')
      expect(src, f).not.toMatch(/['"]#[0-9a-fA-F]{6}['"]|castShadow/)
    }
  })
})
