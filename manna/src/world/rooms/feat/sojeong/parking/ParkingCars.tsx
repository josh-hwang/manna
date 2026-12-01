/** 지상주차장 흰 주차선 + 각진 파스텔 자동차 (사용자 요청, 표정 없음). 좌표는 layout.ts. Outside 안에 넣는다. */
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { PALETTE as P, hex } from '../../../../palette'
import { CAR_SHAPE as C, LINE_W, PARKED_CARS, PARK_LINES, SHUTTLE as B, SHUTTLES } from './layout'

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

    // ===== 각진 차 (사용자 요청: 각진 모양 · 표정 없음): 네모 몸통 · 네모 유리 지붕 · 바퀴 · 네모 전조등 · 미등 =====
    const cars = PARKED_CARS
    const n = cars.length
    const place = (i: number, t: THREE.Object3D, lx: number, y: number, lz: number) => {
      const c = cars[i]
      t.position.set(c.x + lx * c.face, y, c.z + lz * c.face)
      t.rotation.y = c.face === 1 ? 0 : Math.PI
    }
    const paint = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.1 })
    const colorOf = (i: number) => P[cars[i].color]
    // 몸통 (아래 네모) + 지붕 (위 네모, 조금 뒤로)
    inst(new THREE.BoxGeometry(C.w, C.bodyH, C.l), paint, n, (i, t) => place(i, t, 0, C.lift + C.bodyH / 2, 0), colorOf)
    const cabinH = 0.62, cabinL = C.l * 0.52
    inst(new THREE.BoxGeometry(C.w - 0.12, 0.06, cabinL), paint, n, (i, t) => place(i, t, 0, C.lift + C.bodyH + cabinH, -0.2), colorOf)
    // 유리 (지붕 아래 네모 유리 통)
    const glass = new THREE.MeshStandardMaterial({ color: hex(P.carGlass), roughness: 0.15, metalness: 0.3 })
    inst(new THREE.BoxGeometry(C.w - 0.16, cabinH, cabinL - 0.04), glass, n, (i, t) => place(i, t, 0, C.lift + C.bodyH + cabinH / 2, -0.2))
    // 바퀴 4개
    const tire = new THREE.CylinderGeometry(C.wheelR, C.wheelR, 0.3, 16).rotateZ(Math.PI / 2)
    const tireM = new THREE.MeshStandardMaterial({ color: hex(P.carTire), roughness: 0.8 })
    const hubM = new THREE.MeshStandardMaterial({ color: hex(P.carSilver), roughness: 0.4, metalness: 0.4 })
    const hub = new THREE.CylinderGeometry(C.wheelR * 0.5, C.wheelR * 0.5, 0.32, 12).rotateZ(Math.PI / 2)
    for (const [wx, wz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const lx = wx * (C.w / 2 - 0.1), lz = wz * (C.l / 2 - 0.7)
      inst(tire, tireM, n, (i, t) => place(i, t, lx, C.wheelR, lz))
      inst(hub, hubM, n, (i, t) => place(i, t, lx, C.wheelR, lz))
    }
    // 네모 전조등 (앞, 통로 쪽) · 빨간 미등 (뒤) · 앞뒤 범퍼
    const light = new THREE.BoxGeometry(0.36, 0.14, 0.04)
    const headM = new THREE.MeshStandardMaterial({ color: hex(P.white), roughness: 0.3, emissive: hex(P.white), emissiveIntensity: 0.2 })
    const tailM = new THREE.MeshStandardMaterial({ color: hex(P.carRed), roughness: 0.4 })
    for (const s of [-1, 1]) {
      inst(light, headM, n, (i, t) => place(i, t, s * (C.w / 2 - 0.3), C.lift + C.bodyH * 0.7, C.l / 2 + 0.01))
      inst(light, tailM, n, (i, t) => place(i, t, s * (C.w / 2 - 0.3), C.lift + C.bodyH * 0.7, -C.l / 2 - 0.01))
    }
    const bumper = new THREE.BoxGeometry(C.w + 0.02, 0.16, 0.12)
    for (const s of [-1, 1]) inst(bumper, tireM, n, (i, t) => place(i, t, 0, C.lift + 0.1, s * (C.l / 2 + 0.02)))

    // ===== 노란 셔틀버스 2대 (사용자 요청): 각진 노란 몸통 · 긴 창 띠 · 검은 바퀴 · 앞 유리 · 옆 '셔틀버스' 글씨 =====
    {
      const yellow = new THREE.MeshStandardMaterial({ color: hex(P.busYellow), roughness: 0.45, metalness: 0.1 })
      const glassB = new THREE.MeshStandardMaterial({ color: hex(P.carGlass), roughness: 0.15, metalness: 0.3 })
      const c = document.createElement('canvas')
      c.width = 512
      c.height = 96
      const g2 = c.getContext('2d')!
      g2.fillStyle = P.busYellow
      g2.fillRect(0, 0, 512, 96)
      g2.fillStyle = P.dark
      g2.font = '700 60px sans-serif'
      g2.textAlign = 'center'
      g2.textBaseline = 'middle'
      g2.fillText('셔틀버스', 256, 50)
      const word = new THREE.CanvasTexture(c)
      word.colorSpace = THREE.SRGBColorSpace
      const wordM = new THREE.MeshBasicMaterial({ map: word })
      const m = SHUTTLES.length
      const at = (i: number, t: THREE.Object3D, lx: number, y: number, lz: number) => {
        const [x, z] = SHUTTLES[i]
        t.position.set(x + lx, y, z + lz)
      }
      inst(new THREE.BoxGeometry(B.l, B.h, B.w), yellow, m, (i, t) => at(i, t, 0, B.lift + B.h / 2, 0))
      // 옆 창 띠 (양쪽) · 앞 유리 (동쪽 끝)
      for (const s of [-1, 1]) inst(new THREE.BoxGeometry(B.l - 1.6, 0.85, 0.04), glassB, m, (i, t) => at(i, t, -0.3, B.lift + B.h - 0.75, s * (B.w / 2 + 0.01)))
      inst(new THREE.BoxGeometry(0.04, 1.1, B.w - 0.3), glassB, m, (i, t) => at(i, t, B.l / 2 + 0.01, B.lift + B.h - 0.85, 0))
      // 옆 '셔틀버스' 글씨 (주차장 쪽 남쪽 면)
      for (let i = 0; i < m; i++) {
        const w = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.48), wordM)
        const [x, z] = SHUTTLES[i]
        w.position.set(x - 0.6, B.lift + 0.95, z + B.w / 2 + 0.02)
        g.add(w)
      }
      // 바퀴 · 범퍼 · 전조등
      const bt = new THREE.CylinderGeometry(B.wheelR, B.wheelR, 0.36, 18).rotateX(Math.PI / 2)
      for (const [lx, s] of [[-B.l / 2 + 1.2, -1], [-B.l / 2 + 1.2, 1], [B.l / 2 - 1.4, -1], [B.l / 2 - 1.4, 1]] as const)
        inst(bt, tireM, m, (i, t) => at(i, t, lx, B.wheelR, s * (B.w / 2 - 0.12)))
      inst(new THREE.BoxGeometry(0.16, 0.22, B.w + 0.04), tireM, m, (i, t) => at(i, t, B.l / 2 + 0.03, B.lift + 0.12, 0))
      for (const s of [-1, 1]) inst(new THREE.BoxGeometry(0.04, 0.18, 0.38), headM, m, (i, t) => at(i, t, B.l / 2 + 0.02, B.lift + 0.55, s * (B.w / 2 - 0.35)))
    }
    return g
  }, [])
  useEffect(() => () => root.traverse((o) => {
    const m = o as THREE.Mesh
    if (m.geometry) m.geometry.dispose()
    if (m.material) (m.material as THREE.Material).dispose()
  }), [root])
  return <primitive object={root} />
}
