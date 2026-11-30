/**
 * 카메라 계산 유틸:
 * - 3인칭 추적 카메라: followCamera()
 * - 1인칭 눈높이 시점: firstPersonCamera()
 * - 시선 방향(gazeYaw) → 약도 회전 각도: gazeHeadingDeg(), mapRotationDeg()
 * yaw 0 이면 카메라가 북쪽(-z)을 본다.
 */
import type { Pose } from '../state/player'

export const CAM_DIST = 5.6
export const FIRST_CAM_DIST = 1.85
const HEAD_CAM_OFFSET: Record<Pose, number> = { stand: 2.22, sit: 1.94, kneel: 1.82 }

export function followCamera(px: number, pz: number, yaw: number, pitch: number, dist = CAM_DIST) {
  const cp = Math.cos(pitch)
  return {
    x: px + Math.sin(yaw) * dist * cp,
    y: 1.4 + Math.sin(pitch) * dist,
    z: pz + Math.cos(yaw) * dist * cp,
  }
}

/** 1인칭(근접 뒷통수) 시점: 캐릭터 뒷통수·어깨가 화면 하단에 보이고 정면을 바라본다 (yaw=0 -> 북쪽 -z) */
export function firstPersonCamera(
  px: number,
  py: number,
  pz: number,
  yaw: number,
  pitch: number,
  pose: Pose = 'stand',
) {
  const baseY = py + HEAD_CAM_OFFSET[pose]
  const cp = Math.cos(pitch)
  const lookDist = 6
  return {
    position: {
      x: px + Math.sin(yaw) * FIRST_CAM_DIST * cp,
      y: baseY + Math.sin(pitch) * FIRST_CAM_DIST,
      z: pz + Math.cos(yaw) * FIRST_CAM_DIST * cp,
    },
    lookAt: {
      x: px - Math.sin(yaw) * lookDist * cp,
      y: baseY - 0.45 - Math.sin(pitch) * lookDist,
      z: pz - Math.cos(yaw) * lookDist * cp,
    },
  }
}

/** 방에 들어올 때 카메라 yaw: 내가 보는 방향(facing)의 등 뒤. facing π(북쪽)이면 0 */
export function arrivalYaw(facing: number): number {
  return facing - Math.PI
}

/** 카메라 yaw(라디안) → SVG 시계 방향 시선 각도(도, 0=북/위, 90=동/오른쪽) */
export function gazeHeadingDeg(yaw: number): number {
  return (-yaw * 180) / Math.PI
}

/** 시선이 항상 약도 위(12시)를 향하도록 약도 전체를 돌릴 각도(도) */
export function mapRotationDeg(yaw: number): number {
  return (yaw * 180) / Math.PI
}
