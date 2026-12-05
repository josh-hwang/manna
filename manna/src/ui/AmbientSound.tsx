/** 🎵 앰비언트 사운드 — 방마다 다른 배경 소리 */
import { useEffect, useRef, useState } from 'react'
import { usePlayer } from '../state/player'

/** 무료 로열티프리 사운드 URL (Web Audio API로 생성) */
function createAmbientOscillator(ctx: AudioContext, type: 'lobby' | 'cafe' | 'outside'): OscillatorNode | null {
  // 아주 조용한 주변 소리를 Web Audio API로 생성
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  const filter = ctx.createBiquadFilter()

  filter.type = 'lowpass'

  if (type === 'lobby') {
    // 로비: 조용한 웅성거림 느낌
    osc.type = 'sawtooth'
    osc.frequency.value = 80
    filter.frequency.value = 200
    gain.gain.value = 0.008
  } else if (type === 'cafe') {
    // 카페: 살짝 더 따뜻한 톤
    osc.type = 'sine'
    osc.frequency.value = 120
    filter.frequency.value = 300
    gain.gain.value = 0.006
  } else {
    // 외부: 바람 소리 느낌
    osc.type = 'sawtooth'
    osc.frequency.value = 40
    filter.frequency.value = 150
    gain.gain.value = 0.01
  }

  osc.connect(filter)
  filter.connect(gain)
  gain.connect(ctx.destination)
  osc.start()
  return osc
}

type AmbientType = 'lobby' | 'cafe' | 'outside' | 'none'

function roomAmbient(room: string): AmbientType {
  if (room === 'lobby' || room === 'lobby2f') return 'lobby'
  if (room === 'cafe') return 'cafe'
  if (room === 'outside' || room === 'plaza') return 'outside'
  return 'none'
}

export default function AmbientSound() {
  const room = usePlayer((s) => s.room)
  const [muted, setMuted] = useState(true) // 처음엔 음소거 (사용자가 켜야 함)
  const ctxRef = useRef<AudioContext | null>(null)
  const oscRef = useRef<OscillatorNode | null>(null)
  const ambientType = roomAmbient(room)

  useEffect(() => {
    if (muted || ambientType === 'none') {
      oscRef.current?.stop()
      oscRef.current = null
      return
    }

    if (!ctxRef.current) ctxRef.current = new AudioContext()
    const ctx = ctxRef.current

    oscRef.current?.stop()
    oscRef.current = createAmbientOscillator(ctx, ambientType)

    return () => {
      oscRef.current?.stop()
      oscRef.current = null
    }
  }, [muted, ambientType])

  return (
    <button
      onClick={() => setMuted(!muted)}
      style={{
        position: 'fixed', left: 10, top: 154, zIndex: 90,
        background: 'rgba(42,31,26,.85)', color: '#fff', border: 'none',
        borderRadius: 10, padding: '5px 10px', fontSize: 12, fontWeight: 700,
        cursor: 'pointer', fontFamily: "'Noto Sans KR', sans-serif",
        backdropFilter: 'blur(6px)',
      }}
    >
      {muted ? '🔇 소리 켜기' : '🔊 소리 끄기'}
    </button>
  )
}
