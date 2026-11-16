import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { CHURCH, type Rect } from '../../config/church'
import { signTex, woodFloor } from './tex'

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

const HEIGHT = 5

/** 로비: 따뜻한 조명의 단순한 홀 + 사랑홀(본당) 금색 문 + 원형커피숍 문 */
export default function Lobby() {
  const room = CHURCH.rooms.lobby
  const floorTex = useMemo(() => woodFloor(['#d6b88d', '#dcc099', '#cfae80'], [6, 6]), [])
  useEffect(() => () => floorTex.dispose(), [floorTex])
  const { floor } = room
  const [desk, ...planters] = room.obstacles ?? []
  return (
    <group>
      <BaseLights hemi={0.55} amb={0.16} keyLight={0.4} />
      {[[-3, 3], [3, 3], [0, -3]].map(([x, z], i) => (
        <pointLight key={i} args={[0xffd9a8, 0.35, 12, 1.8]} position={[x, HEIGHT - 0.4, z]} />
      ))}
      <Shell floor={floor} height={HEIGHT} wall={0xdccbb0} base={0xb89a72} ceiling={0xebe6dd} floorTex={floorTex} />
      {/* 천장 다운라이트 */}
      {[-3, 0, 3].flatMap((x) => [-3, 0, 3].map((z) => (
        <mesh key={`${x},${z}`} rotation-x={Math.PI / 2} position={[x, HEIGHT - 0.005, z]}>
          <circleGeometry args={[0.12, 10]} />
          <meshBasicMaterial color={0xfff4d6} />
        </mesh>
      )))}
      <Door position={[0, floor.z - floor.d / 2]} ry={0} kind="gold" label="사랑홀" />
      <Door position={[floor.x + floor.w / 2, 0]} ry={-Math.PI / 2} kind="wood" label="원형커피숍" />
      {desk && (
        <group position={[(desk.x0 + desk.x1) / 2, 0, (desk.z0 + desk.z1) / 2]}>
          <mesh position-y={0.5}>
            <boxGeometry args={[desk.x1 - desk.x0, 1, desk.z1 - desk.z0]} />
            <meshStandardMaterial color={0xcfae80} roughness={0.6} />
          </mesh>
          <mesh position-y={1.03}>
            <boxGeometry args={[desk.x1 - desk.x0 + 0.1, 0.06, desk.z1 - desk.z0 + 0.1]} />
            <meshStandardMaterial color={0xe8dcc6} roughness={0.5} />
          </mesh>
        </group>
      )}
      {planters.map((p, i) => (
        <group key={i} position={[(p.x0 + p.x1) / 2, 0, (p.z0 + p.z1) / 2]}>
          <mesh position-y={0.3}>
            <cylinderGeometry args={[0.32, 0.26, 0.6, 16]} />
            <meshStandardMaterial color={0xa8652e} roughness={0.55} />
          </mesh>
          <mesh position-y={1.0}>
            <sphereGeometry args={[0.45, 12, 10]} />
            <meshStandardMaterial color={0x6f9a4e} roughness={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
