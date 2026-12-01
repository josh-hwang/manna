/**
 * B1 화평홀·기쁨홀 로비 Information 데스크 안내 직원 (소정 작업).
 * 데스크 뒤 의자에 한 사람이 앉아 있고, 내가 데스크 앞을 지나갈 때마다 "환영합니다~" 를 띄운다.
 * 순수 데이터·판단만 (three·React 없이 테스트).
 */
import { DESK, HALF_D } from '../../foyer/layout'

/** 직원이 앉는 자리: 데스크 뒤(남쪽)와 뒤 수납장 사이, 데스크 서쪽(유리 양문으로 들어와 복도를 볼 때 보이는 쪽) 모니터 옆. 데스크 앞(북쪽)을 본다 */
export const GREETER = {
  x: DESK.x0 + 1.7,
  z: (DESK.z1 + HALF_D - 0.5) / 2,
  /** 아바타 방향: 0 = +z(남), π = -z(북 = 데스크 앞) */
  facing: Math.PI,
}

/** 인사하는 기준점: 데스크 앞 가운데 (사람이 지나가는 복도 쪽) */
export const GREET_POINT: [number, number] = [(DESK.x0 + DESK.x1) / 2, DESK.z0 - 1]
/** 이 거리 안으로 들어오면 인사 / 이 거리 밖으로 나가야 다음에 다시 인사 (그 사이에서 왔다갔다해도 한 번만) */
export const GREET_NEAR = 4
export const GREET_FAR = 5.5
/** 말풍선이 떠 있는 시간 (초) */
export const GREET_SHOW_S = 3.5
export const GREET_TEXT = '환영합니다~'

/**
 * 한 걸음마다 부른다: 지금 가까이 있다고 본 상태(near)와 기준점까지 거리로 다음 상태와 '지금 인사할지'를 돌려준다.
 * 멀리 있다가 GREET_NEAR 안으로 들어오는 순간 한 번 인사하고, GREET_FAR 밖으로 나가면 다시 인사할 준비가 된다.
 */
export function greetStep(near: boolean, dist: number): { near: boolean; greet: boolean } {
  if (!near && dist <= GREET_NEAR) return { near: true, greet: true }
  if (near && dist > GREET_FAR) return { near: false, greet: false }
  return { near, greet: false }
}

export const distToGreet = (x: number, z: number) => Math.hypot(x - GREET_POINT[0], z - GREET_POINT[1])
