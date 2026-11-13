import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { INITIAL, useWorship, type Sermon, type Service } from './worship'

const S = (id: number, on: string, yt = `vid${id}`.padEnd(11, 'x')): Sermon => ({
  id, title: `설교${id}`, preacher: '목사', youtube_id: yt, preached_on: on,
})
const LIVE: Service = { video_id: 'LIVEvideo01', title: '주일 3부 예배', starts_at: '2026-11-13T00:00:00Z', ends_at: '2026-11-13T02:00:00Z' }
const SERMONS = [S(1, '2026-10-01'), S(3, '2026-11-08'), S(2, '2026-10-25')]

beforeEach(() => useWorship.setState({ ...INITIAL }))
afterEach(() => vi.restoreAllMocks())

describe('useWorship', () => {
  it('처음엔 started=false', () => {
    expect(useWorship.getState().started).toBe(false)
  })

  it('라이브가 있으면 mode=live, 그 영상', () => {
    useWorship.getState().setData(LIVE, SERMONS)
    const s = useWorship.getState()
    expect(s.mode).toBe('live')
    expect(s.videoId).toBe('LIVEvideo01')
  })

  it('라이브가 없으면 mode=sermon, 가장 최근 설교', () => {
    useWorship.getState().setData(null, SERMONS)
    const s = useWorship.getState()
    expect(s.mode).toBe('sermon')
    expect(s.videoId).toBe(S(3, '').youtube_id)
    expect(s.sermons.map((x) => x.id)).toEqual([3, 2, 1])
  })

  it('pick(id): mode=sermon, 그 영상, 시작, 모달 닫힘', () => {
    useWorship.getState().setData(LIVE, SERMONS)
    useWorship.getState().openPicker()
    useWorship.getState().pick('2')
    const s = useWorship.getState()
    expect(s.mode).toBe('sermon')
    expect(s.videoId).toBe(S(2, '').youtube_id)
    expect(s.started).toBe(true)
    expect(s.pickerOpen).toBe(false)
  })

  it('사용자가 고른 설교는 다시 불러와도 유지', () => {
    useWorship.getState().setData(null, SERMONS)
    useWorship.getState().pick('1')
    useWorship.getState().setData(LIVE, SERMONS)
    expect(useWorship.getState().videoId).toBe(S(1, '').youtube_id)
    expect(useWorship.getState().mode).toBe('sermon')
  })

  it('goLive: 다시 실시간으로', () => {
    useWorship.getState().setData(LIVE, SERMONS)
    useWorship.getState().pick('1')
    useWorship.getState().goLive()
    expect(useWorship.getState()).toMatchObject({ mode: 'live', videoId: 'LIVEvideo01', started: true })
  })

  it('라이브가 끝나면 설교로', () => {
    useWorship.getState().setData(LIVE, SERMONS)
    useWorship.getState().setData(null, SERMONS)
    expect(useWorship.getState()).toMatchObject({ mode: 'sermon', videoId: S(3, '').youtube_id })
  })

  it('start(): 영상이 있으면 started=true', () => {
    useWorship.getState().setData(null, SERMONS)
    useWorship.getState().start()
    expect(useWorship.getState().started).toBe(true)
  })

  it('start(): 영상이 없으면 설교 선택을 연다', () => {
    useWorship.getState().start()
    expect(useWorship.getState()).toMatchObject({ started: false, pickerOpen: true })
  })

  it('load(): 미리보기면 아무것도 안 바꾼다', async () => {
    await useWorship.getState().load({})
    expect(useWorship.getState()).toMatchObject({ live: null, sermons: [], videoId: null })
  })
})

describe('DB 영상 id 검증', () => {
  it('youtube_id가 URL인 설교는 빠지고 경고', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    useWorship.getState().setData(null, [...SERMONS, { ...S(9, '2026-12-01'), youtube_id: 'https://youtu.be/abc' }])
    const s = useWorship.getState()
    expect(s.sermons.map((x) => x.id)).toEqual([3, 2, 1])
    expect(s.videoId).toBe(S(3, '').youtube_id)
    expect(warn).toHaveBeenCalledWith(expect.any(String), 'https://youtu.be/abc')
  })

  it('video_id가 이상한 services 행은 무시 → 설교로', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    useWorship.getState().setData({ ...LIVE, video_id: '../../x?y=' }, SERMONS)
    const s = useWorship.getState()
    expect(s.live).toBeNull()
    expect(s.mode).toBe('sermon')
    expect(s.videoId).toBe(S(3, '').youtube_id)
    expect(warn).toHaveBeenCalledWith(expect.any(String), '../../x?y=')
  })

  it('같은 잘못된 id는 한 번만 경고', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const bad = { ...S(8, '2026-01-01'), youtube_id: 'not-an-id-once' }
    useWorship.getState().setData(null, [bad])
    useWorship.getState().setData(null, [bad])
    expect(warn.mock.calls.filter((c) => c[1] === 'not-an-id-once')).toHaveLength(1)
  })
})
