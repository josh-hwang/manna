/** 방 공용 조각: 벽 문(Door), 기본 조명(BaseLights). 1층 로비는 rooms/lobby/LobbyHall. */
import { useEffect, useMemo } from 'react'
import { signTex } from './tex'

/** 벽에 붙은 문 (로컬 +z가 방 안쪽). gold = 레퍼런스 뒤쪽 금색 문 */
export function Door({ position, ry, kind, label }: {
  position: [number, number]; ry: number; kind: 'gold' | 'wood'; label: string
}) {
  const sign = useMemo(() => signTex(label), [label])
  useEffect(() => () => sign.dispose(), [sign])
  const frame = kind === 'gold' ? { color: 0xc9a24a, metalness: 0.5, roughness: 0.4 } : { color: 0x6b4428, roughness: 0.6 }
  const panel = kind === 'gold' ? 0xe4d2a0 : 0x8a5a2e
  return (
    <group position={[position[0], 0, position[1]]} rotation-y={ry}>
      {/* 전부 앞면만 그리는 평면: 카메라가 벽 밖에 있을 때 가리지 않는다 */}
      <mesh position={[0, 1.5, 0.02]}>
        <planeGeometry args={[2.2, 3]} />
        <meshStandardMaterial {...frame} />
      </mesh>
      <mesh position={[0, 1.38, 0.04]}>
        <planeGeometry args={[1.8, 2.7]} />
        <meshStandardMaterial color={panel} roughness={0.5} />
      </mesh>
      <mesh position={[0.5, 1.3, 0.06]}>
        <planeGeometry args={[0.06, 0.5]} />
        <meshStandardMaterial color={0x8a6a2a} metalness={0.6} />
      </mesh>
      <mesh position={[0, 3.35, 0.06]}>
        <planeGeometry args={[1.8, 0.45]} />
        <meshBasicMaterial map={sign} />
      </mesh>
      {/* 바닥 금색 매트: 여기로 걸어가면 들어간다 */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.01, 0.9]}>
        <planeGeometry args={[1.8, 1.4]} />
        <meshStandardMaterial color={kind === 'gold' ? 0xb8923f : 0x7a4f30} roughness={0.9} />
      </mesh>
    </group>
  )
}

/** 레퍼런스 조명 구성 (반구광 + 약한 환경광 + 키 라이트) */
export function BaseLights({ hemi = 0.75, amb = 0.22, keyLight = 0.55 }: { hemi?: number; amb?: number; keyLight?: number }) {
  return (
    <>
      <hemisphereLight args={[0xfff1dc, 0x6b5a48, hemi]} />
      <ambientLight args={[0xffe9cf, amb]} />
      <directionalLight args={[0xfff0d8, keyLight]} position={[0, 20, 20]} />
    </>
  )
}
