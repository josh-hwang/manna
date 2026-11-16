import { CHURCH } from '../../../config/church'
import { BaseLights } from '../Lobby'

/** 임시 원형커피숍: 둥근 바닥 + 조명 (Task 3이 다시 짓는다) */
export default function Cafe() {
  const { floor } = CHURCH.rooms.cafe
  return (
    <group>
      <BaseLights />
      <mesh rotation-x={-Math.PI / 2} position={[floor.x, 0, floor.z]}>
        <circleGeometry args={[floor.w / 2, 64]} />
        <meshStandardMaterial color={0xddd5c8} roughness={0.8} />
      </mesh>
    </group>
  )
}
