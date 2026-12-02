/** 상단 고정 시청자 배지 (본당에서만): 유튜브 n명 · 만나 m명. 라이브일 때 30초마다 갱신. */
import { useEffect, useState } from 'react'
import { usePeers } from '../net/presence'
import { usePlayer } from '../state/player'
import { fetchViewers, viewerLabel } from './viewers'
import { useWorship } from './worship'

export const REFRESH_MS = 30_000

export default function ViewerBadge({ fetcher = fetchViewers }: { fetcher?: typeof fetchViewers }) {
  const inHall = usePlayer((s) => s.room === 'sanctuary' || s.room === 'sanctuary2f')
  // 같은 방(본당) 채널 인원 + 나
  const manna = usePeers((s) => Object.keys(s.peers).length) + 1
  const live = useWorship((s) => s.mode === 'live')
  const videoId = useWorship((s) => s.videoId)
  const [youtube, setYoutube] = useState<number | null>(null)

  useEffect(() => {
    setYoutube(null)
    if (!inHall || !live || !videoId) return
    let alive = true
    const run = () =>
      void fetcher(videoId)
        .then((r) => alive && setYoutube(r.live ? r.viewers : null))
        .catch(() => {})
    run()
    const id = setInterval(run, REFRESH_MS)
    return () => {
      alive = false
      clearInterval(id)
    }
  }, [inHall, live, videoId, fetcher])

  if (!inHall) return null
  return <div className="pill viewers">{viewerLabel(youtube, manna)}</div>
}
