/** 🎙️ 보이스챗 버튼 — 근접 보이스챗 켜기/끄기/음소거 */
import { useVoice } from '../voice/proximity'

const btn: React.CSSProperties = {
  position: 'fixed', left: 10, top: 56, zIndex: 90,
  background: 'rgba(42,31,26,.85)', color: '#fff', border: 'none',
  borderRadius: 10, padding: '5px 10px', fontSize: 12, fontWeight: 700,
  cursor: 'pointer', fontFamily: "'Noto Sans KR', sans-serif",
  backdropFilter: 'blur(6px)', display: 'flex', gap: 6, alignItems: 'center',
}

export default function VoiceButton() {
  const enabled = useVoice((s) => s.enabled)
  const muted = useVoice((s) => s.muted)
  const toggle = useVoice((s) => s.toggle)
  const toggleMute = useVoice((s) => s.toggleMute)

  if (!enabled) {
    return (
      <button style={btn} onClick={toggle}>
        🎙️ 보이스 켜기
      </button>
    )
  }

  return (
    <div style={{ position: 'fixed', left: 10, top: 56, zIndex: 90, display: 'flex', gap: 4 }}>
      <button style={{ ...btn, background: muted ? 'rgba(180,50,50,.85)' : 'rgba(42,120,42,.85)' }} onClick={toggleMute}>
        {muted ? '🔇 음소거' : '🎙️ 말하는 중'}
      </button>
      <button style={{ ...btn, padding: '5px 8px' }} onClick={toggle}>
        ✕
      </button>
    </div>
  )
}
