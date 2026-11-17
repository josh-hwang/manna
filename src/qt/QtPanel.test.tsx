// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { usePlayer } from '../state/player'
import { PREVIEW_PROFILE } from '../state/previewData'
import { ERRORS, useProfile } from '../state/profile'
import { useUi } from '../state/ui'
import { Toaster } from '../ui/Toast'
import QtPanel, { NOTE_MAX, useQtPanel } from './QtPanel'
import { useQt, type QtView } from './useQt'

vi.mock('./useQt', () => ({ useQt: vi.fn() }))

const READY: QtView = {
  status: 'ready',
  passage: { book: '요한복음', chapter: 3, verse_from: 1, verse_to: 2 },
  verses: [
    { n: 1, text: '바리새인 중에 니고데모라 하는 사람이 있으니 유대인의 관원이라' },
    { n: 2, text: '그가 밤에 예수께 와서 가로되' },
  ],
  todayMissing: false,
  doneToday: false,
}

const applyRpc = vi.fn()

afterEach(cleanup)
beforeEach(() => {
  vi.mocked(useQt).mockReturnValue(READY)
  applyRpc.mockReset()
  useProfile.setState({ profile: { ...PREVIEW_PROFILE, id: 'u1', qt_count: 3 }, applyRpc })
  usePlayer.getState().changeRoom('cafe')
  usePlayer.getState().sit({ qt: true })
  useQtPanel.setState({ open: true })
  useUi.setState({ modals: 0 })
})

const renderPanel = (preview = false) =>
  render(
    <>
      <Toaster />
      <QtPanel preview={preview} />
    </>,
  )
const button = () => screen.getByRole('button', { name: 'QT 마치기 (+2 달란트)' }) as HTMLButtonElement
const input = () => screen.getByLabelText('오늘 마음에 남은 한 줄') as HTMLTextAreaElement
const type = (v: string) => act(() => void fireEvent.change(input(), { target: { value: v } }))

it('제목·본문(절 번호)·입력·버튼, 열린 동안 모달 플래그', () => {
  renderPanel()
  expect(screen.getByRole('heading').textContent).toBe('📖 오늘의 QT · 요한복음 3:1-2')
  expect(screen.getByText('니고데모', { exact: false }).closest('.qt-verses')).toBeTruthy()
  expect(screen.getAllByText(/^[12]$/).map((e) => e.textContent)).toEqual(['1', '2'])
  expect(screen.queryByText(/오늘 등록된 QT 본문이 없어요/)).toBeNull()
  expect(screen.getByText('하루 1번 · QT왕까지 27번 남음')).toBeTruthy()
  expect(useUi.getState().modals).toBe(1)
})

it('빈 입력(공백만)이면 버튼 비활성', () => {
  renderPanel()
  expect(button().disabled).toBe(true)
  type('   ')
  expect(button().disabled).toBe(true)
  type('거듭난다는 건')
  expect(button().disabled).toBe(false)
})

it('입력 후 클릭 → complete_qt(p_note: trim), 토스트 QT를 마쳤어요 +2', async () => {
  applyRpc.mockResolvedValue({ ...PREVIEW_PROFILE, qt_count: 4 })
  renderPanel()
  type('  거듭난다는 건 위로부터 나는 것  ')
  await act(async () => void fireEvent.click(button()))
  expect(applyRpc).toHaveBeenCalledWith('complete_qt', { p_note: '거듭난다는 건 위로부터 나는 것' })
  expect(screen.getByRole('status').textContent).toBe('QT를 마쳤어요 +2')
  expect(screen.getByRole('button', { name: /오늘 QT를 마쳤어요/ })).toHaveProperty('disabled', true)
})

it('already_done 오류 → 토스트 오늘 QT는 이미 마쳤어요', async () => {
  applyRpc.mockRejectedValue(new Error(ERRORS.already_done))
  renderPanel()
  type('한 줄')
  await act(async () => void fireEvent.click(button()))
  expect(screen.getByRole('status').textContent).toBe('오늘 QT는 이미 마쳤어요')
})

it('todayMissing이면 안내 문구', () => {
  vi.mocked(useQt).mockReturnValue({ ...READY, todayMissing: true })
  renderPanel()
  expect(screen.getByText('오늘 등록된 QT 본문이 없어요 · 가장 최근 본문이에요')).toBeTruthy()
})

it('오늘 이미 했으면 처음부터 버튼 비활성', () => {
  vi.mocked(useQt).mockReturnValue({ ...READY, doneToday: true })
  renderPanel()
  type('한 줄')
  expect(screen.getByRole('button', { name: /오늘 QT를 마쳤어요/ })).toHaveProperty('disabled', true)
})

it(`최대 ${NOTE_MAX}자 — 이모지도 한 글자로 센다 (서버 Postgres 글자 수와 같게)`, () => {
  renderPanel()
  type('🙏'.repeat(NOTE_MAX + 5))
  expect(Array.from(input().value)).toHaveLength(NOTE_MAX)
  expect(screen.getByText(`${NOTE_MAX}/${NOTE_MAX}`)).toBeTruthy()
})

it('미리보기: RPC 없이 안내 토스트', async () => {
  renderPanel(true)
  type('한 줄')
  await act(async () => void fireEvent.click(button()))
  expect(applyRpc).not.toHaveBeenCalled()
  expect(screen.getByRole('status').textContent).toBe('미리보기에서는 달란트가 저장되지 않아요')
})

it('일어나면 패널이 닫힌다', () => {
  renderPanel()
  expect(screen.getByRole('heading')).toBeTruthy()
  act(() => usePlayer.getState().stand())
  expect(useQtPanel.getState().open).toBe(false)
  expect(screen.queryByRole('heading')).toBeNull()
  expect(usePlayer.getState().qt).toBe(false)
})

it('닫기/Esc는 패널만 닫고 계속 앉아 있다', () => {
  renderPanel()
  act(() => void dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' })))
  expect(useQtPanel.getState().open).toBe(false)
  expect(usePlayer.getState().pose).toBe('sit')
  expect(usePlayer.getState().qt).toBe(true)
})

it('불러오는 중 / 오류 표시', () => {
  vi.mocked(useQt).mockReturnValue({ status: 'loading' })
  const { rerender } = renderPanel()
  expect(screen.getByText('말씀을 불러오는 중…')).toBeTruthy()
  vi.mocked(useQt).mockReturnValue({ status: 'error' })
  rerender(
    <>
      <Toaster />
      <QtPanel preview={false} />
    </>,
  )
  expect(screen.getByText(/본문을 불러오지 못했어요/)).toBeTruthy()
})
