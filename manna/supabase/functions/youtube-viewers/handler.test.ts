import { describe, expect, it, vi } from 'vitest'
import { createHandler } from './handler'

const ID = 'dQw4w9WgXcQ'
const yt = (details?: Record<string, string>, status = 200) =>
  new Response(JSON.stringify({ items: [{ id: ID, ...(details ? { liveStreamingDetails: details } : {}) }] }), { status })
const req = (v: string | null, method = 'GET') =>
  new Request(`https://fn.local/youtube-viewers${v === null ? '' : `?v=${encodeURIComponent(v)}`}`, { method })

function setup(res: () => Response | Promise<Response>, { apiKey }: { apiKey?: string } = { apiKey: 'KEY' }) {
  let t = 1_000_000
  const fetch = vi.fn(async (_url: string | URL | Request) => res())
  const handler = createHandler({ fetch: fetch as unknown as typeof globalThis.fetch, now: () => t, apiKey })
  return { handler, fetch, advance: (ms: number) => { t += ms } }
}

describe('youtube-viewers handler', () => {
  it('concurrentViewers가 있으면 live와 숫자', async () => {
    const { handler, fetch } = setup(() => yt({ concurrentViewers: '1234' }))
    const r = await handler(req(ID))
    expect(r.status).toBe(200)
    expect(await r.json()).toEqual({ live: true, viewers: 1234 })
    const url = new URL(String(fetch.mock.calls[0][0]))
    expect(url.origin + url.pathname).toBe('https://www.googleapis.com/youtube/v3/videos')
    expect(url.searchParams.get('id')).toBe(ID)
    expect(url.searchParams.get('part')).toBe('liveStreamingDetails')
    expect(url.searchParams.get('key')).toBe('KEY')
    expect(r.headers.get('access-control-allow-origin')).toBe('*')
  })

  it('concurrentViewers가 없으면 {live:false, viewers:null}', async () => {
    const { handler } = setup(() => yt({ actualEndTime: '2026-11-01T00:00:00Z' }))
    expect(await (await handler(req(ID))).json()).toEqual({ live: false, viewers: null })
  })

  it('YouTube 403/네트워크 실패 → {live:false, viewers:null}', async () => {
    const a = setup(() => new Response('{}', { status: 403 }))
    expect(await (await a.handler(req(ID))).json()).toEqual({ live: false, viewers: null })
    const b = setup(() => { throw new TypeError('down') })
    expect(await (await b.handler(req(ID))).json()).toEqual({ live: false, viewers: null })
  })

  it('30초 안의 두 번째 호출은 YouTube를 다시 부르지 않는다', async () => {
    const { handler, fetch, advance } = setup(() => yt({ concurrentViewers: '7' }))
    await handler(req(ID))
    advance(29_000)
    expect(await (await handler(req(ID))).json()).toEqual({ live: true, viewers: 7 })
    expect(fetch).toHaveBeenCalledTimes(1)
    advance(2_000)
    await handler(req(ID))
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('캐시 적중 응답에도 Cache-Control: public, max-age=30', async () => {
    const { handler, fetch } = setup(() => yt({ concurrentViewers: '7' }))
    const miss = await handler(req(ID))
    expect(miss.headers.get('cache-control')).toBe('public, max-age=30')
    const hit = await handler(req(ID))
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(hit.headers.get('cache-control')).toBe('public, max-age=30')
  })

  it('캐시는 videoId마다 따로', async () => {
    const { handler, fetch } = setup(() => yt({ concurrentViewers: '7' }))
    await handler(req(ID))
    await handler(req('abcdefghijk'))
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('잘못된 v → 400, YouTube 호출 없음', async () => {
    const { handler, fetch } = setup(() => yt())
    for (const v of [null, '', 'short', 'dQw4w9WgXcQ&key=x', 'dQw4w9WgXcQQ']) {
      const r = await handler(req(v))
      expect(r.status).toBe(400)
    }
    expect(fetch).not.toHaveBeenCalled()
  })

  it('OPTIONS → CORS preflight', async () => {
    const { handler, fetch } = setup(() => yt())
    const r = await handler(req(ID, 'OPTIONS'))
    expect(r.status).toBeLessThan(300)
    expect(r.headers.get('access-control-allow-origin')).toBe('*')
    expect(r.headers.get('access-control-allow-headers')).toMatch(/apikey/)
    expect(r.headers.get('access-control-allow-headers')).toMatch(/authorization/)
    expect(fetch).not.toHaveBeenCalled()
  })

  it('API 키가 없으면 500, YouTube 호출 없음', async () => {
    const { handler, fetch } = setup(() => yt(), {})
    expect((await handler(req(ID))).status).toBe(500)
    expect(fetch).not.toHaveBeenCalled()
  })
})
