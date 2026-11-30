/** B2주차장 건축 + 컴포넌트 */
import * as THREE from 'three'
import { useEffect, useMemo } from 'react'
import { PALETTE as P, hex } from '../../palette'
import { makeB2Textures } from '../b2/textures'
import { createRoomKit, type Item } from '../b2/roomKit'
import { CARS, CEIL, HALF_D, HALF_W, LIGHTS, PILLARS } from './layout'

export function buildB2Parking() {
  const k = createRoomKit('b2parking')
  const t2 = makeB2Textures()
  const floorMat = k.M(P.b2ParkingFloor, { roughness: 0.5 })
  const wallMat = k.M(P.concrete, { roughness: 0.88 })

  k.shell(HALF_W, HALF_D, CEIL, floorMat, wallMat)
  // 주차장 흰 주차 구획선
  const lineMat = k.M(P.b2ParkingLine, { roughness: 0.8 })
  const lines: Item[] = []
  for (let x = -14.5; x <= 14.5; x += 3.0) {
    if (Math.abs(x) < 2) continue
    lines.push({ p: [x, 0.01, 9.5] })
  }
  k.instanced(new THREE.BoxGeometry(0.12, 0.01, 4.8), lineMat, lines)

  // 콘크리트 기둥 + 노란 안전띠
  k.instanced(new THREE.BoxGeometry(1.0, CEIL, 1.0), k.M(P.concreteSeam, { roughness: 0.85 }), PILLARS.map(([x, z]) => ({ p: [x, CEIL / 2, z] })))
  k.instanced(new THREE.BoxGeometry(1.04, 0.45, 1.04), k.M(P.safetyYellow, { roughness: 0.5 }), PILLARS.map(([x, z]) => ({ p: [x, 0.6, z] })))

  // 주차된 차량들
  for (const c of CARS) {
    const g = new THREE.Group()
    g.position.set(c.x, 0, c.z)
    g.rotation.y = c.ry
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.72, 4.2), k.M(c.color, { roughness: 0.35, metalness: 0.25 }))
    body.position.y = 0.55
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.55, 2.2), k.M(P.curtainGlass, { roughness: 0.25 }))
    cabin.position.set(0, 1.15, -0.1)
    g.add(body, cabin)
    k.add(g)
  }

  // 북쪽 벽 출입구 (유리 양문 → 충성홀 · 시온홀 · JDS홀 복도)
  const glassDoorMat = new THREE.MeshBasicMaterial({ map: t2.glassDoor })
  k.plane(2.6, 2.45, glassDoorMat, 0, 1.22, -HALF_D + 0.05, 0).name = 'door-b2-parking'
  k.plane(2.4, 0.42, new THREE.MeshBasicMaterial({ map: k.signTex('↑ 충성홀 · 시온홀 · 식당', P.exitGreen, P.tvText, 640, 128) }), 0, 2.75, -HALF_D + 0.06, 0)

  // 서쪽 벽 출입구 (유리 양문 → 반층 계단 · 화장실 · 드림홀 · B1주차장)
  k.plane(2.6, 2.45, glassDoorMat, -HALF_W + 0.05, 1.22, 2.5, Math.PI / 2).name = 'door-b2-parking-s'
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
