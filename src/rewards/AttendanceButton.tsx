/** 라이브 예배 출석: 본당 입장 → enter_service, 10분 뒤 claim_attendance (+10). */
import { useEffect, useState } from 'react'
import { usePlayer } from '../state/player'
import { isPreview } from '../state/previewData'
import { useProfile } from '../state/profile'
import { toast } from '../ui/Toast'
import { useWorship } from '../worship/worship'

export const ELIGIBLE_MS = 10 * 60_000

/** 출석까지 남은 분(올림). 0이면 출석 가능. */
export function minutesUntilEligible(enteredAt: number, now: number): number {
  return Math.max(0, Math.ceil((ELIGIBLE_MS - (now - enteredAt)) / 60_000))
}

// 세션 동안 메모리에만 기억 (서버가 진짜 entered_at을 가짐)
const enteredAt = new Map<string, number>()
const claimed = new Set<string>()
export function resetAttendance(): void {
  enteredAt.clear()
  claimed.clear()
}

export default function AttendanceButton({ preview = isPreview(import.meta.env) }: { preview?: boolean }) {
  const inHall = usePlayer((s) => s.room === 'sanctuary')
  const videoId = useWorship((s) => s.live?.video_id ?? null)
  const [now, setNow] = useState(() => Date.now())
  const [busy, setBusy] = useState(false)
  const [, bump] = useState(0)
  const active = !preview && inHall && !!videoId

  useEffect(() => {
    if (!active || !videoId || enteredAt.has(videoId)) return
    enteredAt.set(videoId, Date.now())
    void useProfile
      .getState()
      .applyRpc('enter_service', { p_video_id: videoId })
      .catch(() => {
        enteredAt.delete(videoId) // 다음 입장 때 다시 시도
        bump((n) => n + 1)
      })
    bump((n) => n + 1)
  }, [active, videoId])

  useEffect(() => {
    if (!active) return
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [active])

  if (!active || !videoId) return null
  const start = enteredAt.get(videoId)
  if (start === undefined) return null

  if (claimed.has(videoId)) return <div className="pill attend">✓ 출석 완료</div>

  const left = minutesUntilEligible(start, now)
  if (left > 0) return <div className="pill attend">출석까지 {left}분</div>

  const claim = async () => {
    if (busy) return
    setBusy(true)
    try {
      await useProfile.getState().applyRpc('claim_attendance')
      claimed.add(videoId)
      toast('예배 출석! 하늘에 달란트 10이 쌓였어요')
    } catch (e) {
      toast((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <button className="pill attend btn" disabled={busy} onClick={claim}>
      출석 체크 +10
    </button>
  )
}
