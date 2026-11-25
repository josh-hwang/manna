/**
 * 사랑홀 2층 — 사랑홀(본당) 전체를 발코니 높이만큼 내려 놓고, 뒤·옆 발코니 위를 걷는다.
 * 조명·군중·스크린·시계는 SarangHall 그대로 (같은 공간). 뒤 벽 출입문 2개 → 2F 사랑홀 로비.
 */
import SarangHall from '../sarang/SarangHall'
import { Door } from '../Lobby'
import { BALCONY_FLOOR_Y, DOOR_N, DOOR_S } from './layout'

export default function Sarang2F() {
  return (
    <group>
      <group position={[0, -BALCONY_FLOOR_Y, 0]}>
        <SarangHall />
      </group>
      {[DOOR_N, DOOR_S].map(([x]) => (
        <Door key={x} position={[x, 31.85]} ry={Math.PI} kind="gold" label="2층 로비" />
      ))}
    </group>
  )
}
