/** 화평홀 옆 계단실 상호작용: 들어갈 수 없는 유치부 교실 앞 '준비 중' (사용자 요청) — 유치부 층에서만 */
import { toast } from '../../../../../ui/Toast'
import type { ActionSpot } from '../../../../Controls'
import { LEVEL, OPENINGS } from './layout'

export const KIDS_NOTICE = '유치부는 준비 중이에요'
const KO = OPENINGS.KIDS
/** 유치부 문 앞 (교실 쪽으로 다가가면 뜨는 버튼) */
export const HP_SPOTS: ActionSpot[] = [
  { x: (KO.x0 + KO.x1) / 2, z: 7.9, y: LEVEL.M, radius: 1.6, label: '유치부 (준비 중)', run: () => toast(KIDS_NOTICE) },
]
/** 문간에 바짝 다가가 들어가려 하면 (버튼을 누르지 않아도) 한 번 알려 준다 — 멀어졌다 다시 오면 또 */
let told = false
export function kidsDoorwayCheck(x: number, z: number, y: number) {
  const near = Math.abs(y - LEVEL.M) < 1.2 && x > KO.x0 - 0.2 && x < KO.x1 + 0.2 && z > 8.05
  if (near && !told) toast(KIDS_NOTICE)
  if (near) told = true
  else if (z < 7.4 || Math.abs(y - LEVEL.M) >= 1.2) told = false
}
