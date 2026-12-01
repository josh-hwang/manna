/**
 * B1 화평홀·기쁨홀 로비 북벽의 화평홀 옆 계단실 문 (영상 '화평홀에서 사랑홀 가는길'): 흰 문 + 작은 유리창 + 나무 틀,
 * 옆 벽에 보라색 안내판 두 개 ('↗ 꿈아이홀 · 사랑홀' / '↘ JDS홀 · 충성홀 · 시온홀'). FoyerHall 안에 넣는다.
 */
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { PALETTE as P, hex } from '../../../../palette'
import { HALF_D, HPSTAIR_X } from '../../../foyer/layout'

function signTex(lines: string[]) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 200
  const g = c.getContext('2d')!
  g.fillStyle = P.posterPurple
  g.fillRect(0, 0, 512, 200)
  g.fillStyle = P.white
  g.textBaseline = 'middle'
  lines.forEach((l, i) => {
    g.font = `700 ${i === 0 ? 54 : 34}px sans-serif`
    g.fillText(l, 28, 62 + i * 70)
  })
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

export default function FoyerStairDoor() {
  const g = useMemo(() => {
    const root = new THREE.Group()
    root.name = 'foyer-hpstair-door'
    const z = -HALF_D + 0.06
    const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, zz: number) => {
      const m = new THREE.Mesh(geo, mat)
      m.position.set(x, y, zz)
      root.add(m)
    }
    add(new THREE.BoxGeometry(1.4, 2.4, 0.1), new THREE.MeshStandardMaterial({ color: hex(P.woodLight), roughness: 0.6 }), HPSTAIR_X, 1.2, z)
    add(new THREE.PlaneGeometry(1.2, 2.25), new THREE.MeshStandardMaterial({ color: hex(P.hpWall), roughness: 0.55 }), HPSTAIR_X, 1.13, z + 0.06)
    add(new THREE.PlaneGeometry(0.2, 0.75), new THREE.MeshStandardMaterial({ color: hex(P.skylight), roughness: 0.1 }), HPSTAIR_X + 0.3, 1.5, z + 0.07)
    add(new THREE.BoxGeometry(0.05, 0.3, 0.05), new THREE.MeshStandardMaterial({ color: hex(P.bandSteel), metalness: 0.7, roughness: 0.3 }), HPSTAIR_X - 0.42, 1.05, z + 0.1)
    const s1 = new THREE.MeshBasicMaterial({ map: signTex(['↗ 꿈아이홀 · 사랑홀', '1F 사랑홀 로비로 올라가는 계단']) })
    const s2 = new THREE.MeshBasicMaterial({ map: signTex(['↘ JDS홀 · 충성홀', '시온홀 (B2)']) })
    add(new THREE.PlaneGeometry(1.0, 0.4), s1, HPSTAIR_X + 1.35, 2.0, z + 0.02)
    add(new THREE.PlaneGeometry(1.0, 0.4), s2, HPSTAIR_X + 1.35, 1.5, z + 0.02)
    return root
  }, [])
  useEffect(() => () => g.traverse((o) => {
    const m = o as THREE.Mesh
    if (m.geometry) m.geometry.dispose()
    if (m.material) {
      const mat = m.material as THREE.MeshBasicMaterial
      mat.map?.dispose()
      mat.dispose()
    }
  }), [g])
  return <primitive object={g} />
}
