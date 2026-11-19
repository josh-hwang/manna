/**
 * B1 기쁨홀 내부 건축 — three 객체를 직접 만들어 JoyHall 이 <primitive>로 넣는다.
 * 배치는 layout.ts, 색은 palette.ts. 나무 띠·나무문은 foyer 텍스처를 같이 쓴다. 반복 물체는 InstancedMesh.
 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { PALETTE as P, hex } from '../../palette'
import { SLAT_M, makeFoyerTextures } from '../foyer/textures'
import {
  BEAMS_X, CEIL, CONTROL_DESK, DOORS, DRUM_BOOTH, FOLD_H, HALF_D, HALF_W, PIANO, PODIUM, SCREEN_MAIN, SCREEN_SIDE, SEAT_ROW_X, STAGE,
  STAGE_STEP, WAINSCOT, seats,
} from './layout'

export interface JoyScene {
  root: THREE.Group
  dispose(): void
}

type Item = { p: [number, number, number]; ry?: number; s?: [number, number, number] }

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d')!, w, h)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

export function buildJoy(): JoyScene {
  const S = new THREE.Group()
  S.name = 'joy'
  const T = makeFoyerTextures()
  const own: THREE.Texture[] = []

  const mc = new Map<string, THREE.MeshStandardMaterial>()
  const M = (c: string, o?: THREE.MeshStandardMaterialParameters) => {
    const k = c + (o ? JSON.stringify(o) : '')
    let m = mc.get(k)
    if (!m) mc.set(k, (m = new THREE.MeshStandardMaterial({ color: hex(c), roughness: 0.75, ...o })))
    return m
  }
  const basic = (o: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial(o)
  const add = <O extends THREE.Object3D>(o: O) => (S.add(o), o)
  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0, ry = 0) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.rotation.y = ry
    return add(m)
  }
  const box = (w: number, h: number, d: number, mat: THREE.Material | THREE.Material[], x: number, y: number, z: number, ry = 0) =>
    mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, ry)
  const uvScale = <G extends THREE.BufferGeometry>(g: G, sx: number, sy: number) => {
    const a = g.attributes.uv as THREE.BufferAttribute
    for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * sx, a.getY(i) * sy)
    return g
  }
  const plane = (w: number, h: number, mat: THREE.Material, x: number, y: number, z: number, ry = 0, tile?: { w: number; h: number }) =>
    mesh(tile ? uvScale(new THREE.PlaneGeometry(w, h), w / tile.w, h / tile.h) : new THREE.PlaneGeometry(w, h), mat, x, y, z, ry)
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

  const W2 = HALF_W * 2, D2 = HALF_D * 2
  const black = M(P.steelDark, { roughness: 0.6 })
  const woodDeep = M(P.woodDeep, { roughness: 0.6 })
  const woodStage = M(P.wood, { roughness: 0.45 })
  const white = M(P.white, { roughness: 0.5 })
  const steel = M(P.steel, { metalness: 0.7, roughness: 0.3 })
  const glass = new THREE.MeshStandardMaterial({ color: hex(P.glass), transparent: true, opacity: 0.28, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false })

  // ===== 바닥: 회색 카펫 =====
  {
    const carpet = canvasTex(128, 128, (g, W, H) => {
      g.fillStyle = P.carpetGrey
      g.fillRect(0, 0, W, H)
      g.globalAlpha = 0.25
      for (let i = 0; i < 900; i++) {
        g.fillStyle = i % 2 ? P.carpetFleck : P.carpetDark
        g.fillRect(Math.random() * W, Math.random() * H, 1.5, 1.5)
      }
    })
    own.push(carpet)
    carpet.repeat.set(W2 / 1.5, D2 / 1.5)
    const f = new THREE.PlaneGeometry(W2, D2)
    f.rotateX(-Math.PI / 2)
    mesh(f, new THREE.MeshStandardMaterial({ map: carpet, roughness: 0.95 }))
  }

  // ===== 벽: 베이지 각진 흡음 판넬 (세로 접힘 + 아래 다이아몬드 접힘) + 아래 나무 띠 =====
  {
    const panel = canvasTex(256, 512, (g, W, H) => {
      // 세로 판 하나 (폭 = W): 왼쪽 밝은 면 / 오른쪽 그늘 면, 아래는 삼각 접힘
      g.fillStyle = P.fabricBeige
      g.fillRect(0, 0, W, H)
      g.fillStyle = P.fabricSeam
      g.globalAlpha = 0.35
      g.fillRect(W / 2, 0, W / 2, H)
      g.globalAlpha = 0.5
      const fy = H * (1 - FOLD_H / (CEIL - WAINSCOT))
      g.beginPath()
      g.moveTo(0, H); g.lineTo(W / 2, fy); g.lineTo(W, H); g.closePath()
      g.fillStyle = P.cream
      g.fill()
      g.globalAlpha = 1
      g.fillStyle = P.fabricSeam
      g.fillRect(0, 0, 2, H)
    })
    own.push(panel)
    const pm = new THREE.MeshStandardMaterial({ map: panel, roughness: 0.95 })
    const slat = new THREE.MeshStandardMaterial({ map: T.slat, roughness: 0.55 })
    const walls: [number, number, number, number][] = [
      [W2, 0, -HALF_D, 0],
      [W2, 0, HALF_D, Math.PI],
      [D2, -HALF_W, 0, Math.PI / 2],
      [D2, HALF_W, 0, -Math.PI / 2],
    ]
    for (const [len, x, z, ry] of walls) {
      plane(len, WAINSCOT, slat, x, WAINSCOT / 2, z, ry, { w: SLAT_M, h: SLAT_M })
      plane(len, CEIL - WAINSCOT, pm, x, (CEIL + WAINSCOT) / 2, z, ry, { w: 1.4, h: CEIL - WAINSCOT })
    }
    // 무대 벽 가운데 매끈한 판 (스크린 뒤)
    plane(10, CEIL - STAGE.h, M(P.stone, { roughness: 0.6 }), HALF_W - 0.02, STAGE.h + (CEIL - STAGE.h) / 2, SCREEN_MAIN.z, -Math.PI / 2)
  }

  // ===== 천장: 검은 노출 천장 + 검은 보 + 매입등 격자 + 매달린 프로젝터 =====
  {
    const c = new THREE.PlaneGeometry(W2, D2)
    c.rotateX(Math.PI / 2)
    mesh(c, black, 0, CEIL, 0)
    for (const x of BEAMS_X) box(0.35, 0.45, D2, M(P.dark, { roughness: 0.7 }), x, CEIL - 0.22, 0)
    const lamps: Item[] = []
    for (let x = -9.5; x <= 9.5; x += 1.5)
      for (let z = -13; z <= 13; z += 2) if (!BEAMS_X.some((b) => Math.abs(b - x) < 0.4)) lamps.push({ p: [x, CEIL - 0.005, z] })
    const dl = new THREE.CircleGeometry(0.1, 12)
    dl.rotateX(Math.PI / 2)
    instanced(dl, basic({ color: hex(P.light) }), lamps)
    // 프로젝터 (매달린 흰 상자) + 무대 쪽 매달린 스피커
    for (const [x, z] of [[-2, -7], [-2, 7], [2, 0]] as const) {
      box(0.04, 0.8, 0.04, steel, x, CEIL - 0.4, z)
      box(0.55, 0.22, 0.45, white, x, CEIL - 0.9, z)
    }
    for (const z of [-5.5, 5.5]) {
      box(0.04, 1, 0.04, steel, 5.5, CEIL - 0.5, z)
      for (let k = 0; k < 3; k++) box(0.55, 0.42, 0.55, black, 5.5, CEIL - 1.2 - k * 0.44, z + (k - 1) * 0.6)
    }
  }

  // ===== 무대 (동쪽): 넓은 나무 단 + 앞 낮은 단 + 옆 계단 + 피아노 + 투명 드럼 부스 + 강대상 + 스크린 =====
  {
    const { x0, x1, z0, z1, h } = STAGE
    box(x1 - x0, h, z1 - z0, woodStage, (x0 + x1) / 2, h / 2, (z0 + z1) / 2)
    box(0.04, h, z1 - z0, M(P.cream, { roughness: 0.7 }), x0 + 0.02, h / 2, (z0 + z1) / 2) // 앞면 띠
    const st = STAGE_STEP
    box(st.x1 - st.x0, st.h, st.z1 - st.z0, woodDeep, (st.x0 + st.x1) / 2, st.h / 2, (st.z0 + st.z1) / 2)
    // 그랜드피아노
    box(1.6, 0.35, 1.5, black, PIANO.x, h + 0.85, PIANO.z)
    for (const [dx, dz] of [[-0.65, -0.6], [0.65, -0.6], [0, 0.6]]) box(0.1, 0.7, 0.1, black, PIANO.x + dx, h + 0.35, PIANO.z + dz)
    // 투명 드럼 부스 (나무 받침 + 투명 원통)
    const d = DRUM_BOOTH
    mesh(new THREE.CylinderGeometry(d.r, d.r, 0.35, 40), M(P.woodLight, { roughness: 0.5 }), d.x, h + 0.175, d.z)
    mesh(new THREE.CylinderGeometry(d.r, d.r, d.h, 40, 1, true), glass, d.x, h + 0.35 + d.h / 2, d.z)
    for (const [dx, dz] of [[0.3, -0.3], [-0.2, 0.4], [0.5, 0.4]]) mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.3, 16), black, d.x + dx, h + 0.7, d.z + dz)
    // 강대상
    box(0.6, 1.15, 0.8, M(P.wood, { roughness: 0.5 }), PODIUM.x, h + 0.575, PODIUM.z)
    box(0.66, 0.04, 0.86, M(P.woodLight, { roughness: 0.4 }), PODIUM.x, h + 1.17, PODIUM.z)
    // 무대 위 흰 보면대·의자 몇
    for (const [x, z] of [[7.8, -6.8], [6.8, -6.2], [6.4, 3]] as const) box(0.5, 0.05, 0.5, black, x, h + 0.45, z)
    // 스크린: 무대 벽 가운데 + 북·남 벽
    const sm = SCREEN_MAIN
    box(0.06, sm.h + 0.1, sm.w + 0.1, black, HALF_W - 0.05, sm.y + sm.h / 2, sm.z)
    plane(sm.w, sm.h, basic({ color: hex(P.screenWhite) }), HALF_W - 0.09, sm.y + sm.h / 2, sm.z, -Math.PI / 2)
    const ss = SCREEN_SIDE
    for (const s of [-1, 1]) {
      box(ss.w + 0.1, ss.h + 0.1, 0.06, black, ss.x, ss.y + ss.h / 2, s * (HALF_D - 0.05))
      plane(ss.w, ss.h, basic({ color: hex(P.screenWhite) }), ss.x, ss.y + ss.h / 2, s * (HALF_D - 0.09), s < 0 ? 0 : Math.PI)
    }
  }

  // ===== 짙은 회색 극장 의자 (나무 팔걸이), 무대(동쪽)를 본다 =====
  {
    const all = seats()
    // 로컬: 앞 = +x (동쪽), 등받이 -x
    const cushion = mergeGeometries([
      new THREE.BoxGeometry(0.5, 0.12, 0.52).translate(0.02, 0.44, 0),
      new THREE.BoxGeometry(0.12, 0.62, 0.52).translate(-0.24, 0.8, 0),
    ])!
    instanced(cushion, M(P.chairGrey, { roughness: 0.85 }), all.map(([x, z]) => ({ p: [x, 0, z] })))
    instanced(new THREE.BoxGeometry(0.46, 0.38, 0.06).translate(-0.02, 0.19, 0), black, all.map(([x, z]) => ({ p: [x, 0, z + 0.29] })))
    instanced(new THREE.BoxGeometry(0.42, 0.04, 0.06), M(P.woodLight, { roughness: 0.45 }), all.map(([x, z]) => ({ p: [x, 0.66, z + 0.29] })))
    void SEAT_ROW_X
  }

  // ===== 입구 쪽 조정실 데스크 (나무 띠) =====
  {
    const c = CONTROL_DESK
    const w = c.x1 - c.x0, d = c.z1 - c.z0
    box(w, 1.05, d, new THREE.MeshStandardMaterial({ map: T.slat, roughness: 0.55 }), (c.x0 + c.x1) / 2, 0.525, (c.z0 + c.z1) / 2)
    box(w + 0.06, 0.04, d + 0.06, M(P.woodLight, { roughness: 0.4 }), (c.x0 + c.x1) / 2, 1.07, (c.z0 + c.z1) / 2)
    box(0.5, 0.35, 0.05, black, (c.x0 + c.x1) / 2, 1.3, c.z0 + 0.5)
  }

  // ===== 출입문 (나무 양문, 서쪽 벽) + 초록 비상구 표시 =====
  {
    const doorMat = new THREE.MeshStandardMaterial({ map: T.hallDoor, roughness: 0.55 })
    const exit = basic({ color: hex(P.exitGreen) })
    for (const dr of DOORS) {
      const z = dr.at[1]
      box(0.08, 2.75, 2.5, woodDeep, -HALF_W + 0.04, 1.375, z)
      plane(2.3, 2.6, doorMat, -HALF_W + 0.09, 1.3, z, Math.PI / 2)
      box(0.05, 0.22, 0.6, exit, -HALF_W + 0.06, 3.05, z)
    }
  }

  return {
    root: S,
    dispose() {
      S.traverse((o) => {
        const m = o as THREE.Mesh
        if (m.geometry) m.geometry.dispose()
        if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose())
        if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose()
      })
      own.forEach((t) => t.dispose())
      T.dispose()
    },
  }
}
