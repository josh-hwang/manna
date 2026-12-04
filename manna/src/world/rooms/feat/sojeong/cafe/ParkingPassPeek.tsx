/**
 * 원형커피숍 남쪽 '지상주차장' 유리문 너머로 보이는 앞 통로 (소정 작업, 사용자 요청: 투명문으로 복도가 보이게).
 * 실제 통로 방(cafepass)과 같은 결: 화강암 바닥 · 크림 벽 · 화강암 걸레받이 · 천장 매입등 · 오른쪽 자판기 · 끝에 밝은 바깥 유리문.
 * 커피숍 좌표: 문은 방위 180(+z), 벽 반지름 FLOOR_R 바로 바깥부터 남쪽으로.
 */
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { PALETTE as P, hex } from '../../../../palette'
import { FLOOR_R } from '../../../cafe/layout'

/** 천장 h 는 유리문 위 벽(2.62) 밑으로 — 통로 천장 끝선이 문 위 간판에 겹쳐 보이지 않게 (사용자 요청) */
export const PASS_PEEK = { w: 3.2, len: 9, h: 2.58 }

export default function ParkingPassPeek() {
  const root = useMemo(() => {
    const g = new THREE.Group()
    g.name = 'cafe-pass-peek'
    const { w, len, h } = PASS_PEEK
    // 벽·천장은 커피숍 둥근 벽 바로 뒤부터 (앞으로 튀어나오면 문 둘레·간판에 선이 보인다), 바닥만 문턱 밑까지
    const z0 = FLOOR_R + 0.02, z1 = FLOOR_R + len, cz = (z0 + z1) / 2
    const fz0 = FLOOR_R - 0.3, fcz = (fz0 + z1) / 2
    const M = (c: string, o?: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ color: hex(c), roughness: 0.7, ...o })
    const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, ry = 0) => {
      const o = new THREE.Mesh(geo, m)
      o.position.set(x, y, z)
      o.rotation.y = ry
      g.add(o)
      return o
    }
    const lit = (c: string, k: number) => M(c, { emissive: hex(c), emissiveIntensity: k })
    // 바닥 (반질한 화강암) · 천장 · 양옆 벽 · 걸레받이
    add(new THREE.PlaneGeometry(w, z1 - fz0).rotateX(-Math.PI / 2), M(P.graniteLight, { roughness: 0.3 }), 0, 0.004, fcz)
    add(new THREE.PlaneGeometry(w, z1 - z0).rotateX(Math.PI / 2), lit(P.white, 0.25), 0, h, cz)
    for (const s of [-1, 1]) {
      add(new THREE.PlaneGeometry(z1 - z0, h), lit(P.cream, 0.3), s * w / 2, h / 2, cz, -s * Math.PI / 2)
      add(new THREE.BoxGeometry(0.04, 0.14, z1 - z0), M(P.granite), s * (w / 2 - 0.02), 0.07, cz)
    }
    // 천장 매입등
    for (let z = z0 + 1.5; z < z1 - 0.5; z += 2.2) add(new THREE.PlaneGeometry(1.0, 0.5).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: hex(P.white) }), 0, h - 0.01, z)
    // 오른쪽(서) 벽 자판기 두 대
    for (const [i, z] of [[0, FLOOR_R + 3.6], [1, FLOOR_R + 4.6]] as const) {
      add(new THREE.BoxGeometry(0.75, 1.85, 0.9), M(P.white, { roughness: 0.5 }), -w / 2 + 0.4, 0.925, z)
      add(new THREE.PlaneGeometry(0.75, 1.0), lit(i ? P.carSky : P.lockerYellow, 0.6), -w / 2 + 0.79, 1.2, z, Math.PI / 2)
    }
    // 끝: 밝은 바깥이 보이는 유리 양문 (청동 틀)
    add(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: hex(P.skyHorizon) }), 0, h / 2, z1 + 0.02, Math.PI)
    const frame = M(P.bronze, { metalness: 0.5, roughness: 0.4 })
    for (const x of [-w / 2 + 0.05, 0, w / 2 - 0.05]) add(new THREE.BoxGeometry(0.08, h, 0.08), frame, x, h / 2, z1)
    add(new THREE.BoxGeometry(w, 0.1, 0.08), frame, 0, h - 0.4, z1)
    return g
  }, [])
  useEffect(() => () => root.traverse((o) => {
    const m = o as THREE.Mesh
    if (m.geometry) m.geometry.dispose()
    if (m.material) (m.material as THREE.Material).dispose()
  }), [root])
  return <primitive object={root} />
}
