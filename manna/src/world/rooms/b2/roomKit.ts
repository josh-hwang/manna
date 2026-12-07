/**
 * B2 부속실(비전홀A/B · 샤론홀 · B2주차장) 공용 Three.js 빌더 · 카메라 제한 · 표지 텍스처.
 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { PALETTE as P, hex } from '../../palette'
import { buildCrowd, type CrowdScene } from '../../avatar/blockyCrowd'
import { fitText } from '../lobby/textures'
import { SANS } from '../sarang/textures'
import { canvasTex } from '../tex'

export interface RoomPerson {
  x: number
  z: number
  ry: number
  y?: number
  sit?: boolean
  floorSit?: boolean
  long?: boolean
  top: string
  bottom?: string
  arms?: [[number, number], [number, number]]
  head?: { tilt?: number; roll?: number }
  lean?: number
  /** 대화 애니메이션 역할 ('chat': 서서 손짓·고개 움직이며 대화, 'listen': 끄덕임·시선) */
  role?: 'chat' | 'listen'
}

const _pm = new THREE.Matrix4(), _pr = new THREE.Matrix4()
export function placeCrowd(parent: THREE.Object3D, list: RoomPerson[], seed: string): { crowd: CrowdScene; dispose(): void } {
  const crowd = buildCrowd(
    list.map((p, i) => ({
      m: _pm.makeTranslation(p.x, p.y ?? 0, p.z).multiply(_pr.makeRotationY(p.ry)).clone(),
      top: p.top,
      bottom: p.bottom ?? P.drPants,
      sit: !!p.sit,
      floorSit: !!p.floorSit,
      long: !!p.long,
      arms: p.arms,
      head: p.head,
      lean: p.lean,
      seed: `${seed}-${i}`,
    })),
  )
  parent.add(crowd.group)
  return { crowd, dispose: () => crowd.dispose() }
}

export function placePeople(parent: THREE.Object3D, list: RoomPerson[], seed: string): () => void {
  return placeCrowd(parent, list, seed).dispose
}

/** 서서 이야기하거나 반응하는 사람들을 매 프레임 자연스럽게 움직인다 */
export function animateRoomPeople(crowd: CrowdScene, list: RoomPerson[], t: number) {
  for (let i = 0; i < list.length; i++) {
    const p = list[i]
    const ph = i * 1.7
    if (p.role === 'chat' && !p.sit) {
      // 짝을 지어 번갈아 말하며 손짓·고개 끄덕임·시선 움직임
      const talk = Math.sin(t * 0.95 + (i % 2 === 0 ? 0 : Math.PI) + i * 0.35)
      if (talk > -0.1) {
        const g = Math.sin(t * 3.1 + ph)
        crowd.pose(
          i,
          { tilt: 0.04 + Math.sin(t * 2.2 + ph) * 0.08, roll: Math.sin(t * 1.15 + ph) * 0.11 },
          [
            [-0.42 + g * 0.24, 0.14 + Math.abs(Math.cos(t * 2.0 + ph)) * 0.1],
            [-0.88 - Math.abs(g) * 0.38, 0.22 + Math.sin(t * 2.4 + ph) * 0.1],
          ],
        )
      } else {
        const nod = Math.max(0, Math.sin(t * 4.0 + ph)) * 0.09
        crowd.pose(
          i,
          { tilt: 0.03 + nod, roll: Math.sin(t * 0.8 + ph) * 0.07 },
          [[-0.2 + Math.sin(t * 1.1 + ph) * 0.06, 0.08], [-0.3 + Math.cos(t * 1.3 + ph) * 0.08, 0.1]],
        )
      }
    } else if (p.sit) {
      const nod = Math.max(0, Math.sin(t * 0.8 + ph)) * Math.abs(Math.sin(t * 3.8 + ph)) * 0.09
      crowd.pose(
        i,
        { tilt: 0.04 + nod, roll: Math.sin(t * 0.65 + ph) * 0.07 },
        [
          [-0.64 + Math.sin(t * 1.0 + ph) * 0.07, 0.45],
          [-0.64 + Math.cos(t * 1.2 + ph) * 0.11, 0.45 + Math.sin(t * 0.9 + ph) * 0.04],
        ],
      )
    }
  }
  crowd.commit()
}

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

export function constrainRectCamera(
  cam: { x: number; y: number; z: number },
  px: number,
  pz: number,
  halfW: number,
  halfD: number,
  ceil: number,
) {
  const h0 = Math.hypot(cam.x - px, cam.z - pz)
  cam.x = clamp(cam.x, -halfW + 0.4, halfW - 0.4)
  cam.z = clamp(cam.z, -halfD + 0.4, halfD - 0.4)
  const h1 = Math.hypot(cam.x - px, cam.z - pz)
  if (h1 < h0) cam.y += (h0 - h1) * 0.6
  cam.y = clamp(cam.y, 0.8, ceil - 0.35)
}

export type Item = { p: [number, number, number]; ry?: number; s?: [number, number, number] }

export function createRoomKit(name: string) {
  const S = new THREE.Group()
  S.name = name
  const textures: THREE.Texture[] = []
  const cleanups: (() => void)[] = []
  const mc = new Map<string, THREE.MeshStandardMaterial>()

  const M = (c: string, o?: THREE.MeshStandardMaterialParameters) => {
    const k = c + (o ? JSON.stringify(o) : '')
    let m = mc.get(k)
    if (!m) {
      const envMapIntensity = o?.metalness && o.metalness >= 0.4 ? 0.9 : 0.06
      m = new THREE.MeshStandardMaterial({ color: hex(c), roughness: 0.75, envMapIntensity, ...o })
      mc.set(k, m)
    }
    return m
  }
  const add = <O extends THREE.Object3D>(o: O) => (S.add(o), o)
  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, ry = 0) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.rotation.y = ry
    return add(m)
  }
  const box = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, ry = 0) =>
    mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, ry)
  const plane = (w: number, h: number, mat: THREE.Material, x: number, y: number, z: number, ry = 0) =>
    mesh(new THREE.PlaneGeometry(w, h), mat, x, y, z, ry)
  const floorPlane = (w: number, d: number, mat: THREE.Material, y = 0) =>
    mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), mat, 0, y, 0)

  const o3 = new THREE.Object3D()
  const instanced = (geo: THREE.BufferGeometry, mat: THREE.Material, items: Item[]) => {
    const im = new THREE.InstancedMesh(geo, mat, items.length)
    items.forEach(({ p, ry = 0, s = [1, 1, 1] }, i) => {
      o3.position.set(...p)
      o3.rotation.set(0, ry, 0)
      o3.scale.set(...s)
      o3.updateMatrix()
      im.setMatrixAt(i, o3.matrix)
    })
    im.frustumCulled = false
    return add(im)
  }

  const signTex = (text: string, bg: string = P.b2PlaqueBlue, fg: string = P.tvText, w = 512, h = 160) => {
    const t = canvasTex(w, h, (g, W, H) => {
      g.fillStyle = bg
      g.fillRect(0, 0, W, H)
      g.fillStyle = fg
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      fitText(g, text, W - 32, 700, Math.floor(H * 0.5), SANS)
      g.fillText(text, W / 2, H / 2)
    })
    textures.push(t)
    return t
  }

  /** 나무문 텍스처 (문틀 + 패널 + 유리창 + 손잡이) — 방 내부에서 출입문으로 사용 */
  const doorTex = () => {
    const t = canvasTex(256, 384, (g, W, H) => {
      // 문틀 (짙은 원목)
      g.fillStyle = P.woodDeep
      g.fillRect(0, 0, W, H)
      // 중앙 분할선
      g.fillRect(W / 2 - 3, 0, 6, H)
      // 왼쪽 패널
      g.fillStyle = P.door
      g.fillRect(10, 10, W / 2 - 16, H - 20)
      // 오른쪽 패널
      g.fillRect(W / 2 + 6, 10, W / 2 - 16, H - 20)
      // 각 패널 상단 유리창
      g.fillStyle = P.glass
      const glassW = W / 2 - 36
      const glassH = H * 0.22
      g.fillRect(20, H * 0.12, glassW, glassH)
      g.fillRect(W / 2 + 16, H * 0.12, glassW, glassH)
      // 유리 반사 하이라이트
      g.fillStyle = 'rgba(255,255,255,0.15)'
      g.fillRect(24, H * 0.13, glassW * 0.4, glassH - 4)
      g.fillRect(W / 2 + 20, H * 0.13, glassW * 0.4, glassH - 4)
      // 각 패널 나무결 선
      g.strokeStyle = 'rgba(130,90,50,0.15)'
      g.lineWidth = 1
      for (let y = H * 0.4; y < H * 0.9; y += 14) {
        g.beginPath(); g.moveTo(14, y); g.lineTo(W / 2 - 10, y); g.stroke()
        g.beginPath(); g.moveTo(W / 2 + 10, y); g.lineTo(W - 14, y); g.stroke()
      }
      // 손잡이 (스테인리스 레버)
      g.fillStyle = P.steel
      g.fillRect(W / 2 - 18, H * 0.48, 7, H * 0.12)
      g.fillRect(W / 2 + 11, H * 0.48, 7, H * 0.12)
      // 하단 킥플레이트
      g.fillStyle = 'rgba(90,74,60,0.25)'
      g.fillRect(14, H - 30, W / 2 - 24, 18)
      g.fillRect(W / 2 + 10, H - 30, W / 2 - 24, 18)
    })
    textures.push(t)
    return t
  }

  /** 문틀 · 유리창 나무 양문 · 입체 손잡이 · 매트가 포함된 실물형 출입문 */
  const door = (w: number, h: number, x: number, z: number, ry: number, doorName: string) => {
    const g = new THREE.Group()
    g.position.set(x, 0, z)
    g.rotation.y = ry
    const frameMat = M(P.woodDeep, { roughness: 0.55 })
    const leafMat = new THREE.MeshStandardMaterial({
      map: doorTex(),
      roughness: 0.55,
    })
    const handleMat = M(P.steel, { metalness: 0.75, roughness: 0.25 })
    const matFloor = M(P.carpetDark, { roughness: 0.9 })

    const addPart = (geo: THREE.BufferGeometry, mat: THREE.Material, px: number, py: number, pz: number, n?: string) => {
      const m = new THREE.Mesh(geo, mat)
      m.position.set(px, py, pz)
      if (n) m.name = n
      g.add(m)
      return m
    }
    addPart(new THREE.PlaneGeometry(w, h), leafMat, 0, h / 2, 0.03, doorName)
    addPart(new THREE.BoxGeometry(0.08, h, 0.09), frameMat, -w / 2 - 0.03, h / 2, 0.045)
    addPart(new THREE.BoxGeometry(0.08, h, 0.09), frameMat, w / 2 + 0.03, h / 2, 0.045)
    addPart(new THREE.BoxGeometry(w + 0.18, 0.09, 0.1), frameMat, 0, h + 0.04, 0.05)
    addPart(new THREE.BoxGeometry(0.04, h - 0.02, 0.02), frameMat, 0, h / 2, 0.04)
    addPart(new THREE.BoxGeometry(0.035, 0.34, 0.045), handleMat, -0.11, 1.05, 0.06)
    addPart(new THREE.BoxGeometry(0.035, 0.34, 0.045), handleMat, 0.11, 1.05, 0.06)
    addPart(new THREE.BoxGeometry(w + 0.1, 0.014, 0.75), matFloor, 0, 0.007, 0.42)
    return add(g)
  }

  const foldingChairGeos = () => {
    const seat = mergeGeometries([
      new THREE.BoxGeometry(0.42, 0.045, 0.4).translate(0, 0.44, 0),
      new THREE.BoxGeometry(0.4, 0.32, 0.04).translate(0, 0.68, -0.18),
    ])!
    const legs = mergeGeometries([
      [-0.18, -0.17], [0.18, -0.17], [-0.18, 0.17], [0.18, 0.17],
    ].map(([lx, lz]) => new THREE.CylinderGeometry(0.014, 0.014, 0.44, 6).translate(lx, 0.22, lz)))!
    return { seat, legs }
  }

  /** 직사각형 방 네 벽 + 천장 + 바닥 + 걸레받이 */
  const shell = (halfW: number, halfD: number, ceil: number, floorMat: THREE.Material, wallMat: THREE.Material) => {
    const w = halfW * 2, d = halfD * 2
    floorPlane(w, d, floorMat, 0)
    plane(w, d, M(P.stone, { roughness: 0.95 }), 0, ceil, 0).rotation.x = Math.PI / 2
    plane(w, ceil, wallMat, 0, ceil / 2, -halfD, 0)
    plane(w, ceil, wallMat, 0, ceil / 2, halfD, Math.PI)
    plane(d, ceil, wallMat, -halfW, ceil / 2, 0, Math.PI / 2)
    plane(d, ceil, wallMat, halfW, ceil / 2, 0, -Math.PI / 2)
    const trim = M(P.woodDeep, { roughness: 0.7 })
    box(w, 0.08, 0.025, trim, 0, 0.04, -halfD + 0.012)
    box(w, 0.08, 0.025, trim, 0, 0.04, halfD - 0.012)
    box(0.025, 0.08, d, trim, -halfW + 0.012, 0.04, 0)
    box(0.025, 0.08, d, trim, halfW - 0.012, 0.04, 0)
  }

  const people = (list: RoomPerson[], seed = name) => {
    cleanups.push(placePeople(S, list, seed))
  }

  const animatedPeople = (list: RoomPerson[], seed = name) => {
    const { crowd, dispose } = placeCrowd(S, list, seed)
    cleanups.push(dispose)
    animateRoomPeople(crowd, list, 0)
    return (t: number) => animateRoomPeople(crowd, list, t)
  }

  /** 신발을 벗고 들어가는 홀용 칸막이 신발장 (나무 틀 + 어두운 칸 속 + 상단 안내판) */
  const shoeRack = (
    w: number, h: number, d: number, x: number, z: number, ry: number,
    cols: number, rows: number, label?: { text: string; bg: string; fg?: string },
  ) => {
    const g = new THREE.Group()
    g.position.set(x, 0, z)
    g.rotation.y = ry
    const frameMat = M(P.wood, { roughness: 0.6 })
    const backMat = M(P.woodDeep, { roughness: 0.7 })
    const cellMat = M(P.dark, { roughness: 0.85 })
    const mk = (geo: THREE.BufferGeometry, mat: THREE.Material, px: number, py: number, pz: number) => {
      const m = new THREE.Mesh(geo, mat)
      m.position.set(px, py, pz)
      g.add(m)
    }
    mk(new THREE.BoxGeometry(w, h, d), frameMat, 0, h / 2, 0)
    mk(new THREE.BoxGeometry(w - 0.08, h - 0.08, 0.04), backMat, 0, h / 2, -d / 2 + 0.03)
    const cw = (w - 0.16) / cols, ch = (h - 0.24) / rows
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = -w / 2 + 0.08 + cw * (c + 0.5)
        const cy = 0.12 + ch * (r + 0.5)
        mk(new THREE.BoxGeometry(cw - 0.04, ch - 0.04, 0.04), cellMat, cx, cy, d / 2 - 0.01)
      }
    }
    if (label) {
      const sw = Math.min(w * 0.75, 1.4)
      const signMat = new THREE.MeshBasicMaterial({ map: signTex(label.text, label.bg, label.fg ?? P.tvText, 384, 112) })
      for (const side of [1, -1] as const) {
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(sw, 0.34), signMat)
        sign.position.set(0, h + 0.2, side * 0.01)
        if (side === -1) sign.rotation.y = Math.PI
        g.add(sign)
      }
    }
    return add(g)
  }

  const dispose = () => {
    cleanups.forEach((fn) => fn())
    S.traverse((o) => {
      const m = o as THREE.Mesh
      if (m.geometry) m.geometry.dispose()
      if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose())
    })
    textures.forEach((t) => t.dispose())
  }

  return { S, M, add, mesh, box, plane, floorPlane, instanced, signTex, doorTex, door, shoeRack, foldingChairGeos, shell, people, animatedPeople, dispose }
}
