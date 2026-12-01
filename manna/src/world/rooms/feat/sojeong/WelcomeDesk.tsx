/**
 * Information 데스크 안내 직원 + "환영합니다~" (소정 작업). FoyerHall 안에 넣는다.
 * 사람은 서점 직원과 같은 블록 사람(buildCrowd), 의자는 작은 상자. 인사는 머리 위 말풍선 + 화면 아래 짧은 알림.
 */
import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { usePlayer } from '../../../../state/player'
import { toast } from '../../../../ui/Toast'
import { buildCrowd } from '../../../avatar/blockyCrowd'
import { PALETTE, hex } from '../../../palette'
import { GREETER, GREET_SHOW_S, GREET_TEXT, distToGreet, greetStep } from './welcome'

const bubble: React.CSSProperties = {
  background: 'rgba(255,253,249,.96)', borderRadius: 14, padding: '6px 12px', fontSize: 15,
  fontWeight: 800, color: PALETTE.dark, whiteSpace: 'nowrap', boxShadow: '0 3px 12px rgba(0,0,0,.28)',
  fontFamily: "'Noto Sans KR', sans-serif", pointerEvents: 'none', userSelect: 'none',
}

export default function WelcomeDesk() {
  const person = useMemo(() => {
    const m = new THREE.Matrix4().makeRotationY(GREETER.facing).setPosition(GREETER.x, 0, GREETER.z)
    return buildCrowd([{ m, top: PALETTE.dark, bottom: PALETTE.dark, sit: true, long: true, seed: 'info-desk-greeter' }])
  }, [])
  useEffect(() => () => person.dispose(), [person])
  const chair = useMemo(() => {
    const g = new THREE.Group()
    const mat = new THREE.MeshStandardMaterial({ color: hex(PALETTE.dark), roughness: 0.6 })
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.44), mat)
    seat.position.set(GREETER.x, 0.42, GREETER.z)
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.5, 0.06), mat)
    back.position.set(GREETER.x, 0.7, GREETER.z + 0.22)
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.38, 8), mat)
    post.position.set(GREETER.x, 0.2, GREETER.z)
    g.add(seat, back, post)
    return g
  }, [])
  useEffect(() => () => chair.traverse((o) => {
    const m = o as THREE.Mesh
    if (m.geometry) m.geometry.dispose()
    if (m.material) (m.material as THREE.Material).dispose()
  }), [chair])

  // 지나갈 때마다 인사: 가까워지는 순간 말풍선 + 알림, 멀어지면 다음 인사 준비
  // 처음 이 방에 들어온 자리가 데스크 바로 앞이면 첫 장면에서 바로 인사한다 (near 가 false 로 시작)
  const near = useRef(false)
  // 말풍선은 실제 시간으로 GREET_SHOW_S 초 (프레임 시간으로 세면 처음 불러오며 화면이 멈출 때 바로 사라진다)
  const [show, setShow] = useState(false)
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (hideTimer.current) clearTimeout(hideTimer.current) }, [])
  useFrame(() => {
    const [x, z] = usePlayer.getState().pos
    const s = greetStep(near.current, distToGreet(x, z))
    near.current = s.near
    if (!s.greet) return
    setShow(true)
    toast(`💁 안내 데스크: ${GREET_TEXT}`)
    if (hideTimer.current) clearTimeout(hideTimer.current)
    hideTimer.current = setTimeout(() => setShow(false), GREET_SHOW_S * 1000)
  })

  return (
    <group name="info-desk-greeter">
      <primitive object={person.group} />
      <primitive object={chair} />
      {show && (
        <Html position={[GREETER.x, 2.25, GREETER.z]} center zIndexRange={[5, 0]}>
          <div style={bubble}>{GREET_TEXT} 😊</div>
        </Html>
      )}
    </group>
  )
}
