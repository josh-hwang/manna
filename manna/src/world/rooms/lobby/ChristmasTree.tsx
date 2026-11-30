/**
 * 1F 로비 바닥 둥근 무늬 가운데 크리스마스트리. 걸린 편지(useTreeLetters)가 봉투로 매달린다.
 * 점광원 없음: 작은 전구·별은 빛을 받지 않는 재질(스스로 밝게)로.
 */
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { LETTER_COLORS, SHOW_MAX, useTreeLetters } from '../../../tree/letters'
import { PALETTE, hex } from '../../palette'
import { TREE, treeRadiusAt, treeSlot } from './layout'

/** 잎 단: 바닥 높이, 높이 (위로 갈수록 작게 겹친다) */
const TIERS: [number, number][] = [[0.45, 1.6], [1.25, 1.45], [2.0, 1.3], [2.7, 1.25]]
const BULBS = 46
const o3 = new THREE.Object3D()

export default function ChristmasTree() {
  const letters = useTreeLetters((s) => s.letters)
  useEffect(() => {
    void useTreeLetters.getState().load()
  }, [])
  const shown = letters.slice(0, SHOW_MAX)

  const bulbs = useMemo(() => {
    const p: [number, number, number][] = []
    for (let i = 0; i < BULBS; i++) {
      const y = 0.6 + (i / BULBS) * 3.1
      const a = i * 1.1
      const r = treeRadiusAt(y) + 0.02
      p.push([TREE.x + Math.cos(a) * r, y, TREE.z + Math.sin(a) * r])
    }
    return p
  }, [])

  const bulbRef = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const m = bulbRef.current
    if (!m) return
    bulbs.forEach((p, i) => {
      o3.position.set(...p)
      o3.rotation.set(0, 0, 0)
      o3.updateMatrix()
      m.setMatrixAt(i, o3.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  }, [bulbs])

  const envRef = useRef<THREE.InstancedMesh>(null)
  const strRef = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const m = envRef.current, s = strRef.current
    if (!m || !s) return
    const c = new THREE.Color()
    shown.forEach((l, i) => {
      const [x, y, z, ry] = treeSlot(i, shown.length)
      o3.position.set(x, y, z)
      o3.rotation.set(0.12, ry, ((i % 5) - 2) * 0.06)
      o3.updateMatrix()
      m.setMatrixAt(i, o3.matrix)
      m.setColorAt(i, c.set(hex(LETTER_COLORS[l.color] ?? LETTER_COLORS[0])))
      o3.position.set(x, y + 0.17, z)
      o3.rotation.set(0, ry, 0)
      o3.updateMatrix()
      s.setMatrixAt(i, o3.matrix)
    })
    m.count = s.count = shown.length
    m.instanceMatrix.needsUpdate = true
    s.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }, [shown])

  return (
    <group name="christmas-tree">
      {/* 트리 치마 + 줄기 */}
      <mesh position={[TREE.x, 0.02, TREE.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[TREE.r * 0.95, 40]} />
        <meshStandardMaterial color={hex(PALETTE.treeSkirt)} roughness={0.8} />
      </mesh>
      <mesh position={[TREE.x, 0.3, TREE.z]}>
        <cylinderGeometry args={[0.16, 0.2, 0.6, 12]} />
        <meshStandardMaterial color={hex(PALETTE.treeTrunk)} roughness={0.85} />
      </mesh>
      {TIERS.map(([y0, h], i) => (
        <mesh key={i} position={[TREE.x, y0 + h / 2, TREE.z]} rotation={[0, i * 0.4, 0]}>
          <coneGeometry args={[treeRadiusAt(y0) + 0.08, h, 10]} />
          <meshStandardMaterial color={hex(i % 2 ? PALETTE.treeFirLight : PALETTE.treeFir)} roughness={0.9} flatShading />
        </mesh>
      ))}
      {/* 꼭대기 별 */}
      <mesh position={[TREE.x, TREE.h - 0.22, TREE.z]} rotation={[0, 0, Math.PI / 4]}>
        <octahedronGeometry args={[0.24, 0]} />
        <meshBasicMaterial color={hex(PALETTE.treeStar)} />
      </mesh>
      {/* 작은 전구 */}
      <instancedMesh ref={bulbRef} args={[undefined, undefined, BULBS]} frustumCulled={false}>
        <sphereGeometry args={[0.045, 8, 6]} />
        <meshBasicMaterial color={hex(PALETTE.treeBulb)} />
      </instancedMesh>
      {/* 선물 상자 */}
      {([[-0.9, 0.5, PALETTE.letterGold], [0.8, -0.7, PALETTE.letterBlue], [0.3, 0.95, PALETTE.letterGreen]] as const).map(([dx, dz, col], i) => (
        <mesh key={i} position={[TREE.x + dx, 0.18, TREE.z + dz]} rotation={[0, i, 0]}>
          <boxGeometry args={[0.4, 0.36, 0.4]} />
          <meshStandardMaterial color={hex(col)} roughness={0.6} />
        </mesh>
      ))}
      {/* 걸린 편지 봉투 + 끈 */}
      <instancedMesh ref={envRef} args={[undefined, undefined, SHOW_MAX]} frustumCulled={false}>
        <boxGeometry args={[0.38, 0.26, 0.03]} />
        <meshStandardMaterial color={hex(PALETTE.white)} roughness={0.7} />
      </instancedMesh>
      <instancedMesh ref={strRef} args={[undefined, undefined, SHOW_MAX]} frustumCulled={false}>
        <boxGeometry args={[0.012, 0.16, 0.012]} />
        <meshStandardMaterial color={hex(PALETTE.treeStar)} roughness={0.5} />
      </instancedMesh>
    </group>
  )
}
