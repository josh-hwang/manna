// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

vi.mock('@react-three/fiber', () => ({ Canvas: () => null, useFrame: () => {} }))
vi.mock('../world/avatar/Avatar', () => ({ Avatar: () => null, defaultLook: () => ({}) }))

import { PREVIEW_OUTFITS, PREVIEW_PROFILE } from '../state/previewData'
import { useProfile } from '../state/profile'
import { useWardrobe } from '../state/wardrobe'
import OutfitShop from './OutfitShop'
import TreasurePanel from './TreasurePanel'
import { badgesFor } from './badges'

afterEach(cleanup)

function setup(talents: number, owned = ['basic'], equipped = 'basic') {
  useWardrobe.getState().reset()
  useProfile.setState({
    profile: { ...PREVIEW_PROFILE, id: 'u1', talents, equipped_outfit: equipped },
    owned,
    outfits: PREVIEW_OUTFITS,
  })
}
const card = (id: string) => screen.getByTestId(`outfit-${id}`)

beforeEach(() => setup(20))

it('잔액 부족: 구매 버튼 비활성 + 부족분 문구', () => {
  render(<OutfitShop onClose={() => {}} />)
  const c = within(card('white_robe'))
  const btn = c.getByRole('button', { name: /구매 30/ }) as HTMLButtonElement
  expect(btn.disabled).toBe(true)
  expect(c.getByText('달란트 10 더 필요해요')).toBeTruthy()
})

it('보유 → 장착, 장착 중 → 장착 중(비활성)', () => {
  setup(20, ['basic', 'white_robe'], 'basic')
  render(<OutfitShop onClose={() => {}} />)
  expect(within(card('white_robe')).getByRole('button', { name: '장착' })).toBeTruthy()
  const cur = within(card('basic')).getByRole('button', { name: '장착 중' }) as HTMLButtonElement
  expect(cur.disabled).toBe(true)
})

it('구매 성공 후 잔액 갱신', async () => {
  setup(50)
  useProfile.setState({
    applyRpc: vi.fn(async () => {
      useProfile.setState({ profile: { ...useProfile.getState().profile!, talents: 20 }, owned: ['basic', 'white_robe'] })
      return useProfile.getState().profile!
    }),
  })
  render(<OutfitShop onClose={() => {}} />)
  expect(screen.getByText(/^달란트 50$/)).toBeTruthy()
  fireEvent.click(within(card('white_robe')).getByRole('button', { name: /구매 30/ }))
  await waitFor(() => expect(screen.getByText(/^달란트 20$/)).toBeTruthy())
  expect(useProfile.getState().applyRpc).toHaveBeenCalledWith('buy_outfit', { p_outfit_id: 'white_robe' })
})

it('ESC와 배경 탭으로 닫힘', () => {
  const onClose = vi.fn()
  const { container } = render(<OutfitShop onClose={onClose} />)
  fireEvent.keyDown(window, { code: 'Escape' })
  expect(onClose).toHaveBeenCalledTimes(1)
  fireEvent.pointerDown(container.querySelector('.modal')!)
  expect(onClose).toHaveBeenCalledTimes(2)
})

it('badgesFor: 👑 출석 10+, 🙏 기도 30+', () => {
  const p = { ...PREVIEW_PROFILE }
  expect(badgesFor(p)).toBe('')
  expect(badgesFor({ ...p, attendance_count: 10 })).toBe('👑')
  expect(badgesFor({ ...p, prayer_count: 30 })).toBe('🙏')
  expect(badgesFor({ ...p, attendance_count: 50, prayer_count: 150 })).toBe('👑🙏')
})

it('badgesFor: 📖 QT 30+, 👑🙏📖 순서', () => {
  const p = { ...PREVIEW_PROFILE }
  expect(badgesFor({ ...p, qt_count: 29 })).toBe('')
  expect(badgesFor({ ...p, qt_count: 30 })).toBe('📖')
  expect(badgesFor({ ...p, prayer_count: 30, qt_count: 300 })).toBe('🙏📖')
  expect(badgesFor({ ...p, attendance_count: 10, prayer_count: 30, qt_count: 30 })).toBe('👑🙏📖')
})

it('보물창고: 단계·진행·메달·횟수', () => {
  useProfile.setState({
    profile: { ...PREVIEW_PROFILE, lifetime_talents: 250, attendance_count: 50, prayer_count: 5 },
  })
  const { container } = render(<TreasurePanel onClose={() => {}} />)
  expect(screen.getByText('새싹')).toBeTruthy()
  expect(container.textContent).toContain('250 / 500')
  expect(screen.getByText('은')).toBeTruthy()
  expect(container.textContent).toContain('출석 50')
  expect(container.textContent).toContain('기도 5')
})

it('보물창고: QT왕 메달·횟수', () => {
  useProfile.setState({ profile: { ...PREVIEW_PROFILE, qt_count: 150 } })
  const { container } = render(<TreasurePanel onClose={() => {}} />)
  expect(container.textContent).toContain('QT왕')
  expect(container.textContent).toContain('QT 150')
  expect(screen.getByText('은')).toBeTruthy()
})

it('3D 미리보기는 선택과 상관없이 카드 밖에 딱 하나', () => {
  render(<OutfitShop onClose={() => {}} />)
  expect(screen.getAllByTestId('outfit-preview')).toHaveLength(1)
  for (const c of Array.from(document.querySelectorAll('.outfit'))) expect(c.querySelector('[data-testid="outfit-preview"]')).toBeNull()
  fireEvent.click(card('white_robe'))
  expect(card('white_robe').className).toContain(' on')
  expect(screen.getAllByTestId('outfit-preview')).toHaveLength(1)
  fireEvent.click(card('shepherd'))
  expect(screen.getAllByTestId('outfit-preview')).toHaveLength(1)
})

it('카드 안 버튼을 눌러도 카드 선택은 바뀌지 않는다 (stopPropagation)', () => {
  setup(20, ['basic', 'white_robe'], 'basic')
  const rpc = vi.fn(async () => useProfile.getState().profile!)
  useProfile.setState({ applyRpc: rpc })
  render(<OutfitShop onClose={() => {}} />)
  expect(card('basic').className).toContain(' on')
  fireEvent.click(within(card('white_robe')).getByRole('button', { name: '장착' }))
  expect(rpc).toHaveBeenCalledWith('equip_outfit', { p_outfit_id: 'white_robe' })
  expect(card('basic').className).toContain(' on')
  expect(card('white_robe').className).not.toContain(' on')
})

it('헤어·손 소품·가방·머리 장식 탭에서 무료 아이템은 바로 장착, 유료는 달란트로 구매/장착된다', async () => {
  setup(100)
  useProfile.setState({ previewMode: true })
  render(<OutfitShop onClose={() => {}} />)

  // 손 소품 탭: 성경책(무료) 바로 장착, 꽃다발(80달란트) 구매
  fireEvent.click(screen.getByRole('tab', { name: '손 소품' }))
  fireEvent.click(within(card('hand-bible')).getByRole('button', { name: '장착' }))
  expect(useWardrobe.getState().equipped.hand).toBe('bible')
  fireEvent.click(within(card('hand-bouquet')).getByRole('button', { name: /구매 80/ }))
  await waitFor(() => expect(useProfile.getState().profile?.talents).toBe(20))
  expect(useWardrobe.getState().equipped.hand).toBe('bouquet')

  // 가방 탭: 에코백 무료 장착, 천사 날개(400)는 잔액 부족 표시
  fireEvent.click(screen.getByRole('tab', { name: '가방' }))
  fireEvent.click(within(card('bag-ecobag')).getByRole('button', { name: '장착' }))
  expect(useWardrobe.getState().equipped.bag).toBe('ecobag')
  const wingBtn = within(card('bag-angel_wings')).getByRole('button', { name: /구매 400/ }) as HTMLButtonElement
  expect(wingBtn.disabled).toBe(true)

  // 헤어 · 머리 장식 탭 전환 확인
  fireEvent.click(screen.getByRole('tab', { name: '헤어' }))
  fireEvent.click(within(card('hair-bob')).getByRole('button', { name: '장착' }))
  expect(useWardrobe.getState().equipped.hair).toBe('bob')

  fireEvent.click(screen.getByRole('tab', { name: '머리 장식' }))
  fireEvent.click(within(card('head-sprout')).getByRole('button', { name: '장착' }))
  expect(useWardrobe.getState().equipped.head).toBe('sprout')
})

it('분류 탭은 글자 대신 서로 다른 심볼로 보이고, 이름은 읽어 주기용으로 남는다', () => {
  render(<OutfitShop onClose={() => {}} />)
  const names = ['옷', '헤어', '손 소품', '가방', '머리 장식', '오늘의 기분']
  const symbols = names.map((name) => {
    const t = screen.getByRole('tab', { name })
    expect(t.getAttribute('title')).toBe(name)
    expect(t.textContent).not.toMatch(/[가-힣]/)
    return t.textContent
  })
  expect(symbols.every(Boolean)).toBe(true)
  expect(new Set(symbols).size).toBe(names.length)
})

it('카드가 꽉 차도 미리보기와 분류 탭은 세로로 눌리지 않는다 (목록만 줄어든다)', () => {
  const css = readFileSync('src/index.css', 'utf8')
  const rule = (sel: string) => css.split('}').map((r) => r.trim()).filter((r) => r.startsWith(`.world ${sel} {`)).join(' ')
  expect(rule('.wardrobe-card > .preview')).toContain('flex: none')
  expect(rule('.shop-tabs')).toContain('flex: none')
  expect(rule('.shop-tabs')).not.toContain('overflow')
})

it('오늘의 기분: 달란트 없이 누르면 바로 뜨고, 없음을 누르면 사라진다', () => {
  setup(0)
  useProfile.setState({ previewMode: true })
  render(<OutfitShop onClose={() => {}} />)
  fireEvent.click(screen.getByRole('tab', { name: '오늘의 기분' }))
  expect(document.querySelectorAll('.mood')).toHaveLength(13)
  expect(screen.queryByText(/구매|더 필요해요/)).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: '하트' }))
  expect(useWardrobe.getState().equipped.mood).toBe('heart')
  expect(screen.getByRole('button', { name: '하트' }).getAttribute('aria-pressed')).toBe('true')
  fireEvent.click(screen.getByRole('button', { name: '없음' }))
  expect(useWardrobe.getState().equipped.mood).toBeUndefined()
  expect(screen.getByRole('button', { name: '없음' }).getAttribute('aria-pressed')).toBe('true')
  expect(useProfile.getState().profile?.talents).toBe(0)
})
