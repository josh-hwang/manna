/**
 * 온누리교회 유튜브 채널에서 최신 영상과 라이브 상태를 가져온다.
 * Supabase 없이도 동작한다 (미리보기 모드에서도 설교 목록이 나온다).
 */

const CHANNEL_ID = 'UC-JbwIkZI1f3Bings3VO3Sg'
const RSS_URL = `/api/youtube-rss?channel_id=${CHANNEL_ID}`

export interface YouTubeVideo {
  id: string
  title: string
  published: string
}

/** 우선순위 키워드 — 여호수아 > 양재캠퍼스 > 나머지 */
const PRIORITY_KEYWORDS = ['여호수아', '여호수아서', '여호수아 강해']
const YANGJAE_KEYWORDS = ['양재', '전체예배', '위임목사', '주일예배', '이재훈']
const EXCLUDE_LIVE = ['shorts', 'Shorts', '#shorts']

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
    // 1순위: 여호수아 관련
    const aP = PRIORITY_KEYWORDS.some((k) => a.title.includes(k))
    const bP = PRIORITY_KEYWORDS.some((k) => b.title.includes(k))
    if (aP && !bP) return -1
    if (!aP && bP) return 1
    // 2순위: 양재캠퍼스
    const aY = YANGJAE_KEYWORDS.some((k) => a.title.includes(k))
    const bY = YANGJAE_KEYWORDS.some((k) => b.title.includes(k))
    if (aY && !bY) return -1
    if (!aY && bY) return 1
    // 3순위: 최신순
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
    if (EXCLUDE_LIVE.some((k) => (data.title ?? '').includes(k))) return null
    return match[1]
  } catch {
    return null
  }
}

export async function fetchYouTubeData() {
  const [liveVideoId, videos] = await Promise.all([fetchLiveVideoId(), fetchRecentVideos()])
  const liveTitle = liveVideoId ? (videos.find((v) => v.id === liveVideoId)?.title ?? '실시간 예배') : null
  return { liveVideoId, liveTitle, videos }
}
