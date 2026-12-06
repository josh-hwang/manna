import { beforeEach, expect, it, vi } from 'vitest'
import { CHURCH, isWalkable } from '../config/church'
import { TREE, TREE_SPOT, treeRadiusAt, treeSlot } from '../world/rooms/lobby/layout'

// Supabase 없는 미리보기 모드로 테스트 (로컬 저장소만 사용)
vi.mock('../state/previewData', async () => {
  const actual = await vi.importActual<typeof import('../state/previewData')>('../state/previewData')
  return { ...actual, isPreview: () => true }
})

import { DAILY_LETTERS, LETTER_MAX, useTreeLetters } from './letters'

beforeEach(() => {
  try { localStorage.clear() } catch { /* 없음 */ }
  useTreeLetters.setState({ letters: [], open: false, busy: false })
})

it('미리보기: 편지를 걸면 맨 앞에 붙고, 공백은 지운다', async () => {
  await useTreeLetters.getState().hang('  메리 크리스마스  ', 1)
  const [l] = useTreeLetters.getState().letters
  expect(l).toMatchObject({ body: '메리 크리스마스', color: 1 })
})

it('빈 편지·너무 긴 편지는 안 걸린다', async () => {
  await expect(useTreeLetters.getState().hang('   ', 0)).rejects.toThrow()
  await expect(useTreeLetters.getState().hang('가'.repeat(LETTER_MAX + 1), 0)).rejects.toThrow()
  expect(useTreeLetters.getState().letters).toHaveLength(0)
})

it(`하루 ${DAILY_LETTERS}통까지`, async () => {
  for (let i = 0; i < DAILY_LETTERS; i++) await useTreeLetters.getState().hang(`편지 ${i}`, 0)
  await expect(useTreeLetters.getState().hang('하나 더', 0)).rejects.toThrow('하루')
})

it('트리는 로비 바닥 무늬 가운데: 트리 자리는 못 걷고, 편지 쓰는 자리는 걸을 수 있다', () => {
  const lobby = CHURCH.rooms.lobby
  expect(isWalkable(lobby, TREE.x, TREE.z)).toBe(false)
  expect(isWalkable(lobby, ...TREE_SPOT)).toBe(true)
})

it('편지 봉투는 잎 겉면에, 아래에서 위로 걸린다', () => {
  const n = 30
  let prevY = -1
  for (let i = 0; i < n; i++) {
    const [x, y, z] = treeSlot(i, n)
    expect(y).toBeGreaterThan(prevY)
    prevY = y
    expect(Math.hypot(x - TREE.x, z - TREE.z)).toBeCloseTo(treeRadiusAt(y) + 0.06, 5)
    expect(y).toBeLessThan(TREE.h - 0.5)
  }
})

it('처음부터 트리에 편지가 여러 통 걸려 있다 (내 편지는 그 앞에)', async () => {
  await useTreeLetters.getState().load()
  expect(useTreeLetters.getState().letters.length).toBeGreaterThanOrEqual(10)
  await useTreeLetters.getState().hang('내 편지', 2)
  expect(useTreeLetters.getState().letters[0].body).toBe('내 편지')
  // 다시 불러와도 같은 편지가 두 번 걸리지 않는다 (저장소가 없는 환경이면 0, 있으면 1)
  await useTreeLetters.getState().load()
  expect(useTreeLetters.getState().letters.filter((l) => l.body === '내 편지').length).toBeLessThanOrEqual(1)
  expect(useTreeLetters.getState().letters.filter((l) => l.nickname === '새가족부')).toHaveLength(1)
})
