/**
 * 3인칭 추적 카메라 목표점 — 레퍼런스 sarang_hall.html loop():
 * cx = px + sin(yaw)·d·cos(pitch), cz = pz + cos(yaw)·d·cos(pitch), cy = 1.4 + sin(pitch)·d.
 * yaw 0 이면 카메라가 내 뒤(+z)에서 -z(강단·앞문)를 본다. 방별 클램프는 따로 (constrainCamera).
 */
export const CAM_DIST = 5.6

export function followCamera(px: number, pz: number, yaw: number, pitch: number, dist = CAM_DIST) {
  const cp = Math.cos(pitch)
  return {
    x: px + Math.sin(yaw) * dist * cp,
    y: 1.4 + Math.sin(pitch) * dist,
    z: pz + Math.cos(yaw) * dist * cp,
  }
}

/** 방에 들어올 때 카메라 yaw: 내가 보는 방향(facing)의 등 뒤. facing π(북쪽)이면 0 */
export function arrivalYaw(facing: number): number {
  return facing - Math.PI
}
