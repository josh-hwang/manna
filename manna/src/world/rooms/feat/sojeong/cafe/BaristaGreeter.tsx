/**
 * 원형커피숍 카운터 점원 (소정 작업, 사용자 요청): 카운터에 가까워지면 손을 흔들며 "어서오세요~".
 * 움직이는 블록 사람(blockyCharacter)을 원래 점원 자리(CAFE_BARISTA)에 세운다 — 앞치마·컵은 cafePeople 그대로.
 * 인사는 안내 데스크(welcome.ts)와 같은 규칙: 가까워지는 순간 한 번, 멀어졌다 다시 오면 또.
 */
import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { usePlayer } from '../../../../../state/player'
import { toast } from '../../../../../ui/Toast'
import { blockyCharacter, defaultLook, disposeCharacter, emotePose, walkPose } from '../../../../avatar/blocky'
import { PALETTE } from '../../../../palette'
import { CAFE_BARISTA } from '../../../cafe/cafePeople'
import { COUNTER_SPOT } from '../../../cafe/layout'
import { greetStep } from '../welcome'

export const BARISTA_TEXT = '어서오세요~'
/** 손 흔드는 시간 · 말풍선 시간 (초) */
export const WAVE_S = 2.5
const SHOW_S = 3.2

const bubble: React.CSSProperties = {
  background: 'rgba(255,253,249,.96)', borderRadius: 14, padding: '6px 12px', fontSize: 15,
  fontWeight: 800, color: PALETTE.dark, whiteSpace: 'nowrap', boxShadow: '0 3px 12px rgba(0,0,0,.28)',
  fontFamily: "'Noto Sans KR', sans-serif", pointerEvents: 'none', userSelect: 'none',
}

export default function BaristaGreeter() {
  const ch = useMemo(() => {
    const c = blockyCharacter({ ...defaultLook(CAFE_BARISTA.id), face: 'smile', long: 1.15, pants: CAFE_BARISTA.bottom }, { body: CAFE_BARISTA.top, accent: PALETTE.white })
    c.position.set(CAFE_BARISTA.x, 0, CAFE_BARISTA.z)
    c.rotation.y = CAFE_BARISTA.ry
    c.name = 'cafe-barista-greeter'
    return c
  }, [])
  useEffect(() => () => disposeCharacter(ch), [ch])

  const near = useRef(false)
  const waveUntil = useRef(0)
  const [show, setShow] = useState(false)
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (hideTimer.current) clearTimeout(hideTimer.current) }, [])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const [x, z] = usePlayer.getState().pos
    const s = greetStep(near.current, Math.hypot(x - COUNTER_SPOT.x, z - COUNTER_SPOT.z))
    near.current = s.near
    if (s.greet) {
      waveUntil.current = t + WAVE_S
      setShow(true)
      toast(`☕ 점원: ${BARISTA_TEXT}`)
      if (hideTimer.current) clearTimeout(hideTimer.current)
      hideTimer.current = setTimeout(() => setShow(false), SHOW_S * 1000)
    }
    if (t < waveUntil.current) emotePose(ch, 'shalom', t)
    else {
      emotePose(ch, null, t)
      walkPose(ch, 0, 0) // 팔을 편히 내린다
    }
  })

  return (
    <group>
      <primitive object={ch} />
      {show && (
        <Html position={[CAFE_BARISTA.x, 2.3, CAFE_BARISTA.z]} center zIndexRange={[5, 0]}>
          <div style={bubble}>{BARISTA_TEXT} ☕</div>
        </Html>
      )}
    </group>
  )
}
