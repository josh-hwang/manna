import { describe, expect, it, vi } from 'vitest'
import { fetchViewers, isVideoId, viewerLabel } from './viewers'

const ENV = { VITE_SUPABASE_URL: 'https://x.supabase.co', VITE_SUPABASE_ANON_KEY: 'anon' }
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

describe('viewerLabel', () => {
  it('유튜브와 만나 인원을 함께 보여준다', () => {
    expect(viewerLabel(1234, 5)).toBe('유튜브 1,234명 · 만나 5명')
  })
  it('유튜브 인원이 없으면 만나만', () => {
    expect(viewerLabel(null, 5)).toBe('만나 5명')
  })
  it('유튜브 0명도 표시한다', () => {
    expect(viewerLabel(0, 1)).toBe('유튜브 0명 · 만나 1명')
  })
})

describe('fetchViewers', () => {
  it('Edge Function을 anon 키로 부르고 결과를 돌려준다', async () => {
    const f = vi.fn(async () => json({ live: true, viewers: 321 }))
    await expect(fetchViewers('dQw4w9WgXcQ', ENV, f)).resolves.toEqual({ live: true, viewers: 321 })
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://x.supabase.co/functions/v1/youtube-viewers?v=dQw4w9WgXcQ')
    const h = new Headers(init.headers)
    expect(h.get('apikey')).toBe('anon')
    expect(h.get('authorization')).toBe('Bearer anon')
  })
  it('fetch 실패 → {live:false, viewers:null}', async () => {
    const f = vi.fn(async () => { throw new TypeError('network') })
    await expect(fetchViewers('dQw4w9WgXcQ', ENV, f)).resolves.toEqual({ live: false, viewers: null })
  })
  it('403 → {live:false, viewers:null}', async () => {
    const f = vi.fn(async () => json({ error: 'forbidden' }, 403))
    await expect(fetchViewers('dQw4w9WgXcQ', ENV, f)).resolves.toEqual({ live: false, viewers: null })
  })
  it('이상한 응답 모양 → {live:false, viewers:null}', async () => {
    const f = vi.fn(async () => json({ live: 'yes', viewers: '12' }))
    await expect(fetchViewers('dQw4w9WgXcQ', ENV, f)).resolves.toEqual({ live: false, viewers: null })
  })
  it('미리보기(URL 없음)면 부르지 않는다', async () => {
    const f = vi.fn()
    await expect(fetchViewers('dQw4w9WgXcQ', {}, f)).resolves.toEqual({ live: false, viewers: null })
    expect(f).not.toHaveBeenCalled()
  })
})

describe('isVideoId', () => {
  it('11자 [A-Za-z0-9_-]만 허용', () => {
    expect(isVideoId('dQw4w9WgXcQ')).toBe(true)
    expect(isVideoId('a-b_c-d_e-f')).toBe(true)
    for (const bad of ['', 'short', 'dQw4w9WgXcQQ', 'https://youtu.be/abc', '../../x?y=', '"><script>', 'dQw4w9WgXc ', null, undefined, 12345678901])
      expect(isVideoId(bad as unknown as string)).toBe(false)
  })
})
