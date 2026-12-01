/** 지상주차장 흰 주차선 + 동글동글 귀여운 파스텔 자동차 (사용자 요청). 좌표는 layout.ts. Outside 안에 넣는다. */
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { PALETTE as P, hex } from '../../../../palette'
import { CAR_SHAPE as C, LINE_W, PARKED_CARS, PARK_LINES } from './layout'

export default function ParkingCars() {
  const root = useMemo(() => {
    const g = new THREE.Group()
    g.name = 'parking-cars'
    const o = new THREE.Object3D()
    const color = new THREE.Color()
    const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number, set: (i: number, o: THREE.Object3D) => void, col?: (i: number) => string) => {
      const im = new THREE.InstancedMesh(geo, mat, Math.max(1, n))
      for (let i = 0; i < n; i++) {
        o.position.set(0, 0, 0)
        o.rotation.set(0, 0, 0)
        o.scale.set(1, 1, 1)
        set(i, o)
        o.updateMatrix()
        im.setMatrixAt(i, o.matrix)
        if (col) im.setColorAt(i, color.set(hex(col(i))))
      }
      im.count = n
      im.frustumCulled = false
      g.add(im)
      return im
    }

    // ===== 흰 주차선 =====
    const lineGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
    inst(lineGeo, new THREE.MeshStandardMaterial({ color: hex(P.parkLine), roughness: 0.8 }), PARK_LINES.length, (i, t) => {
      const [x0, z0, x1, z1] = PARK_LINES[i]
      t.position.set((x0 + x1) / 2, 0.025, (z0 + z1) / 2)
      t.scale.set(Math.max(LINE_W, Math.abs(x1 - x0)), 1, Math.max(LINE_W, Math.abs(z1 - z0)))
    })

    // ===== 귀여운 차: 둥근 모서리 몸통 · 동그란 유리 지붕 · 통통한 바퀴 · 동그란 눈(전조등) · 웃는 범퍼 =====
    const cars = PARKED_CARS
    const n = cars.length
    const place = (i: number, t: THREE.Object3D, lx: number, y: number, lz: number) => {
      const c = cars[i]
      t.position.set(c.x + lx * c.face, y, c.z + lz * c.face)
      t.rotation.y = c.face === 1 ? 0 : Math.PI
    }
    const paint = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.05 })
    const body = new THREE.CapsuleGeometry(C.bodyH / 2, C.l - C.bodyH, 6, 12).rotateX(Math.PI / 2)
    body.scale(C.w / C.bodyH, 1, 1)
    inst(body, paint, n, (i, t) => place(i, t, 0, C.lift + C.bodyH / 2, 0), (i) => P[cars[i].color])
    // 둥근 지붕 (몸통 색) + 유리창 띠
    const roof = new THREE.SphereGeometry(C.roofR, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2)
    inst(roof, paint, n, (i, t) => { place(i, t, 0, C.lift + C.bodyH - 0.05, -0.15); t.scale.set(0.92, 0.78, 1.1) }, (i) => P[cars[i].color])
    const glass = new THREE.MeshStandardMaterial({ color: hex(P.carGlass), roughness: 0.15, metalness: 0.3 })
    const win = new THREE.SphereGeometry(C.roofR + 0.01, 20, 6, 0, Math.PI * 2, Math.PI * 0.18, Math.PI * 0.2)
    inst(win, glass, n, (i, t) => { place(i, t, 0, C.lift + C.bodyH - 0.05, -0.15); t.scale.set(0.92, 0.78, 1.1) })
    // 통통한 바퀴 4개
    const tire = new THREE.CylinderGeometry(C.wheelR, C.wheelR, 0.3, 16).rotateZ(Math.PI / 2)
    const tireM = new THREE.MeshStandardMaterial({ color: hex(P.carTire), roughness: 0.8 })
    const hubM = new THREE.MeshStandardMaterial({ color: hex(P.white), roughness: 0.4 })
    const hub = new THREE.CylinderGeometry(C.wheelR * 0.45, C.wheelR * 0.45, 0.32, 12).rotateZ(Math.PI / 2)
    for (const [wx, wz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const lx = wx * (C.w / 2 - 0.12), lz = wz * (C.l / 2 - 0.7)
      inst(tire, tireM, n, (i, t) => place(i, t, lx, C.wheelR, lz))
      inst(hub, hubM, n, (i, t) => place(i, t, lx, C.wheelR, lz))
    }
    // 동그란 눈 (흰 전조등 + 까만 눈동자) — 차 앞(통로 쪽, +z 로컬)
    const eye = new THREE.SphereGeometry(0.2, 14, 10)
    const pupil = new THREE.SphereGeometry(0.09, 10, 8)
    const eyeM = new THREE.MeshStandardMaterial({ color: hex(P.white), roughness: 0.3, emissive: hex(P.white), emissiveIntensity: 0.15 })
    const pupilM = new THREE.MeshStandardMaterial({ color: hex(P.carTire), roughness: 0.3 })
    for (const s of [-1, 1]) {
      inst(eye, eyeM, n, (i, t) => { place(i, t, s * 0.5, C.lift + C.bodyH * 0.62, C.l / 2 - 0.12); t.scale.set(1, 1, 0.6) })
      inst(pupil, pupilM, n, (i, t) => place(i, t, s * 0.5, C.lift + C.bodyH * 0.64, C.l / 2 - 0.02))
    }
    // 웃는 범퍼 (반달)
    const smile = new THREE.TorusGeometry(0.28, 0.035, 6, 16, Math.PI).rotateZ(Math.PI)
    inst(smile, pupilM, n, (i, t) => place(i, t, 0, C.lift + C.bodyH * 0.42, C.l / 2 - 0.02))
    // 볼터치 (분홍 동그라미)
    const cheek = new THREE.CircleGeometry(0.1, 12)
    const cheekM = new THREE.MeshStandardMaterial({ color: hex(P.carPink), roughness: 0.6 })
    for (const s of [-1, 1]) inst(cheek, cheekM, n, (i, t) => place(i, t, s * 0.78, C.lift + C.bodyH * 0.45, C.l / 2 - 0.06))
    return g
  }, [])
  useEffect(() => () => root.traverse((o) => {
    const m = o as THREE.Mesh
    if (m.geometry) m.geometry.dispose()
    if (m.material) (m.material as THREE.Material).dispose()
  }), [root])
  return <primitive object={root} />
}
