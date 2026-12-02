import { describe, expect, it } from 'vitest'
import { usePeers } from '../../../../../net/presence'
import { DM_MAX, sanitizeDm, sendDm, useDm } from './dm'
import { peerChatSpots } from './peerSpots'

describe('1:1 대화 (사용자 요청)', () => {
  it('받은 메시지는 정리한다: 나에게 온 것만, 글 길이 제한, 종류는 text/qt', () => {
    expect(sanitizeDm({ from: 'a', to: 'me', text: '안녕', nickname: '철수' }, 'me')?.text).toBe('안녕')
    expect(sanitizeDm({ from: 'a', to: 'other', text: '안녕' }, 'me')).toBeNull()
    expect(sanitizeDm({ from: 'me', to: 'me', text: '안녕' }, 'me')).toBeNull()
    expect(sanitizeDm({ from: 'a', to: 'me', text: '   ' }, 'me')).toBeNull()
    expect(sanitizeDm({ from: 'a', to: 'me', text: 'x'.repeat(999) }, 'me')?.text.length).toBe(DM_MAX)
    expect(sanitizeDm({ from: 'a', to: 'me', text: 'q', kind: 'evil' }, 'me')?.kind).toBe('text')
    expect(sanitizeDm({ from: 'a', to: 'me', text: 'q', kind: 'qt' }, 'me')?.kind).toBe('qt')
  })

  it('안 읽은 메시지 수 · 대화창을 열면 0 · 같은 메시지는 한 번만', () => {
    const m = { id: 'm1', from: 'b', nickname: '영희', kind: 'text' as const, text: '샬롬', t: 1 }
    useDm.getState().receive(m)
    useDm.getState().receive(m)
    expect(useDm.getState().threads.b).toHaveLength(1)
    expect(useDm.getState().unread.b).toBe(1)
    useDm.getState().open({ id: 'b', nickname: '영희' })
    expect(useDm.getState().unread.b).toBe(0)
    useDm.getState().close()
  })

  it('미리보기에서 보내면 내 화면에만 쌓인다', async () => {
    await sendDm({ id: 'me', nickname: '나' }, { id: 'c', nickname: '민수' }, 'qt', '같이 QT해요', true)
    const t = useDm.getState().threads.c
    expect(t).toHaveLength(1)
    expect(t[0]).toMatchObject({ mine: true, kind: 'qt' })
  })

  it('가까이 있는 사람 지점은 그 사람 위치를 따라간다', () => {
    usePeers.getState().upsert({ id: 'p1', nickname: '지수', outfitId: 'basic', pos: [3, 4], facing: 0, t: Date.now(), badges: '', seated: false, pose: 'stand', drink: null })
    const [s] = peerChatSpots(['p1'])
    expect([s.x, s.z]).toEqual([3, 4])
    expect(s.label).toContain('지수')
    usePeers.getState().upsert({ ...usePeers.getState().peers.p1, pos: [5, 6] })
    expect([s.x, s.z]).toEqual([5, 6])
    s.run()
    expect(useDm.getState().partner?.id).toBe('p1')
    usePeers.getState().clear()
  })
})
