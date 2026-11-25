/** 사랑홀 강단 앞 60초 원형 타이머. 일어나거나 방을 나가면 취소(RPC 없음). */
import { useEffect, useState } from 'react'
import { usePlayer } from '../state/player'
import { isPreview } from '../state/previewData'
import { useProfile } from '../state/profile'
import { toast } from '../ui/Toast'

export const PRAYER_SECONDS = 60
const R = 52
const C = 2 * Math.PI * R

export default function PrayerTimer({ preview = isPreview(import.meta.env) }: { preview?: boolean }) {
  const kneeling = usePlayer((s) => s.room === 'sanctuary' && s.pose === 'kneel')
  const [left, setLeft] = useState<number | null>(null) // null = 대기

  useEffect(() => {
    if (!kneeling) setLeft(null)
  }, [kneeling])

  const running = kneeling && left !== null
  useEffect(() => {
    if (!running) return
    const id = setInterval(() => setLeft((l) => (l === null ? null : l - 1)), 1000)
    return () => clearInterval(id)
  }, [running])

  const done = running && left! <= 0
  useEffect(() => {
    if (!done) return
    setLeft(null)
    if (preview) {
      toast('미리보기에서는 달란트가 저장되지 않아요')
      return
    }
    useProfile
      .getState()
      .applyRpc('complete_prayer')
      .then(() => toast('기도가 하늘에 닿았어요 +2'))
      .catch((e: Error) => toast(e.message))
  }, [done, preview])

  if (!kneeling) return null
  if (left === null) return <button onClick={() => setLeft(PRAYER_SECONDS)}>기도하기</button>
  const shown = Math.max(0, left)
  return (
    <div className="prayer-timer" aria-label={`기도 중 ${shown}초`}>
      <svg width="124" height="124" viewBox="0 0 124 124">
        <circle cx="62" cy="62" r={R} fill="rgba(255,253,249,.9)" stroke="#ddd3c4" strokeWidth="6" />
        <circle
          cx="62" cy="62" r={R} fill="none" stroke="#b8893b" strokeWidth="6" strokeLinecap="round"
          strokeDasharray={C} strokeDashoffset={C * (1 - shown / PRAYER_SECONDS)}
          transform="rotate(-90 62 62)" style={{ transition: 'stroke-dashoffset 1s linear' }}
        />
        <text x="62" y="70" textAnchor="middle" fontSize="24" fontWeight="700" fill="#2a1f1a">{shown}</text>
      </svg>
    </div>
  )
}
