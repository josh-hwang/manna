import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { CHURCH, isWalkable } from '../config/church'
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
  const posY = usePlayer((s) => s.posY)
  const arrivalY = usePlayer((s) => s.arrivalY)
  const targetRoom = useGuide((s) => s.targetRoom)
  const targetLabel = useGuide((s) => s.targetLabel)
  const blockedSpots = useGuide((s) => s.blockedSpots)
  const avoidRadius = useGuide((s) => s.avoidRadius)

  // 도착하면 안내 종료 및 알림
  useEffect(() => {
    if (targetRoom && room === targetRoom) {
      toast(`🎉 ${targetLabel ?? CHURCH.rooms[room].name}에 도착했어요!`)
      useGuide.getState().stopGuide()
    }
  }, [room, targetRoom, targetLabel])

  // 우회 중에는 정밀하게(0.3m), 평소에는 적당한 간격(0.9m)으로 재계산한다
  const stepQ = blockedSpots.length > 0 ? 0.3 : 0.9
  const qx = Math.round(pos[0] / stepQ) * stepQ
  const qz = Math.round(pos[1] / stepQ) * stepQ
  const curRoom = CHURCH.rooms[room]
  const rawY = curRoom.floorY?.(pos[0], pos[1], posY ?? arrivalY ?? undefined) ?? posY ?? arrivalY ?? 0
  const qy = Math.round(rawY / 0.5) * 0.5

  const { arrows, doorAt, doorY } = useMemo(() => {
    if (!targetRoom || targetRoom === room) {
      return { arrows: [] as { x: number; z: number; y: number; yaw: number }[], doorAt: null as [number, number] | null, doorY: 0 }
    }
    const r = CHURCH.rooms[room]
    const startPt: [number, number] =
      r.id === 'hpstair' || r.id === 'sarangstair' || isWalkable(r, qx, qz) ? [qx, qz] : [pos[0], pos[1]]
    const route = findRoomRoute(room, targetRoom, startPt, qy)
    if (route.length === 0) return { arrows: [], doorAt: null, doorY: 0 }
    const nextDoor = route[0].doorAt
    const path = findFloorPath(r, startPt, nextDoor, {
      blocked: blockedSpots,
      avoidRadius,
      startY: qy,
      goalY: route[0].doorY,
    })
    let ay = qy
    const placed = sampleArrows(path, 1.5).map((a) => {
      ay = r.floorY?.(a.x, a.z, ay) ?? 0
      return { ...a, y: ay }
    })
    const ringY = route[0].doorY ?? r.floorY?.(nextDoor[0], nextDoor[1], ay) ?? 0
    return { arrows: placed, doorAt: nextDoor, doorY: ringY }
  }, [room, targetRoom, qx, qz, qy, pos, blockedSpots, avoidRadius])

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

  return (
    <group>
      <group ref={groupRef}>
        {arrows.map((a, i) => (
          // ShapeGeometry(-PI/2 on X): 로컬 -z가 뾰족한 끝 -> rotation.y = a.yaw + PI
          <mesh key={i} geometry={geo} position={[a.x, a.y + 0.06, a.z]} rotation-y={a.yaw + Math.PI}>
            <meshBasicMaterial color={0xffb84d} transparent opacity={0.85} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>
      {doorAt && (
        <mesh
          ref={ringRef}
          position={[doorAt[0], doorY + 0.07, doorAt[1]]}
          rotation-x={-Math.PI / 2}
        >
          <ringGeometry args={[0.42, 0.66, 28]} />
          <meshBasicMaterial color={0xc4476e} transparent opacity={0.85} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  )
}
