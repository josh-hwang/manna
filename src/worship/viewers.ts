/** 시청자 수: Edge Function youtube-viewers 호출 + 배지 문구. YouTube API 키는 서버에만 있다. */
export interface Viewers { live: boolean; viewers: number | null }

type Env = { VITE_SUPABASE_URL?: string; VITE_SUPABASE_ANON_KEY?: string; [k: string]: unknown }

const OFF: Viewers = { live: false, viewers: null }

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/
/** YouTube 영상 id (11자 [A-Za-z0-9_-]). DB 값을 iframe src·요청에 넣기 전에 반드시 확인 */
export function isVideoId(s: unknown): s is string {
  return typeof s === 'string' && VIDEO_ID.test(s)
}

/** 실패·미리보기(URL 없음)면 { live:false, viewers:null } */
export async function fetchViewers(
  videoId: string,
  env: Env = import.meta.env,
  f: typeof fetch = (input, init) => fetch(input, init),
): Promise<Viewers> {
  const base = env.VITE_SUPABASE_URL
  if (!base || !isVideoId(videoId)) return OFF
  const anon = env.VITE_SUPABASE_ANON_KEY ?? ''
  try {
    const res = await f(`${base.replace(/\/$/, '')}/functions/v1/youtube-viewers?v=${encodeURIComponent(videoId)}`, {
      headers: { apikey: anon, Authorization: `Bearer ${anon}` },
    })
    if (!res.ok) return OFF
    const d = await res.json()
    if (typeof d?.live !== 'boolean' || !(d.viewers === null || (typeof d.viewers === 'number' && Number.isFinite(d.viewers))))
      return OFF
    return { live: d.live, viewers: d.viewers }
  } catch {
    return OFF
  }
}

/** viewerLabel(1234, 5) → '유튜브 1,234명 · 만나 5명', viewerLabel(null, 5) → '만나 5명' */
export function viewerLabel(youtube: number | null, manna: number): string {
  const m = `만나 ${manna.toLocaleString('en-US')}명`
  return youtube == null ? m : `유튜브 ${youtube.toLocaleString('en-US')}명 · ${m}`
}
