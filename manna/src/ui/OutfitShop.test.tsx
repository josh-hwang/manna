// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

vi.mock('@react-three/fiber', () => ({ Canvas: () => null, useFrame: () => {} }))
vi.mock('../world/avatar/Avatar', () => ({ Avatar: () => null, defaultLook: () => ({}) }))

import { PREVIEW_OUTFITS, PREVIEW_PROFILE } from '../state/previewData'
import { useProfile } from '../state/profile'
import OutfitShop from './OutfitShop'
import TreasurePanel from './TreasurePanel'
import { badgesFor } from './badges'

afterEach(cleanup)

function setup(talents: number, owned = ['basic'], equipped = 'basic') {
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
  expect(screen.getByText(/달란트 50/)).toBeTruthy()
  fireEvent.click(within(card('white_robe')).getByRole('button', { name: /구매 30/ }))
  await waitFor(() => expect(screen.getByText(/달란트 20/)).toBeTruthy())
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
