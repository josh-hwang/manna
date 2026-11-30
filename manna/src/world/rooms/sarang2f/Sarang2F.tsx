/**
 * 사랑홀 2층 — 사랑홀(본당) 전체를 발코니 높이만큼 내려 놓고, 뒤·옆 발코니 위를 걷는다.
 * 조명·군중·스크린·시계는 SarangHall 그대로 (같은 공간). 뒤 벽 출입문 2개 → 2F 사랑홀 로비.
 */
import SarangHall from '../sarang/SarangHall'
import { Door } from '../Lobby'
import { CROSS, SIDE_EXIT } from '../sarang/balcony'
import { BALCONY_FLOOR_Y } from './layout'

export default function Sarang2F() {
  return (
    <group>
      <group position={[0, -BALCONY_FLOOR_Y, 0]}>
        <SarangHall />
      </group>
      {/* 2층 가로 통로 양끝 옆벽 출입구 계단 아래 문 → 2층 로비 */}
      <group position-y={CROSS.y - SIDE_EXIT.steps * SIDE_EXIT.rise}>
        {[-1, 1].map((s) => (
          <Door key={s} position={[s * (SIDE_EXIT.x1 - 0.01), SIDE_EXIT.z]} ry={(-s * Math.PI) / 2} kind="gold" label="2층 로비" />
        ))}
      </group>
    </group>
  )
}
