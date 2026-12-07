/**
 * 온누리교회 청년부 유튜브에서 영상을 가져온다.
 * 우선순위: 여호수아 청년부 라이브 > 여호수아 최신 영상 > 나머지
 */

/** 온누리교회 대학청년 채널 */
const CHANNEL_ID = 'UCAm8RUBFxQYamHpypUGSW8g'
const RSS_URL = `/api/youtube-rss?channel_id=${CHANNEL_ID}`

export interface YouTubeVideo {
  id: string
  title: string
  published: string
}

/** 여호수아 청년부 키워드 (최우선) */
const JOSHUA_KEYWORDS = ['여호수아', 'JOSHUA', 'joshua']
/** 양재캠퍼스 / 주요 키워드 (2순위) */
const YANGJAE_KEYWORDS = ['양재', '전체예배', '위임목사', '주일예배']
const EXCLUDE_LIVE = ['shorts', 'Shorts', '#shorts']

function priority(title: string): number {
  if (JOSHUA_KEYWORDS.some((k) => title.includes(k))) return 0 // 최우선
  if (YANGJAE_KEYWORDS.some((k) => title.includes(k))) return 1
  return 2
}

export async function fetchRecentVideos(): Promise<YouTubeVideo[]> {
  try {
    const res = await fetch(RSS_URL)
    if (!res.ok) return []
    return parseRSS(await res.text())
  } catch {
    return []
  }
}

function parseRSS(xml: string): YouTubeVideo[] {
  const doc = new DOMParser().parseFromString(xml, 'text/xml')
  const videos: YouTubeVideo[] = []
  doc.querySelectorAll('entry').forEach((entry) => {
    const id = entry.querySelector('videoId')?.textContent
    const title = entry.querySelector('title')?.textContent
    const published = entry.querySelector('published')?.textContent
    if (id && title && published) videos.push({ id, title, published })
  })
  return videos.sort((a, b) => {
    const pa = priority(a.title), pb = priority(b.title)
    if (pa !== pb) return pa - pb
    return new Date(b.published).getTime() - new Date(a.published).getTime()
  })
}

export async function fetchLiveVideoId(): Promise<string | null> {
  try {
    const liveUrl = `https://www.youtube.com/channel/${CHANNEL_ID}/live`
    const res = await fetch(`/api/youtube-oembed?url=${encodeURIComponent(liveUrl)}&format=json`)
    if (!res.ok) return null
    const data = await res.json()
    const match = (data.html ?? '').match(/embed\/([A-Za-z0-9_-]{11})/)
    if (!match) return null
    const title: string = data.title ?? ''
    if (EXCLUDE_LIVE.some((k) => title.includes(k))) return null
    // 여호수아 라이브가 아니어도 라이브는 최우선
    return match[1]
  } catch {
    return null
  }
}

export async function fetchYouTubeData() {
  const [liveVideoId, videos] = await Promise.all([fetchLiveVideoId(), fetchRecentVideos()])
  let liveTitle: string | null = null
  if (liveVideoId) {
    const v = videos.find((v) => v.id === liveVideoId)
    liveTitle = v?.title ?? '실시간 예배'
    // 여호수아 라이브인지 표시
    if (v && JOSHUA_KEYWORDS.some((k) => v.title.includes(k))) {
      liveTitle = '🔴 여호수아 청년부 실시간'
    }
  }
  return { liveVideoId, liveTitle, videos }
}
