import { useState } from 'react'
import { useProfile, validateNickname } from '../state/profile'
import { supabase } from '../lib/supabase'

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
const kakaoBtn: React.CSSProperties = {
  width: '100%', marginTop: 10, border: 0, borderRadius: 11, padding: 12,
  fontSize: 15, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
  background: '#FEE500', color: '#191919', display: 'flex', alignItems: 'center',
  justifyContent: 'center', gap: 8,
}
const divider: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: 12, margin: '18px 0 4px',
  color: '#b0a89c', fontSize: 12,
}
const line: React.CSSProperties = { flex: 1, height: 1, background: '#e0dbd2' }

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
      await setNickname(name)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function loginKakao() {
    setBusy(true)
    setError(null)
    try {
      const { error: err } = await supabase.auth.signInWithOAuth({
        provider: 'kakao',
        options: { redirectTo: window.location.origin },
      })
      if (err) setError(err.message)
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

        <button style={kakaoBtn} type="button" onClick={loginKakao} disabled={busy}>
          <svg width="18" height="18" viewBox="0 0 18 18"><path fill="#191919" d="M9 1C4.58 1 1 3.79 1 7.21c0 2.17 1.45 4.08 3.63 5.18l-.93 3.44c-.08.3.26.54.52.37l4.1-2.72c.22.02.44.03.68.03 4.42 0 8-2.79 8-6.22S13.42 1 9 1z"/></svg>
          카카오로 시작하기
        </button>

        <div style={divider}><span style={line} /><span>또는</span><span style={line} /></div>

        <input
          style={input}
          value={name}
          maxLength={12}
          placeholder="닉네임을 입력하세요 (2~12자)"
          onChange={(e) => { setName(e.target.value); setError(null) }}
        />
        {error && <div role="alert" style={{ color: '#c4476e', fontSize: 13, marginTop: 8 }}>{error}</div>}
        <button style={btn} type="submit" disabled={busy}>손님으로 입장하기</button>
      </form>
    </div>
  )
}
