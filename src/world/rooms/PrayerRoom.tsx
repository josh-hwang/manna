import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import type * as THREE from 'three'
import { CHURCH } from '../../config/church'
import { BaseLights, Door, Shell } from './Lobby'
import { woodFloor } from './tex'
import { CUSHIONS_X, KNEEL_Z } from '../seats'

const HEIGHT = 3.4
/** 방석 줄 가운데 (상호작용 지점 기준). 실제 무릎 꿇는 방석은 사람마다 seatFor()로 정해진다 */
export const KNEEL_SPOT: [number, number] = [0, KNEEL_Z]

/** 촛불: 작은 초 + 불꽃 + 흔들리는 포인트 라이트 */
function Candles({ spots }: { spots: [number, number, number][] }) {
  const lights = useRef<(THREE.PointLight | null)[]>([])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    lights.current.forEach((l, i) => {
      if (l) l.intensity = 0.9 + Math.sin(t * 9 + i * 2.1) * 0.08 + Math.sin(t * 23 + i) * 0.05
    })
  })
  return (
    <>
      {spots.map(([x, y, z], i) => (
        <group key={i} position={[x, y, z]}>
          <mesh position-y={0.12}>
            <cylinderGeometry args={[0.05, 0.05, 0.24, 10]} />
            <meshStandardMaterial color={0xf6f0e2} roughness={0.6} />
          </mesh>
          <mesh position-y={0.28} scale={[1, 1.8, 1]}>
            <sphereGeometry args={[0.03, 8, 6]} />
            <meshBasicMaterial color={0xffc56b} />
          </mesh>
          {i % 2 === 0 && (
            <pointLight ref={(l) => (lights.current[i] = l)} args={[0xffb35c, 0.9, 7, 1.6]} position-y={0.35} />
          )}
        </group>
      ))}
    </>
  )
}

/** 기도실: 작은 방, 촛불 포인트 라이트, 무릎 꿇는 방석 */
export default function PrayerRoom() {
  const room = CHURCH.rooms.prayer
  const floorTex = useMemo(() => woodFloor(['#8b6a45', '#7d5f3d', '#94724b'], [3, 3]), [])
  useEffect(() => () => floorTex.dispose(), [floorTex])
  const { floor } = room
  const altar = room.obstacles![0]
  const ax = (altar.x0 + altar.x1) / 2, az = (altar.z0 + altar.z1) / 2, aw = altar.x1 - altar.x0, ad = altar.z1 - altar.z0
  const top = 0.9
  return (
    <group>
      <BaseLights hemi={0.3} amb={0.1} keyLight={0.15} />
      <Shell floor={floor} height={HEIGHT} wall={0xb9a589} base={0x7a5f45} ceiling={0x5a4a3c} floorTex={floorTex} />
      <Door position={[floor.x - floor.w / 2, 0]} ry={Math.PI / 2} kind="wood" label="로비" />
      {/* 제단 + 흰 덮개 */}
      <mesh position={[ax, top / 2, az]}>
        <boxGeometry args={[aw, top, ad]} />
        <meshStandardMaterial color={0x5b3a1e} roughness={0.55} />
      </mesh>
      <mesh position={[ax, top + 0.01, az]}>
        <boxGeometry args={[aw + 0.06, 0.02, ad + 0.06]} />
        <meshStandardMaterial color={0xf3efe8} roughness={0.8} />
      </mesh>
      <mesh position={[ax, top - 0.25, az + ad / 2 + 0.031]}>
        <planeGeometry args={[0.5, 0.5]} />
        <meshStandardMaterial color={0xf3efe8} roughness={0.8} />
      </mesh>
      {/* 벽 십자가 */}
      <group position={[0, 0, floor.z - floor.d / 2 + 0.06]}>
        <mesh position-y={2.1}>
          <boxGeometry args={[0.16, 1.3, 0.08]} />
          <meshStandardMaterial color={0x8a5a2e} roughness={0.5} />
        </mesh>
        <mesh position-y={2.35}>
          <boxGeometry args={[0.8, 0.16, 0.08]} />
          <meshStandardMaterial color={0x8a5a2e} roughness={0.5} />
        </mesh>
      </group>
      <Candles spots={[[-1.0, top + 0.02, az], [-0.6, top + 0.02, az + 0.1], [0.6, top + 0.02, az + 0.1], [1.0, top + 0.02, az]]} />
      {/* 방석 */}
      {CUSHIONS_X.map((x) => (
        <mesh key={x} position={[x, 0.06, KNEEL_SPOT[1]]}>
          <boxGeometry args={[0.7, 0.12, 0.55]} />
          <meshStandardMaterial color={0x7a2a35} roughness={0.9} />
        </mesh>
      ))}
    </group>
  )
}
