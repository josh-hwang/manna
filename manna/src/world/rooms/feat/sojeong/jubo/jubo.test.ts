import { describe, expect, it } from 'vitest'
import { CHURCH, isWalkable } from '../../../../../config/church'
import { INFO_TABLES } from '../../../lobby/layout'
import { JUBO_SPOTS, USHERS, sundayLabel, useJubo } from './jubo'

describe('사랑홀 정문 앞에서 주보 받기 (사용자 요청)', () => {
  it('정문 양옆 주보 테이블 앞에 받는 자리, 뒤에 안내위원 — 받는 자리는 걸을 수 있다', () => {
    expect(JUBO_SPOTS).toHaveLength(INFO_TABLES.length)
    for (const s of JUBO_SPOTS) expect(isWalkable(CHURCH.rooms.lobby, ...s)).toBe(true)
    for (const u of USHERS) expect(isWalkable(CHURCH.rooms.lobby, ...u)).toBe(false)
  })

  it('받으면 펼쳐지고, 접어도 다시 볼 수 있다', () => {
    expect(useJubo.getState().has).toBe(false)
    useJubo.getState().receive()
    expect(useJubo.getState()).toMatchObject({ has: true, open: true })
    useJubo.getState().hide()
    useJubo.getState().show()
    expect(useJubo.getState().open).toBe(true)
  })

  it('이번 주일 날짜 (일요일이면 그날)', () => {
    expect(sundayLabel(new Date('2026-12-02T03:00:00Z'))).toBe('2026년 12월 6일')
    expect(sundayLabel(new Date('2026-12-06T03:00:00Z'))).toBe('2026년 12월 6일')
  })
})
