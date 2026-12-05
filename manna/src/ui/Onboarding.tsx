import { useState } from 'react'
import { useProfile, validateNickname } from '../state/profile'

const wrap: React.CSSProperties = {
  position: 'fixed', inset: 0, background: 'rgba(20,16,12,.5)', display: 'flex',
  alignItems: 'center', justifyContent: 'center', padding: 18,
  fontFamily: "'Noto Sans KR', sans-serif", color: '#2d2620',
}
const card: React.CSSProperties = {
  background: '#fffdf8', borderRadius: 18, maxWidth: 420, width: '100%',
  padding: '24px 22px 20px', boxShadow: '0 20px 50px rgba(0,0,0,.35)',
}
const input: React.CSSProperties = {
  width: '100%', border: '1px solid #d9d2c6', borderRadius: 10, padding: 11,
  fontSize: 15, fontFamily: 'inherit', background: '#fff', boxSizing: 'border-box',
}
const btn: React.CSSProperties = {
  width: '100%', marginTop: 14, border: 0, borderRadius: 11, padding: 12,
  fontSize: 15, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
  background: '#2a1f1a', color: '#fff',
}

export default function Onboarding() {
  const setNickname = useProfile((s) => s.setNickname)
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const msg = validateNickname(name)
    if (msg) return setError(msg)
    setBusy(true)
    try {
      // 입장 시 마이크 권한 미리 요청 (거부해도 입장 가능)
      try { const s = await navigator.mediaDevices?.getUserMedia({ audio: true }); s?.getTracks().forEach(t => t.stop()) } catch {}
      await setNickname(name)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={wrap}>
      <form style={card} onSubmit={submit}>
        <h2 style={{ fontFamily: "'Gowun Batang', serif", margin: '0 0 6px', fontSize: 21 }}>만나</h2>
        <div style={{ color: '#7d7266', fontSize: 13, marginBottom: 18 }}>
          양재 온누리교회 가상 공간에 오신 것을 환영합니다
        </div>
        <input
          style={input}
          value={name}
          maxLength={12}
          placeholder="닉네임을 입력하세요 (2~12자)"
          onChange={(e) => { setName(e.target.value); setError(null) }}
        />
        {error && <div role="alert" style={{ color: '#c4476e', fontSize: 13, marginTop: 8 }}>{error}</div>}
        <button style={btn} type="submit" disabled={busy}>입장하기</button>
      </form>
    </div>
  )
}
