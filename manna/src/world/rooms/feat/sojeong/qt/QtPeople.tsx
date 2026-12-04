/** QT 나눔하는 사람들 (앉아서 마주 보고 무릎 위에 펼친 QT 책). 좌표는 qtGroups.ts. 화평홀 · 기쁨홀 장면 안에 넣는다. */
import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { buildCrowd } from '../../../../avatar/blockyCrowd'
import { PALETTE as P, hex } from '../../../../palette'
import { QT_TABLE_D, type QtMood, type QtSitter, type QtTable } from './qtGroups'
import type { FaceKey } from '../../../../avatar/blocky'

const TOPS = [P.carNavy, P.carBeige, P.carGreen, P.carBurgundy, P.carMint, P.white, P.carSky, P.posterPurple, P.woodLight]
const BOTTOMS = [P.dark, P.carNavy, P.carGrey, P.carBeige]
/** 모습마다 표정 · 팔 [왼, 오] · 고개 — 같은 모습이라도 사람마다 조금씩 다르게 */
function moodPose(m: QtMood | undefined, i: number): { face?: FaceKey; arms?: [[number, number], [number, number]]; head?: { tilt: number; roll: number } } {
  const j = (i * 37) % 5
  if (m === 'talk') {
    // 한 손을 들어 이야기 (입을 벌린 얼굴), 사람마다 손 높이 · 고개 조금씩
    const up: [number, number] = [-1.55 - j * 0.06, 0.4 + j * 0.04]
    return { face: j % 2 ? 'sing' : 'joy', arms: i % 2 ? [[-1.0, 0.12], up] : [up, [-1.0, 0.12]], head: { tilt: -0.08, roll: (j - 2) * 0.04 } }
  }
  if (m === 'read') return { face: j % 2 ? 'calm' : 'gentle', arms: [[-0.95, 0.1], [-0.95, 0.1]], head: { tilt: 0.38 + j * 0.03, roll: 0 } } // 책을 내려다본다
  if (m === 'listen') return { face: j % 3 === 0 ? 'smile' : j % 3 === 1 ? 'gentle' : 'blush', arms: [[-0.5, 0.05], [-0.5, 0.05]], head: { tilt: 0.08, roll: (j % 2 ? 1 : -1) * 0.14 } } // 무릎에 손, 고개 갸웃
  return {}
}

/** books: 무릎 위 펼친 QT 책 (기본 있음, 로비처럼 그냥 앉은 사람은 false) */
/** tables: 마주 앉은 줄 사이 흰 책상 — 있으면 QT 책은 무릎 대신 책상 위 (내 앞쪽) */
/**
 * live: 대화하는 모습으로 움직인다 (사용자 요청 '고개 끄덕거리거나 말하는 제스처') —
 * 이야기하는 사람은 손짓하며 고개를 흔들고, 들어 주는 사람은 가끔씩 고개를 끄덕이고, 읽는 사람은 가끔 책에서 고개를 든다.
 */
export default function QtPeople({ list, books: withBooks = true, tables = [], live = false }: { list: QtSitter[]; books?: boolean; tables?: QtTable[]; live?: boolean }) {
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
      ...moodPose(s.mood, i),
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
    // 흰 책상 (상판 + 가는 다리 넷)
    const TH = 0.72, TD = QT_TABLE_D
    for (const tb of tables) {
      const len = tb.z1 - tb.z0, cz = (tb.z0 + tb.z1) / 2
      const topM = new THREE.Mesh(new THREE.BoxGeometry(TD, 0.035, len), new THREE.MeshStandardMaterial({ color: hex(P.white), roughness: 0.4 }))
      topM.position.set(tb.x, TH, cz)
      root.add(topM)
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, TH, 6), new THREE.MeshStandardMaterial({ color: hex(P.bandSteel), metalness: 0.6, roughness: 0.3 }))
        leg.position.set(tb.x + dx * (TD / 2 - 0.04), TH / 2, cz + dz * (len / 2 - 0.05))
        root.add(leg)
      }
    }
    // 책상이 있으면 책은 책상 위 내 앞, 없으면 무릎 위
    const onTable = tables.length > 0
    const bookY = onTable ? TH + 0.03 : 0.66, tilt = onTable ? 0 : -0.5
    // 책은 내 앞 책상 가장자리 쪽 (책상까지 거리에서 조금 안쪽), 책상이 없으면 무릎 위
    const bookZ = (s: QtSitter) => {
      if (!onTable) return 0.3
      const t = tables.filter((tb) => s.z >= tb.z0 - 0.01 && s.z <= tb.z1 + 0.01).sort((a, b) => Math.abs(a.x - s.x) - Math.abs(b.x - s.x))[0] ?? tables[0]
      return Math.abs(t.x - s.x) - TD / 2 + 0.1
    }
    if (withBooks) mk(new THREE.BoxGeometry(0.34, 0.02, 0.24), P.hallWood, (s, t) => { at(s, t, 0, bookY, bookZ(s)); t.rotation.x = tilt }, [0])
    if (withBooks) mk(new THREE.BoxGeometry(0.155, 0.012, 0.22), P.white, (s, t, side) => {
      at(s, t, side * 0.08, bookY + 0.02, bookZ(s))
      t.rotation.order = 'YXZ'
      t.rotation.x = tilt
      t.rotation.z = side * 0.12
    }, [-1, 1])
    return { root, crowd, books }
  }, [list, withBooks, tables])
  useEffect(() => () => {
    g.crowd.dispose()
    g.root.traverse((o) => {
      const m = o as THREE.Mesh
      if (m.isMesh && !(o as THREE.InstancedMesh).isInstancedMesh && !g.crowd.group.getObjectById(o.id)) {
        m.geometry.dispose()
        ;(m.material as THREE.Material).dispose()
      }
    })
    for (const im of g.books) {
      im.geometry.dispose()
      ;(im.material as THREE.Material).dispose()
      im.dispose()
    }
  }, [g])
  const base = useMemo(() => list.map((s, i) => ({ mood: s.mood, ph: i * 1.7 + (i % 5) * 0.9, ...moodPose(s.mood, i) })), [list])
  useFrame(({ clock }) => {
    if (!live) return
    const t = clock.elapsedTime
    base.forEach((b, i) => {
      const tilt0 = b.head?.tilt ?? 0, roll0 = b.head?.roll ?? 0
      if (b.mood === 'talk' && b.arms) {
        // 말하는 손짓: 든 손을 박자 없이 오르내리고 좌우로, 고개도 같이
        const up = b.arms[0][0] < b.arms[1][0] ? 0 : 1
        const ga: [number, number] = [b.arms[up][0] + Math.sin(t * 3.1 + b.ph) * 0.3, b.arms[up][1] + Math.cos(t * 2.3 + b.ph) * 0.12]
        const arms: [[number, number], [number, number]] = up === 0 ? [ga, b.arms[1]] : [b.arms[0], ga]
        g.crowd.pose(i, { tilt: tilt0 + Math.sin(t * 2.2 + b.ph) * 0.06, roll: roll0 + Math.sin(t * 1.3 + b.ph) * 0.1 }, arms)
      } else if (b.mood === 'read') {
        // 가끔 책에서 고개를 든다
        const look = Math.pow(Math.max(0, Math.sin(t * 0.45 + b.ph)), 8)
        g.crowd.pose(i, { tilt: tilt0 - 0.3 * look, roll: roll0 })
      } else {
        // 들어 주기: 몇 번씩 끄덕이다 쉰다
        const burst = Math.max(0, Math.sin(t * 0.8 + b.ph))
        g.crowd.pose(i, { tilt: tilt0 + burst * Math.abs(Math.sin(t * 5 + b.ph)) * 0.16, roll: roll0 + Math.sin(t * 0.6 + b.ph) * 0.05 })
      }
    })
    g.crowd.commit()
  })
  return <primitive object={g.root} />
}
