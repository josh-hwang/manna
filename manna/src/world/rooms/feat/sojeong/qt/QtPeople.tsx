/** QT 나눔하는 사람들 (앉아서 마주 보고 무릎 위에 펼친 QT 책). 좌표는 qtGroups.ts. 화평홀 · 기쁨홀 장면 안에 넣는다. */
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { buildCrowd } from '../../../../avatar/blockyCrowd'
import { PALETTE as P, hex } from '../../../../palette'
import type { QtSitter } from './qtGroups'

const TOPS = [P.carNavy, P.carBeige, P.carGreen, P.carBurgundy, P.carMint, P.white, P.carSky, P.posterPurple, P.woodLight]
const BOTTOMS = [P.dark, P.carNavy, P.carGrey, P.carBeige]

/** books: 무릎 위 펼친 QT 책 (기본 있음, 로비처럼 그냥 앉은 사람은 false) */
export default function QtPeople({ list, books: withBooks = true }: { list: QtSitter[]; books?: boolean }) {
  const g = useMemo(() => {
    const root = new THREE.Group()
    root.name = 'qt-sharing'
    const crowd = buildCrowd(list.map((s, i) => ({
      m: new THREE.Matrix4().makeRotationY(s.ry).setPosition(s.x, 0, s.z),
      top: TOPS[(i * 5 + 3) % TOPS.length],
      bottom: BOTTOMS[(i * 3) % BOTTOMS.length],
      sit: true,
      long: i % 3 === 1,
      seed: s.seed,
    })))
    root.add(crowd.group)
    // 무릎 위 펼친 QT 책: 갈색 표지 + 흰 종이 두 쪽 (조금 V 로)
    const n = list.length
    const o = new THREE.Object3D()
    const books: THREE.InstancedMesh[] = []
    const mk = (geo: THREE.BufferGeometry, color: string, place: (s: QtSitter, t: THREE.Object3D, side: number) => void, sides: number[]) => {
      const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: hex(color), roughness: 0.7 }), n * sides.length)
      let k = 0
      for (const s of list) for (const side of sides) {
        o.position.set(0, 0, 0)
        o.rotation.set(0, 0, 0)
        place(s, o, side)
        o.updateMatrix()
        im.setMatrixAt(k++, o.matrix)
      }
      im.frustumCulled = false
      root.add(im)
      books.push(im)
    }
    const at = (s: QtSitter, t: THREE.Object3D, lx: number, y: number, lz: number) => {
      t.position.set(s.x + Math.cos(s.ry) * lx + Math.sin(s.ry) * lz, y, s.z - Math.sin(s.ry) * lx + Math.cos(s.ry) * lz)
      t.rotation.y = s.ry
    }
    if (withBooks) mk(new THREE.BoxGeometry(0.34, 0.02, 0.24), P.hallWood, (s, t) => { at(s, t, 0, 0.66, 0.3); t.rotation.x = -0.5 }, [0])
    if (withBooks) mk(new THREE.BoxGeometry(0.155, 0.012, 0.22), P.white, (s, t, side) => {
      at(s, t, side * 0.08, 0.68 + 0.01, 0.3)
      t.rotation.order = 'YXZ'
      t.rotation.x = -0.5
      t.rotation.z = side * 0.12
    }, [-1, 1])
    return { root, crowd, books }
  }, [list, withBooks])
  useEffect(() => () => {
    g.crowd.dispose()
    for (const im of g.books) {
      im.geometry.dispose()
      ;(im.material as THREE.Material).dispose()
      im.dispose()
    }
  }, [g])
  return <primitive object={g.root} />
}
