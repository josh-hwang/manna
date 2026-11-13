import { useEffect, useState } from 'react'
import Onboarding from './ui/Onboarding'
import { useProfile } from './state/profile'
import { boot } from './state/previewData'
import World from './world/World'

export default function App() {
  const profile = useProfile((s) => s.profile)
  const [failed, setFailed] = useState<string | null>(null)

  useEffect(() => {
    // VITE_SUPABASE_URL 이 없으면 로컬 손님 프로필로 미리보기 (R9)
    boot().catch((e: Error) => setFailed(e.message))
  }, [])

  if (failed) return <main style={{ padding: 24 }}>{failed}</main>
  if (!profile) return <main style={{ padding: 24 }}>불러오는 중…</main>
  if (profile.nickname == null) return <Onboarding />
  return <World />
}
