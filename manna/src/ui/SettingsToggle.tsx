/** ⚙️ 설정 토글 — 왼쪽 버튼들을 하나로 통합 */
import { useState } from 'react'
import { useVoice } from '../voice/proximity'
import { useDailyVerse } from './DailyVerse'
import { toast } from './Toast'

const toggleBtn: React.CSSProperties = {
  position: 'fixed', left: 10, top: 100, zIndex: 91,
  background: 'rgba(42,31,26,.85)', color: '#fff', border: 'none',
  borderRadius: 10, padding: '6px 10px', fontSize: 13, fontWeight: 700,
  cursor: 'pointer', fontFamily: "'Noto Sans KR', sans-serif",
  backdropFilter: 'blur(6px)',
}
const panel: React.CSSProperties = {
  position: 'fixed', left: 10, top: 134, zIndex: 91, width: 200,
  background: 'rgba(42,31,26,.95)', borderRadius: 14, padding: '8px 0',
  backdropFilter: 'blur(12px)', boxShadow: '0 8px 30px rgba(0,0,0,.4)',
  fontFamily: "'Noto Sans KR', sans-serif",
}
const item: React.CSSProperties = {
  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
  padding: '9px 14px', color: '#fff', fontSize: 13, cursor: 'pointer',
  border: 'none', background: 'transparent', width: '100%',
  fontFamily: 'inherit', textAlign: 'left',
}
const badge: React.CSSProperties = {
  fontSize: 11, padding: '2px 8px', borderRadius: 999, fontWeight: 700,
}
const scrim: React.CSSProperties = {
  position: 'fixed', inset: 0, zIndex: 90,
}

async function takeScreenshot() {
  const canvas = document.querySelector('canvas')
  if (!canvas) return toast('화면을 찾을 수 없어요')
  try {
    const dataUrl = canvas.toDataURL('image/png')
    if (navigator.share) {
      const blob = await (await fetch(dataUrl)).blob()
      const file = new File([blob], `manna-${Date.now()}.png`, { type: 'image/png' })
      await navigator.share({ title: '만나 메타버스', files: [file] })
    } else {
      const a = document.createElement('a')
      a.href = dataUrl
      a.download = `manna-${Date.now()}.png`
      a.click()
      toast('스크린샷을 저장했어요 📸')
    }
  } catch { toast('스크린샷에 실패했어요') }
}

export default function SettingsToggle() {
  const [open, setOpen] = useState(false)
  const [verseOpen, setVerseOpen] = useState(false)
  const [soundOn, setSoundOn] = useState(false)
  const voiceEnabled = useVoice((s) => s.enabled)
  const voiceMuted = useVoice((s) => s.muted)
  const verse = useDailyVerse()

  return (
    <>
      <button style={toggleBtn} onClick={() => setOpen(!open)}>
        ⚙️
      </button>

      {open && (
        <>
          <div style={scrim} onPointerDown={() => setOpen(false)} />
          <div style={panel}>
            {/* 보이스챗 */}
            <button style={item} onClick={() => { useVoice.getState().toggle(); if (!voiceEnabled) setOpen(false) }}>
              <span>🎙️ 보이스챗</span>
              <span style={{ ...badge, background: voiceEnabled ? '#2a7a2a' : 'rgba(255,255,255,.15)', color: voiceEnabled ? '#fff' : '#aaa' }}>
                {voiceEnabled ? (voiceMuted ? '음소거' : 'ON') : 'OFF'}
              </span>
            </button>
            {voiceEnabled && (
              <button style={{ ...item, paddingLeft: 28, fontSize: 12 }} onClick={() => useVoice.getState().toggleMute()}>
                <span>{voiceMuted ? '🔇 음소거 해제' : '🔈 음소거'}</span>
              </button>
            )}

            {/* 사운드 */}
            <button style={item} onClick={() => setSoundOn(!soundOn)}>
              <span>{soundOn ? '🔊' : '🔇'} 배경 소리</span>
              <span style={{ ...badge, background: soundOn ? '#2a7a2a' : 'rgba(255,255,255,.15)', color: soundOn ? '#fff' : '#aaa' }}>
                {soundOn ? 'ON' : 'OFF'}
              </span>
            </button>

            {/* 스크린샷 */}
            <button style={item} onClick={() => { setOpen(false); takeScreenshot() }}>
              <span>📸 스크린샷</span>
            </button>

            {/* 오늘의 말씀 */}
            <button style={item} onClick={() => { setOpen(false); setVerseOpen(true) }}>
              <span>📖 오늘의 말씀</span>
            </button>
          </div>
        </>
      )}

      {/* 오늘의 말씀 모달 */}
      {verseOpen && (
        <div className="modal" onPointerDown={(e) => e.target === e.currentTarget && setVerseOpen(false)}>
          <div className="card">
            <h2 style={{ fontFamily: "'Gowun Batang', serif" }}>📖 오늘의 말씀</h2>
            <div className="verse">{verse.text}</div>
            <div className="ref">— {verse.ref}</div>
            <div className="row">
              <button className="btn s" onClick={() => setVerseOpen(false)}>닫기</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
