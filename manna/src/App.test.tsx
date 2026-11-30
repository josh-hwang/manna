// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'

const boot = vi.fn()
vi.mock('./state/previewData', () => ({ boot: () => boot() }))
vi.mock('./world/World', () => ({ default: () => <div>world</div> }))
vi.mock('./ui/Onboarding', () => ({ default: () => <div>onboarding</div> }))

import App from './App'
import { useProfile } from './state/profile'

afterEach(cleanup)

it('불러오기 실패 시 다시 시도 버튼이 load를 다시 부른다', async () => {
  useProfile.setState({ profile: null })
  boot.mockRejectedValueOnce(new Error('잠시 후 다시 시도해 주세요'))
  boot.mockImplementationOnce(async () => {
    useProfile.setState({ profile: { id: 'u', nickname: '나', talents: 0, lifetime_talents: 0, attendance_count: 0, prayer_count: 0, qt_count: 0, equipped_outfit: 'basic' } })
  })
  render(<App />)
  await screen.findByText('잠시 후 다시 시도해 주세요')
  fireEvent.click(screen.getByRole('button', { name: '다시 시도' }))
  await waitFor(() => expect(screen.getByText('world')).toBeTruthy())
  expect(boot).toHaveBeenCalledTimes(2)
})
