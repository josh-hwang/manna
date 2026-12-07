/** B2주차장 건축 + 컴포넌트 */
import * as THREE from 'three'
import { useEffect, useMemo } from 'react'
import { PALETTE as P, hex } from '../../palette'
import { makeB2Textures } from '../b2/textures'
import { createRoomKit, type Item } from '../b2/roomKit'
import { CAR_SHAPE as C } from '../feat/sojeong/parking/layout'
import { CARS, CEIL, HALF_D, HALF_W, LIGHTS, LINE_W, PARK_LINES, PILLARS, WHEEL_STOPS } from './layout'
import { addGlassReflection } from '../feat/sojeong/glassReflect'

export function buildB2Parking() {
  const k = createRoomKit('b2parking')
  const t2 = makeB2Textures()
  const floorMat = k.M(P.b2ParkingFloor, { roughness: 0.5 })
  const wallMat = k.M(P.concrete, { roughness: 0.88 })

  k.shell(HALF_W, HALF_D, CEIL, floorMat, wallMat)
  // 주차장 흰 주차 구획선 (칸 구분선 + 뒤쪽 마감선)
  const lineMat = k.M(P.b2ParkingLine, { roughness: 0.8 })
  const lines: Item[] = PARK_LINES.map(([x0, z0, x1, z1]) => ({
    p: [(x0 + x1) / 2, 0.012, (z0 + z1) / 2],
    s: [Math.max(LINE_W, Math.abs(x1 - x0)), 1, Math.max(LINE_W, Math.abs(z1 - z0))],
  }))
  k.instanced(new THREE.BoxGeometry(1, 0.01, 1), lineMat, lines)

  // 각 주차칸 뒤쪽 카스토퍼 (안전 노랑)
  k.instanced(
    new THREE.BoxGeometry(1.7, 0.1, 0.14),
    k.M(P.safetyYellow, { roughness: 0.6 }),
    WHEEL_STOPS.map(({ x, z, ry }) => ({ p: [x, 0.05, z], ry })),
  )

  // 콘크리트 기둥 + 노란 안전띠
  k.instanced(new THREE.BoxGeometry(1.0, CEIL, 1.0), k.M(P.concreteSeam, { roughness: 0.85 }), PILLARS.map(([x, z]) => ({ p: [x, CEIL / 2, z] })))
  k.instanced(new THREE.BoxGeometry(1.04, 0.45, 1.04), k.M(P.safetyYellow, { roughness: 0.5 }), PILLARS.map(([x, z]) => ({ p: [x, 0.6, z] })))

  // 주차된 차량들 (지상 1층 주차장과 동일한 각진 파스텔 자동차 스타일)
  const cabinH = 0.62, cabinL = C.l * 0.52
  const bodyGeo = new THREE.BoxGeometry(C.w, C.bodyH, C.l)
  const roofGeo = new THREE.BoxGeometry(C.w - 0.12, 0.06, cabinL)
  const glassGeo = new THREE.BoxGeometry(C.w - 0.16, cabinH, cabinL - 0.04)
  const tireGeo = new THREE.CylinderGeometry(C.wheelR, C.wheelR, 0.3, 16).rotateZ(Math.PI / 2)
  const hubGeo = new THREE.CylinderGeometry(C.wheelR * 0.5, C.wheelR * 0.5, 0.32, 12).rotateZ(Math.PI / 2)
  const lightGeo = new THREE.BoxGeometry(0.36, 0.14, 0.04)
  const bumperGeo = new THREE.BoxGeometry(C.w + 0.02, 0.16, 0.12)
  const glassMat = k.M(P.carGlass, { roughness: 0.15, metalness: 0.3 })
  const tireMat = k.M(P.carTire, { roughness: 0.8 })
  const hubMat = k.M(P.carSilver, { roughness: 0.4, metalness: 0.4 })
  const headMat = k.M(P.white, { roughness: 0.3, emissive: hex(P.white), emissiveIntensity: 0.2 })
  const tailMat = k.M(P.carRed, { roughness: 0.4 })
  const addPart = (g: THREE.Group, geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    g.add(m)
  }
  for (const c of CARS) {
    const g = new THREE.Group()
    g.position.set(c.x, 0, c.z)
    g.rotation.y = c.ry
    const paint = k.M(c.color, { roughness: 0.45, metalness: 0.1 })
    addPart(g, bodyGeo, paint, 0, C.lift + C.bodyH / 2, 0)
    addPart(g, roofGeo, paint, 0, C.lift + C.bodyH + cabinH, -0.2)
    addPart(g, glassGeo, glassMat, 0, C.lift + C.bodyH + cabinH / 2, -0.2)
    for (const [wx, wz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
      const lx = wx * (C.w / 2 - 0.1), lz = wz * (C.l / 2 - 0.7)
      addPart(g, tireGeo, tireMat, lx, C.wheelR, lz)
      addPart(g, hubGeo, hubMat, lx, C.wheelR, lz)
    }
    for (const s of [-1, 1] as const) {
      addPart(g, lightGeo, headMat, s * (C.w / 2 - 0.3), C.lift + C.bodyH * 0.7, C.l / 2 + 0.01)
      addPart(g, lightGeo, tailMat, s * (C.w / 2 - 0.3), C.lift + C.bodyH * 0.7, -C.l / 2 - 0.01)
      addPart(g, bumperGeo, tireMat, 0, C.lift + 0.1, s * (C.l / 2 + 0.02))
    }
    k.add(g)
  }

  // 북쪽 벽 출입구 (유리 양문 → 충성홀 · 시온홀 · JDS홀 복도)
  const glassDoorMat = new THREE.MeshBasicMaterial({ map: t2.glassDoor })
  addGlassReflection(Object.assign(k.plane(2.6, 2.45, glassDoorMat, 0, 1.22, -HALF_D + 0.05, 0), { name: 'door-b2-parking' }), 2.6, 2.45)
  k.plane(2.4, 0.42, new THREE.MeshBasicMaterial({ map: k.signTex('↑ 충성홀 · 시온홀 · 식당', P.exitGreen, P.tvText, 640, 128) }), 0, 2.75, -HALF_D + 0.06, 0)

  // 서쪽 벽 출입구 (유리 양문 → 반층 계단 · 화장실 · 드림홀 · B1주차장)
  addGlassReflection(Object.assign(k.plane(2.6, 2.45, glassDoorMat, -HALF_W + 0.05, 1.22, 2.5, Math.PI / 2), { name: 'door-b2-parking-s' }), 2.6, 2.45)
  k.plane(2.8, 0.44, new THREE.MeshBasicMaterial({ map: k.signTex('↑ 드림홀 · 화장실 · B1주차장', P.exitGreen, P.tvText, 768, 128) }), -HALF_W + 0.06, 2.75, 2.5, Math.PI / 2)

  // 천장 형광등 띠
  const strip = new THREE.BoxGeometry(2.6, 0.06, 0.18)
  const strips: Item[] = []
  for (let x = -12; x <= 12; x += 6) for (let z = -8; z <= 8; z += 5.5) strips.push({ p: [x, CEIL - 0.04, z] })
  k.instanced(strip, new THREE.MeshBasicMaterial({ color: hex(P.light) }), strips)

  return { root: k.S, dispose: () => { t2.dispose(); k.dispose() } }
}

export default function B2Parking() {
  const scene = useMemo(buildB2Parking, [])
  useEffect(() => () => scene.dispose(), [scene])
  const lamp = hex(P.lamp)
  return (
    <group>
      <hemisphereLight args={[hex(P.hemiSky), hex(P.ground), 0.6]} />
      <ambientLight args={[hex(P.ambient), 0.2]} />
      {LIGHTS.map(([x, y, z, i, d]) => <pointLight key={`${x},${z}`} args={[lamp, i, d, 1.4]} position={[x, y, z]} />)}
      <primitive object={scene.root} />
    </group>
  )
}
