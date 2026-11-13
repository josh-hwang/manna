import { useEffect, useState } from 'react'
import Onboarding from './ui/Onboarding'
import { useProfile } from './state/profile'

export default function App() {
  const profile = useProfile((s) => s.profile)
  const load = useProfile((s) => s.load)
  const [failed, setFailed] = useState<string | null>(null)

  useEffect(() => {
    load().catch((e: Error) => setFailed(e.message))
  }, [load])

  if (failed) return <main style={{ padding: 24 }}>{failed}</main>
  if (!profile) return <main style={{ padding: 24 }}>불러오는 중…</main>
  if (profile.nickname == null) return <Onboarding />
  return (
    <main style={{ display: 'grid', placeItems: 'center', height: '100%' }}>
      <h1>만나 · {profile.nickname}</h1>
    </main>
  )
}
