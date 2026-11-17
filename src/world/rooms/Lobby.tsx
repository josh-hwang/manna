/** 방 공용 조각: 바닥·벽 껍데기(Shell), 벽 문(Door), 기본 조명(BaseLights). 1층 로비는 rooms/lobby/LobbyHall. */
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { Rect } from '../../config/church'
import { signTex } from './tex'

/** 바닥·네 벽(아래 징두리 띠)·천장. 벽은 바닥 경계에 선다. */
export function Shell({ floor, height, wall, base, ceiling, floorTex }: {
  floor: Rect; height: number; wall: number; base: number; ceiling: number; floorTex: THREE.Texture
}) {
  const { x, z, w, d } = floor
  const walls: [number, number, number, number][] = [
    // [x, z, ry, length]
    [x, z - d / 2, 0, w],
    [x, z + d / 2, Math.PI, w],
    [x - w / 2, z, Math.PI / 2, d],
    [x + w / 2, z, -Math.PI / 2, d],
  ]
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[x, 0, z]}>
        <planeGeometry args={[w, d]} />
        <meshStandardMaterial map={floorTex} roughness={0.75} />
      </mesh>
      <mesh rotation-x={Math.PI / 2} position={[x, height, z]}>
        <planeGeometry args={[w, d]} />
        <meshStandardMaterial color={ceiling} roughness={0.9} />
      </mesh>
      {walls.map(([wx, wz, ry, len], i) => (
        <group key={i} position={[wx, 0, wz]} rotation-y={ry}>
          <mesh position-y={height / 2}>
            <planeGeometry args={[len, height]} />
            <meshStandardMaterial color={wall} roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.55, 0.01]}>
            <planeGeometry args={[len, 1.1]} />
            <meshStandardMaterial color={base} roughness={0.7} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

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
