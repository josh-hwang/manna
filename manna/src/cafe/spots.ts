/** 원형커피숍 상호작용 지점: 카운터 '커피 받기' + 둘레 문 '준비 중'(열린 문 빼고) + 가운데 단 일반 테이블 '자리에 앉기'. QT·양육 spot 은 따로. */
import { usePeers } from '../net/presence'
import { usePlayer } from '../state/player'
import { toast } from '../ui/Toast'
import type { ActionSpot } from '../world/Controls'
import { CAFE_GUEST_SEATS } from '../world/rooms/cafe/cafePeople'
import { CAFE_TABLES, COUNTER_SPOT, HALL_DOORS, OPEN_HALL_DOORS } from '../world/rooms/cafe/layout'
import { useCoffeeMenu } from './CoffeeMenu'

/** 이 거리 안에 다른 사람이 앉아 있으면 그 의자는 찬 것으로 본다 */
const TAKEN_R = 0.3

/** 의자들 중 비어 있고 from 에서 가장 가까운 자리 (모두 차면 가장 가까운 자리) */
export function freeSeatFor(
  seats: [number, number][],
  occupied: [number, number][],
  from: [number, number],
): [number, number] {
  const d = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1])
  const byNear = [...seats].sort((a, b) => d(a, from) - d(b, from))
  return byNear.find((s) => !occupied.some((o) => d(o, s) < TAKEN_R)) ?? byNear[0]
}

export const CAFE_SPOTS: ActionSpot[] = [
  { x: COUNTER_SPOT.x, z: COUNTER_SPOT.z, label: '커피 받기', run: () => useCoffeeMenu.getState().show() },
  // 열린 문(지상주차장 → 통로)은 걸어 들어가므로 '준비 중' 아님
  ...HALL_DOORS.filter((d) => !OPEN_HALL_DOORS.includes(d.name)).map((d): ActionSpot => ({
    x: d.x,
    z: d.z,
    label: `${d.name} (준비 중)`,
    run: () => toast(`${d.name}은(는) 준비 중이에요`),
  })),
  ...CAFE_TABLES.map((t): ActionSpot => ({
    x: t.x,
    z: t.z,
    radius: 1.8,
    label: '자리에 앉기',
    run() {
      const occupied: [number, number][] = [
        ...CAFE_GUEST_SEATS,
        ...Object.values(usePeers.getState().peers)
          .filter((p) => p.pose === 'sit')
          .map((p): [number, number] => [p.pos[0], p.pos[1]]),
      ]
      const seat = freeSeatFor(t.seats, occupied, usePlayer.getState().pos)
      // facing 0 = +z 를 봄 → 의자에서 테이블 쪽
      usePlayer.setState({ pos: seat, facing: Math.atan2(t.x - seat[0], t.z - seat[1]) })
      usePlayer.getState().sit()
    },
  })),
]
