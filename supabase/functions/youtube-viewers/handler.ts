/**
 * youtube-viewers — GET ?v=<videoId> → { live: boolean; viewers: number | null }
 * 순수 로직(Deno 전역 없음): fetch·시계·API 키를 주입받아 Vitest로 테스트한다. index.ts가 Deno.serve로 감싼다.
 * YouTube Data API 할당량 보호를 위해 videoId마다 30초 메모리 캐시 (실패 결과도 캐시).
 */
export interface Deps {
  fetch: typeof fetch
  now: () => number
  apiKey: string | undefined
}

export interface Viewers { live: boolean; viewers: number | null }

export const CACHE_MS = 30_000
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/
const OFF: Viewers = { live: false, viewers: null }

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const CACHE_HEADERS = { 'Cache-Control': `public, max-age=${CACHE_MS / 1000}` }

const reply = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json', ...extra } })

export function createHandler(deps: Deps): (req: Request) => Promise<Response> {
  const cache = new Map<string, { at: number; body: Viewers }>()

  async function lookup(v: string): Promise<Viewers> {
    try {
      const url = new URL('https://www.googleapis.com/youtube/v3/videos')
      url.searchParams.set('part', 'liveStreamingDetails')
      url.searchParams.set('id', v)
      url.searchParams.set('key', deps.apiKey!)
      const res = await deps.fetch(url.toString())
      if (!res.ok) return OFF
      const data = await res.json()
      const raw = data?.items?.[0]?.liveStreamingDetails?.concurrentViewers
      const n = typeof raw === 'string' || typeof raw === 'number' ? Number(raw) : NaN
      return Number.isFinite(n) && n >= 0 ? { live: true, viewers: n } : OFF
    } catch {
      return OFF
    }
  }

  return async (req) => {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })
    if (req.method !== 'GET') return reply({ error: 'method_not_allowed' }, 405)
    const v = new URL(req.url).searchParams.get('v') ?? ''
    if (!VIDEO_ID.test(v)) return reply({ error: 'invalid_video_id' }, 400)
    if (!deps.apiKey) return reply({ error: 'missing_api_key' }, 500)

    const now = deps.now()
    const hit = cache.get(v)
    if (hit && now - hit.at < CACHE_MS) return reply(hit.body, 200, CACHE_HEADERS)

    const body = await lookup(v)
    // 오래된 항목 정리 (메모리 무한 증가 방지)
    if (cache.size > 200) for (const [k, e] of cache) if (now - e.at >= CACHE_MS) cache.delete(k)
    cache.set(v, { at: deps.now(), body })
    return reply(body, 200, CACHE_HEADERS)
  }
}
