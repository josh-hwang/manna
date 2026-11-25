// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

vi.mock('../lib/supabase', () => ({
  supabase: { rpc: vi.fn(() => Promise.resolve({ data: null, error: null })), from: vi.fn(), channel: vi.fn(), removeChannel: vi.fn() },
}))

import { usePlayer } from '../state/player'
import { useUi } from '../state/ui'
import MentoringPanel from './MentoringPanel'
import { useMentoring } from './mentoring'

const send = vi.fn(() => true)
const saveNote = vi.fn(async () => {})

afterEach(cleanup)
beforeEach(() => {
  send.mockClear()
  saveNote.mockClear()
  useUi.setState({ modals: 0 })
  usePlayer.setState({ room: 'cafe', pose: 'sit', seated: true })
  useMentoring.setState({
    session: { id: 's1', table: 2, role: 'mentor', code: '4827' },
    messages: [
      { from: 'them', nick: '김동반', text: '네! 기도 제목도 나누고 싶어요', at: 1 },
      { from: 'me', nick: '나', text: '좋아요 🙏', at: 2 },
    ],
    note: { lesson: '3과', next_meeting: '수요일 7시', prayer: '' },
    noteDraft: { lesson: '3과', next_meeting: '수요일 7시', prayer: '' },
    noteDirty: {},
    chatDraft: '',
    connected: true,
    peerAway: false,
    panelOpen: true,
    send,
    saveNote,
  })
})

it('mentor sees the table code and the fixed notice', () => {
  render(<MentoringPanel />)
  expect(screen.getByText('코드 4827 를 알려주세요')).toBeTruthy()
  expect(screen.getByText('💬 대화는 테이블에서 일어나면 사라져요. 📝 노트만 남아요.')).toBeTruthy()
  expect(useUi.getState().modals).toBe(1)
})

it('mentee does not see a code', () => {
  useMentoring.setState({ session: { id: 's1', table: 1, role: 'mentee' } })
  render(<MentoringPanel />)
  expect(screen.queryByText(/를 알려주세요/)).toBeNull()
})

it('chat tab shows messages and sends', () => {
  render(<MentoringPanel />)
  expect(screen.getByText('네! 기도 제목도 나누고 싶어요')).toBeTruthy()
  expect(screen.getByText('김동반')).toBeTruthy()
  fireEvent.change(screen.getByPlaceholderText('메시지 입력…'), { target: { value: '안녕' } })
  fireEvent.click(screen.getByRole('button', { name: '보내기' }))
  expect(send).toHaveBeenCalledWith('안녕')
  expect((screen.getByPlaceholderText('메시지 입력…') as HTMLInputElement).value).toBe('')
})

it('switches to the note tab, prefilled, and saves the three fields', () => {
  render(<MentoringPanel />)
  fireEvent.click(screen.getByRole('tab', { name: '양육 노트' }))
  expect(screen.queryByPlaceholderText('메시지 입력…')).toBeNull()
  expect((screen.getByLabelText('오늘 배운 과') as HTMLTextAreaElement).value).toBe('3과')
  expect((screen.getByLabelText('다음 약속') as HTMLTextAreaElement).value).toBe('수요일 7시')
  fireEvent.change(screen.getByLabelText('기도 제목'), { target: { value: '가족 건강' } })
  fireEvent.click(screen.getByRole('button', { name: '노트 저장' }))
  expect(saveNote).toHaveBeenCalled()
  // 고친 칸만 '고친 칸' 으로 표시된다 (저장할 때 이 칸만 보낸다)
  expect(useMentoring.getState().noteDraft).toEqual({ lesson: '3과', next_meeting: '수요일 7시', prayer: '가족 건강' })
  expect(useMentoring.getState().noteDirty).toEqual({ prayer: true })
  // 안내는 노트 탭에서도 보인다
  expect(screen.getByText('💬 대화는 테이블에서 일어나면 사라져요. 📝 노트만 남아요.')).toBeTruthy()
  fireEvent.click(screen.getByRole('tab', { name: '대화' }))
  expect(screen.getByPlaceholderText('메시지 입력…')).toBeTruthy()
})

it('while not connected: 보내기 disabled, 연결 중… shown, typed text kept', () => {
  useMentoring.setState({ connected: false })
  render(<MentoringPanel />)
  fireEvent.change(screen.getByPlaceholderText('메시지 입력…'), { target: { value: '안녕' } })
  expect(screen.getByText('연결 중…')).toBeTruthy()
  expect((screen.getByRole('button', { name: '보내기' }) as HTMLButtonElement).disabled).toBe(true)
  fireEvent.submit(screen.getByPlaceholderText('메시지 입력…').closest('form')!)
  expect(send).not.toHaveBeenCalled()
  expect((screen.getByPlaceholderText('메시지 입력…') as HTMLInputElement).value).toBe('안녕')
  act(() => useMentoring.setState({ connected: true }))
  expect(screen.queryByText('연결 중…')).toBeNull()
  expect((screen.getByRole('button', { name: '보내기' }) as HTMLButtonElement).disabled).toBe(false)
})

it('if send fails the typed text stays', () => {
  send.mockImplementationOnce(() => false)
  render(<MentoringPanel />)
  fireEvent.change(screen.getByPlaceholderText('메시지 입력…'), { target: { value: '안녕' } })
  fireEvent.click(screen.getByRole('button', { name: '보내기' }))
  expect((screen.getByPlaceholderText('메시지 입력…') as HTMLInputElement).value).toBe('안녕')
})

it('drafts survive switching tabs and closing/reopening the panel', () => {
  render(<MentoringPanel />)
  fireEvent.change(screen.getByPlaceholderText('메시지 입력…'), { target: { value: '쓰다 만 말' } })
  fireEvent.click(screen.getByRole('tab', { name: '양육 노트' }))
  fireEvent.change(screen.getByLabelText('기도 제목'), { target: { value: '아직 저장 안 함' } })
  fireEvent.click(screen.getByRole('tab', { name: '대화' }))
  expect((screen.getByPlaceholderText('메시지 입력…') as HTMLInputElement).value).toBe('쓰다 만 말')
  fireEvent.click(screen.getByRole('tab', { name: '양육 노트' }))
  expect((screen.getByLabelText('기도 제목') as HTMLTextAreaElement).value).toBe('아직 저장 안 함')
  fireEvent.click(screen.getByRole('button', { name: '닫기' }))
  useMentoring.getState().showPanel()
  cleanup()
  render(<MentoringPanel />)
  expect((screen.getByPlaceholderText('메시지 입력…') as HTMLInputElement).value).toBe('쓰다 만 말')
  fireEvent.click(screen.getByRole('tab', { name: '양육 노트' }))
  expect((screen.getByLabelText('기도 제목') as HTMLTextAreaElement).value).toBe('아직 저장 안 함')
})

it('shows 상대가 자리를 떠났어요 when the other person is away', () => {
  useMentoring.setState({ peerAway: true })
  render(<MentoringPanel />)
  expect(screen.getByText('상대가 자리를 떠났어요')).toBeTruthy()
})

it('닫기 hides the panel but keeps the session; 양육 마치기 stands up', () => {
  render(<MentoringPanel />)
  fireEvent.click(screen.getByRole('button', { name: '닫기' }))
  expect(useMentoring.getState().panelOpen).toBe(false)
  expect(useMentoring.getState().session).not.toBeNull()
  cleanup()
  useMentoring.setState({ panelOpen: true })
  render(<MentoringPanel />)
  fireEvent.click(screen.getByRole('button', { name: '양육 마치기' }))
  expect(usePlayer.getState().pose).toBe('stand')
  expect(useMentoring.getState().session).toBeNull()
})

it('renders nothing without a session', () => {
  useMentoring.setState({ session: null })
  const { container } = render(<MentoringPanel />)
  expect(container.innerHTML).toBe('')
})
