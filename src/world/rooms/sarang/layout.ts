/**
 * 사랑홀 배치 데이터 — docs/reference/sarang_hall.html 좌표계 그대로
 * (x 좌(-)↔우(+), z 강단(-)↔뒤(+), 바닥 y=0).
 * 순수 데이터라 three 없이 테스트한다.
 */
import type { Box } from '../../../config/church'

/** 뒤 발코니 하부 천장 높이 */
export const BAL = 5.4
/** 뒤 발코니 앞선(아치) z */
export const zf = (x: number) => 40 - Math.sqrt(Math.max(0, 784 - x * x))
/** 레퍼런스 underBalcony(): 측면 발코니(|x|>19.2) 또는 뒤 발코니 아래 */
export const underBalcony = (x: number, z: number) => Math.abs(x) > 19.2 || z > zf(x) - 0.2

/** 장의자 줄 z (가로 통로 12.6~14.4 제외) */
export const PEW_ROWS: number[] = []
for (let z = 2.6; z < 30.8; z += 1.05) if (!(z > 12.6 && z < 14.4)) PEW_ROWS.push(z)
/** 장의자 섹션 [x0, x1]: 가운데 둘 + 양옆 둘 */
export const PEW_SECTIONS: [number, number][] = [[-8, -1], [1, 8], [-18.6, -10], [10, 18.6]]
/** 장의자 한 줄 [x0, x1, z] — 앞쪽 양옆 줄은 계단 때문에 ±15.2까지 */
export const PEWS: [number, number, number][] = PEW_ROWS.flatMap((z) =>
  PEW_SECTIONS.map(([a, b]): [number, number, number] => {
    let x0 = a, x1 = b
    if (Math.abs(a) > 9 && z < 9.8) {
      if (a < 0) x0 = -15.2
      else x1 = 15.2
    }
    return [x0, x1, z]
  }),
)
/** 실제 접속자가 앉도록 비워 두는 가운데 앞쪽 2줄 */
export const isReservedPew = (x0: number, z: number) => Math.abs(x0) < 9 && z < PEW_ROWS[2] - 0.01

/** 기둥 (반지름 .62) */
export const PILLARS: [number, number][] = [
  [-14, 18], [-6, 17], [6, 17], [14, 18], [-14, 27], [-6, 27], [6, 27], [14, 27],
  [-21.5, 4], [21.5, 4], [-21.5, 16], [21.5, 16],
]
export const PILLAR_R = 0.62

/** 흰 사선 계단 x (강단 옆 → 측면 발코니) */
export const STAIR_X = 16.6

const box = (x0: number, x1: number, z0: number, z1: number): Box => ({ x0, x1, z0, z1 })

/**
 * 레퍼런스 block() 들 + 강단. 강단(높이 1.1)은 2D 이동에서 올라갈 수 없으므로
 * groundAt()의 강단 영역(z<-1.5, |x|<18)과 가운데 계단(z -1.5~0, |x|<3)을 막는다.
 */
export const SARANG_OBSTACLES: Box[] = [
  box(-18, 18, -14, -1.5), // 강단
  box(-3, 3, -1.5, 0), // 강단 가운데 계단
  // 흰 사선 계단
  ...[-1, 1].map((s) => box(s * STAIR_X - 1.4, s * STAIR_X + 1.4, -1.6, 8.6)),
  // 기둥
  ...PILLARS.map(([x, z]) => box(x - PILLAR_R, x + PILLAR_R, z - PILLAR_R, z + PILLAR_R)),
  // 장의자 섹션
  ...PEW_SECTIONS.flatMap(([a, b]) => {
    const front =
      Math.abs(a) > 9
        ? (() => {
            const xin = a < 0 ? -15.2 : 15.2
            return [box(a < 0 ? xin : a, a < 0 ? b : xin, 2.2, 9.9), box(a, b, 9.9, 12.9)]
          })()
        : [box(a, b, 2.2, 12.9)]
    return [...front, box(a, b, 14.3, 31)]
  }),
  // 측면 통로 놋쇠 난간
  box(-19.35, -19.0, 14.3, 30.6),
  box(19.0, 19.35, 14.3, 30.6),
]

/** 레퍼런스 SPOTS '자리에 앉아 예배드리기' */
export const SEAT_SPOT = { x: 0, z: 13.5 }
/** 레퍼런스 sitDown(): 앉는 자리 (px,pz) */
export const SEAT_POS: [number, number] = [-0.4, 10.5]

/** 레퍼런스 makeScreen 4개 [w, h, x, y, z] — 첫째가 Task 7 영상 자리 */
export const SCREENS: [number, number, number, number, number][] = [
  [7.2, 4.2, -13.2, 6.8, -12.4],
  [6.4, 3.6, 13.4, 6.6, -12.4],
  [2.4, 1.4, -17.6, 2.9, -0.4],
  [1.6, 0.9, 16.5, 2.6, 0.2],
]
export const SCREEN_ANCHOR: { position: [number, number, number]; width: number; height: number } = {
  position: [SCREENS[0][2], SCREENS[0][3], SCREENS[0][4]],
  width: SCREENS[0][0],
  height: SCREENS[0][1],
}

/** 큰 왼쪽 스크린 아래 강단 앞 통로: '설교 선택' 지점 (Task 7) */
export const SCREEN_SPOT = { x: -12, z: 0.8 }

/** 레퍼런스 seat 카메라: 자리 (px,pz) → camT(px,1.75,pz+.1), seatLook 0일 때 look = (+0, +7, -20) */
export function seatedCameraAt(px: number, pz: number): { position: [number, number, number]; lookAt: [number, number, number] } {
  return { position: [px, 1.75, Math.round((pz + 0.1) * 1e6) / 1e6], lookAt: [px, 8.75, Math.round((pz - 19.9) * 1e6) / 1e6] }
}
export const SEATED_CAMERA = seatedCameraAt(SEAT_POS[0], SEAT_POS[1])

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
/** 레퍼런스 loop()의 카메라 클램프: 벽 안쪽, 발코니 아래면 BAL-.35, 아니면 15 */
export function constrainSarangCamera(cam: { x: number; y: number; z: number }, px: number, pz: number) {
  cam.x = clamp(cam.x, -23.4, 23.4)
  cam.z = clamp(cam.z, -13.4, 31.6)
  cam.y = clamp(cam.y, 0.8, underBalcony(cam.x, cam.z) || underBalcony(px, pz) ? BAL - 0.35 : 15)
}
