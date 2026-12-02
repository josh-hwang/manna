/** 라이브 예배 출석: 본당 입장 → enter_service, 10분 뒤 claim_attendance (+10). */
import { useEffect, useState } from 'react'
import { usePlayer } from '../state/player'
import { isPreview } from '../state/previewData'
import { ERRORS, useProfile } from '../state/profile'
import { toast } from '../ui/Toast'
import { useWorship } from '../worship/worship'

export const ELIGIBLE_MS = 10 * 60_000

/** 출석까지 남은 분(올림). 0이면 출석 가능. */
export function minutesUntilEligible(enteredAt: number, now: number): number {
  return Math.max(0, Math.ceil((ELIGIBLE_MS - (now - enteredAt)) / 60_000))
}

// 메모리 + localStorage(manna_attend_<videoId>). 서버 entered_at이 진짜 기준이고, 여기는 표시용.
const enteredAt = new Map<string, number>()
const claimed = new Set<string>()
const restored = new Set<string>()
const entering = new Set<string>() // 이번 세션에 enter_service 시도 중/성공
const attempts = new Map<string, number>()
const MAX_ATTEMPTS = 3
const key = (id: string) => `manna_attend_${id}`

function save(id: string) {
  try {
    const at = enteredAt.get(id)
    if (at === undefined) return
    localStorage.setItem(key(id), JSON.stringify({ enteredAt: at, claimed: claimed.has(id) }))
  } catch { /* 메모리만 사용 */ }
}

function restore(id: string) {
  if (restored.has(id)) return
  restored.add(id)
  try {
    const raw = localStorage.getItem(key(id))
    if (!raw) return
    const v = JSON.parse(raw) as { enteredAt?: unknown; claimed?: unknown }
    if (typeof v.enteredAt === 'number' && !enteredAt.has(id)) enteredAt.set(id, Math.min(v.enteredAt, Date.now()))
    if (v.claimed === true) claimed.add(id)
  } catch { /* 무시 */ }
}

export function resetAttendance(): void {
  enteredAt.clear()
  claimed.clear()
  restored.clear()
  entering.clear()
  attempts.clear()
}

export default function AttendanceButton({ preview = isPreview(import.meta.env) }: { preview?: boolean }) {
  const inHall = usePlayer((s) => s.room === 'sanctuary' || s.room === 'sanctuary2f')
  const seated = usePlayer((s) => s.pose === 'sit')
  const videoId = useWorship((s) => s.live?.video_id ?? null)
  const [now, setNow] = useState(() => Date.now())
  const [busy, setBusy] = useState(false)
  const [, bump] = useState(0)
  const active = !preview && inHall && !!videoId

  useEffect(() => {
    if (!active) return
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [active])

  // 입장 처리: 실패하면 토스트 후 다음 1초 틱에 재시도 (최대 3번)
  useEffect(() => {
    if (!active || !videoId) return
    restore(videoId)
    if (claimed.has(videoId) || entering.has(videoId)) return
    if ((attempts.get(videoId) ?? 0) >= MAX_ATTEMPTS) return
    attempts.set(videoId, (attempts.get(videoId) ?? 0) + 1)
    entering.add(videoId)
    const fresh = !enteredAt.has(videoId)
    if (fresh) enteredAt.set(videoId, Date.now())
    save(videoId)
    bump((n) => n + 1)
    useProfile
      .getState()
      .applyRpc('enter_service', { p_video_id: videoId })
      .catch((e: Error) => {
        entering.delete(videoId)
        if (fresh) {
          enteredAt.delete(videoId)
          try { localStorage.removeItem(key(videoId)) } catch { /* 무시 */ }
        }
        toast(e.message)
        bump((n) => n + 1)
      })
  }, [active, videoId, now])

  if (!active || !videoId) return null
  restore(videoId) // 첫 렌더부터 복원된 값을 보이게 (멱등)
  const start = enteredAt.get(videoId)
  if (start === undefined) return null

  const cls = seated ? 'pill attend below-panel' : 'pill attend'
  if (claimed.has(videoId)) return <div className={cls}>✓ 출석 완료</div>

  const left = minutesUntilEligible(start, now)
  if (left > 0) return <div className={cls}>출석까지 {left}분</div>

  const claim = async () => {
    if (busy) return
    setBusy(true)
    try {
      await useProfile.getState().applyRpc('claim_attendance', { p_video_id: videoId })
      claimed.add(videoId)
      save(videoId)
      toast('예배 출석! 하늘에 달란트 10이 쌓였어요')
    } catch (e) {
      const msg = (e as Error).message
      // 다른 탭·기기에서 이미 받은 경우: 완료로 표시
      if (msg === ERRORS.already_claimed) {
        claimed.add(videoId)
        save(videoId)
      }
      toast(msg)
    } finally {
      setBusy(false)
    }
  }
  return (
    <button className={`${cls} btn`} disabled={busy} onClick={claim}>
      출석 체크 +10
    </button>
  )
}
