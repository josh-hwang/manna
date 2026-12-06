import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { CHURCH } from '../config/church'
import { usePlayer } from '../state/player'
import { toast } from '../ui/Toast'
import { findFloorPath, findRoomRoute, sampleArrows, useGuide } from './guide'

function makeChevronGeo(): THREE.ShapeGeometry {
  const s = new THREE.Shape()
  s.moveTo(0, 0.36)
  s.lineTo(0.28, -0.1)
  s.lineTo(0.14, -0.1)
  s.lineTo(0, 0.14)
  s.lineTo(-0.14, -0.1)
  s.lineTo(-0.28, -0.1)
  s.closePath()
  const g = new THREE.ShapeGeometry(s)
  // Shape xy -> 바닥 xz 평면 (로컬 +y -> +z 방향이 되도록 -π/2 회전 후 위(+y)를 보게)
  g.rotateX(-Math.PI / 2)
  return g
}

/** 현재 방 바닥 위에 길잡이 동선 화살표와 다음 문/계단 표식을 그린다 */
export default function GuideArrows() {
  const room = usePlayer((s) => s.room)
  const pos = usePlayer((s) => s.pos)
  const targetRoom = useGuide((s) => s.targetRoom)
  const targetLabel = useGuide((s) => s.targetLabel)
  const blockedSpots = useGuide((s) => s.blockedSpots)

  // 도착하면 안내 종료 및 알림
  useEffect(() => {
    if (targetRoom && room === targetRoom) {
      toast(`🎉 ${targetLabel ?? CHURCH.rooms[room].name}에 도착했어요!`)
      useGuide.getState().stopGuide()
    }
  }, [room, targetRoom, targetLabel])

  // 사용자가 크게 이동할 때만 경로 재계산 (1.8m 단위 양자화)
  const qx = Math.round(pos[0] / 1.8) * 1.8
  const qz = Math.round(pos[1] / 1.8) * 1.8

  const { arrows, doorAt } = useMemo(() => {
    if (!targetRoom || targetRoom === room) return { arrows: [], doorAt: null as [number, number] | null }
    const route = findRoomRoute(room, targetRoom, [qx, qz])
    if (route.length === 0) return { arrows: [], doorAt: null }
    const nextDoor = route[0].doorAt
    const path = findFloorPath(CHURCH.rooms[room], [qx, qz], nextDoor, { blocked: blockedSpots })
    return { arrows: sampleArrows(path, 1.5), doorAt: nextDoor }
  }, [room, targetRoom, qx, qz, blockedSpots])

  const geo = useMemo(makeChevronGeo, [])
  useEffect(() => () => geo.dispose(), [geo])

  const groupRef = useRef<THREE.Group>(null)
  const ringRef = useRef<THREE.Mesh>(null)

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (groupRef.current) {
      groupRef.current.children.forEach((child, i) => {
        const m = child as THREE.Mesh
        const mat = m.material as THREE.MeshBasicMaterial
        if (mat) mat.opacity = 0.42 + 0.52 * (0.5 + 0.5 * Math.sin(t * 5 - i * 0.65))
      })
    }
    if (ringRef.current) {
      const s = 1 + 0.16 * Math.sin(t * 4)
      ringRef.current.scale.set(s, s, 1)
    }
  })

  if (!targetRoom || targetRoom === room || arrows.length === 0) return null
  const r = CHURCH.rooms[room]

  return (
    <group>
      <group ref={groupRef}>
        {arrows.map((a, i) => {
          const y = (r.floorY?.(a.x, a.z) ?? 0) + 0.06
          // ShapeGeometry(-PI/2 on X): 로컬 -z가 뾰족한 끝 -> rotation.y = a.yaw + PI
          return (
            <mesh key={i} geometry={geo} position={[a.x, y, a.z]} rotation-y={a.yaw + Math.PI}>
              <meshBasicMaterial color={0xffb84d} transparent opacity={0.85} depthWrite={false} side={THREE.DoubleSide} />
            </mesh>
          )
        })}
      </group>
      {doorAt && (
        <mesh
          ref={ringRef}
          position={[doorAt[0], (r.floorY?.(doorAt[0], doorAt[1]) ?? 0) + 0.07, doorAt[1]]}
          rotation-x={-Math.PI / 2}
        >
          <ringGeometry args={[0.42, 0.66, 28]} />
          <meshBasicMaterial color={0xc4476e} transparent opacity={0.85} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  )
}
