/**
 * B1 화평홀 내부 건축 — three 객체를 직접 만들어 HwapyeongHall 이 <primitive>로 넣는다.
 * 배치는 layout.ts, 색은 palette.ts. 나무 띠·나무문·글자는 foyer 텍스처를 같이 쓴다. 반복 물체는 InstancedMesh.
 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { PALETTE as P, hex } from '../../palette'
import { SLAT_M, makeFoyerTextures } from '../foyer/textures'
import { HWAPYEONG_QT } from '../feat/sojeong/qt/qtGroups'
import {
  CART, CARTS, CEIL, COLUMNS, COLUMN_R, DOORS, HALF_D, HALF_W, PIANO, PODIUM, SCREENS, SKYLIGHT, SPEAKERS, STAGE, TABLE, TABLES,
  WAINSCOT, WHITEBOARD, chairSeats,
} from './layout'

export interface HwapyeongScene {
  root: THREE.Group
  dispose(): void
}

type Item = { p: [number, number, number]; ry?: number; s?: [number, number, number] }

/** 캔버스 텍스처 (반복) */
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

export function buildHwapyeong(): HwapyeongScene {
  const S = new THREE.Group()
  S.name = 'hwapyeong'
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
  /** 세운 평면 (ry 0 이면 +z 를 본다). tile 이 있으면 그 크기(m)로 반복 */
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
  const woodDeep = M(P.woodDeep, { roughness: 0.6 })
  const dark = M(P.steelDark, { roughness: 0.5 })
  const white = M(P.white, { roughness: 0.5 })
  const steel = M(P.steel, { metalness: 0.7, roughness: 0.3 })

  // ===== 바닥: 베이지 카펫 타일 =====
  {
    const carpet = canvasTex(256, 256, (g, W, H) => {
      g.fillStyle = P.carpetBeige
      g.fillRect(0, 0, W, H)
      g.fillStyle = P.carpetBeigeDark
      g.fillRect(0, 0, W / 2, H / 2)
      g.fillRect(W / 2, H / 2, W / 2, H / 2)
      g.globalAlpha = 0.18
      for (let i = 0; i < 1600; i++) {
        g.fillStyle = i % 2 ? P.carpetBeigeDark : P.cream
        g.fillRect(Math.random() * W, Math.random() * H, 2, 2)
      }
    })
    own.push(carpet)
    carpet.repeat.set(W2 / 1.2, D2 / 1.2)
    const f = new THREE.PlaneGeometry(W2, D2)
    f.rotateX(-Math.PI / 2)
    mesh(f, new THREE.MeshStandardMaterial({ map: carpet, roughness: 0.95 }))
  }

  // ===== 벽: 아래 나무 띠 + 위 베이지 천 판넬 (세로 이음매) + 따뜻한 벽 조명 =====
  {
    const fabric = canvasTex(256, 256, (g, W, H) => {
      g.fillStyle = P.fabricBeige
      g.fillRect(0, 0, W, H)
      g.fillStyle = P.fabricSeam
      g.fillRect(0, 0, 3, H)
      g.globalAlpha = 0.08
      for (let i = 0; i < 900; i++) {
        g.fillStyle = i % 2 ? P.fabricSeam : P.cream
        g.fillRect(Math.random() * W, Math.random() * H, 1, 3)
      }
    })
    own.push(fabric)
    const fab = new THREE.MeshStandardMaterial({ map: fabric, roughness: 0.95 })
    const slat = new THREE.MeshStandardMaterial({ map: T.slat, roughness: 0.55 })
    const walls: [number, number, number, number][] = [
      // 길이, x, z, ry
      [W2, 0, -HALF_D, 0],
      [W2, 0, HALF_D, Math.PI],
      [D2, -HALF_W, 0, Math.PI / 2],
      [D2, HALF_W, 0, -Math.PI / 2],
    ]
    for (const [len, x, z, ry] of walls) {
      plane(len, WAINSCOT, slat, x, WAINSCOT / 2, z, ry, { w: SLAT_M, h: SLAT_M })
      plane(len, CEIL - WAINSCOT, fab, x, (CEIL + WAINSCOT) / 2, z, ry, { w: 1.6, h: CEIL - WAINSCOT })
      // 나무 띠 위 몰딩
      const nx = Math.sin(ry), nz = Math.cos(ry)
      box(ry === 0 || ry === Math.PI ? len : 0.06, 0.06, ry === 0 || ry === Math.PI ? 0.06 : len, woodDeep, x + nx * 0.03, WAINSCOT, z + nz * 0.03)
    }
    // 벽 위쪽 따뜻한 빛 자국 (업라이트)
    const glowTex = canvasTex(64, 128, (g, W, H) => {
      const gr = g.createLinearGradient(0, H, 0, 0)
      gr.addColorStop(0, 'rgba(255,236,190,0)')
      gr.addColorStop(1, 'rgba(255,236,190,0.75)')
      g.fillStyle = gr
      g.beginPath()
      g.moveTo(W * 0.3, H)
      g.lineTo(W * 0.7, H)
      g.lineTo(W, 0)
      g.lineTo(0, 0)
      g.fill()
    })
    own.push(glowTex)
    const glow = basic({ map: glowTex, transparent: true, depthWrite: false })
    for (let z = -11; z <= 11; z += 3.6) {
      plane(0.9, 1.9, glow, -HALF_W + 0.02, CEIL - 0.95, z, Math.PI / 2)
      plane(0.9, 1.9, glow, HALF_W - 0.02, CEIL - 0.95, z, -Math.PI / 2)
    }
  }

  // ===== 천장: 흰 평천장 + 매입등 + 가운데 빛 격자 천장 =====
  {
    const c = new THREE.PlaneGeometry(W2, D2)
    c.rotateX(Math.PI / 2)
    mesh(c, M(P.white, { roughness: 0.95 }), 0, CEIL, 0)
    const { x0, x1, z0, z1, nx, nz } = SKYLIGHT
    const cw = (x1 - x0) / nx, cd = (z1 - z0) / nz
    const panels: Item[] = []
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) panels.push({ p: [x0 + cw * (i + 0.5), CEIL - 0.01, z0 + cd * (j + 0.5)] })
    const pg = new THREE.PlaneGeometry(cw - 0.18, cd - 0.18)
    pg.rotateX(Math.PI / 2)
    instanced(pg, basic({ color: hex(P.skylight) }), panels)
    // 격자 틀
    for (let i = 0; i <= nx; i++) box(0.12, 0.08, z1 - z0, dark, x0 + cw * i, CEIL - 0.04, (z0 + z1) / 2)
    for (let j = 0; j <= nz; j++) box(x1 - x0, 0.08, 0.12, dark, (x0 + x1) / 2, CEIL - 0.04, z0 + cd * j)
    const lamps: Item[] = []
    for (let x = -9; x <= 9; x += 1.8)
      for (let z = -12; z <= 12; z += 1.8) {
        if (x > x0 - 0.3 && x < x1 + 0.3 && z > z0 - 0.3 && z < z1 + 0.3) continue
        lamps.push({ p: [x, CEIL - 0.005, z] })
      }
    const dl = new THREE.CircleGeometry(0.09, 12)
    dl.rotateX(Math.PI / 2)
    instanced(dl, basic({ color: hex(P.light) }), lamps)
  }

  // ===== 무대 (서쪽): 낮은 단 + 짙은 나무 벽판 + 스크린 2 + 화이트보드 + 피아노 + 강대상 + 스피커 =====
  {
    const { x0, x1, z0, z1, h } = STAGE
    box(x1 - x0, h, z1 - z0, M(P.wood, { roughness: 0.55 }), (x0 + x1) / 2, h / 2, (z0 + z1) / 2)
    box(0.04, 0.04, z1 - z0, M(P.gold, { metalness: 0.5, roughness: 0.4 }), x1, h, (z0 + z1) / 2)
    // 무대 뒤 벽: 짙은 나무 판 (천 판넬 앞)
    plane(z1 - z0 + 2, CEIL - h - 0.4, M(P.woodDeep, { roughness: 0.6 }), -HALF_W + 0.03, h + (CEIL - h - 0.4) / 2, (z0 + z1) / 2, Math.PI / 2)
    // 스크린 글씨: '순모임 시간' (사용자 요청)
    const s0 = SCREENS[0]
    const screenTex = canvasTex(Math.round(512 * (s0.w / s0.h)), 512, (g, W, H) => {
      g.fillStyle = P.screenWhite
      g.fillRect(0, 0, W, H)
      g.fillStyle = P.woodDeep
      g.fillRect(W * 0.3, H * 0.66, W * 0.4, 4)
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.font = `700 ${Math.round(H * 0.2)}px "Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif`
      g.fillText('순모임 시간', W / 2, H * 0.5)
    })
    screenTex.wrapS = screenTex.wrapT = THREE.ClampToEdgeWrapping
    own.push(screenTex)
    for (const s of SCREENS) {
      box(0.08, s.h + 0.12, s.w + 0.12, dark, -HALF_W + 0.08, s.y + s.h / 2, s.z)
      plane(s.w, s.h, basic({ map: screenTex }), -HALF_W + 0.13, s.y + s.h / 2, s.z, Math.PI / 2)
    }
    const wb = WHITEBOARD
    box(0.05, wb.h + 0.06, wb.w + 0.06, M(P.woodLight), -HALF_W + 0.06, wb.y + wb.h / 2, wb.z)
    plane(wb.w, wb.h, white, -HALF_W + 0.09, wb.y + wb.h / 2, wb.z, Math.PI / 2)
    // 피아노 (검은 그랜드: 상판 + 몸통 + 다리)
    box(1.5, 0.35, 1.4, dark, PIANO.x, h + 0.85, PIANO.z)
    for (const [dx, dz] of [[-0.6, -0.55], [0.6, -0.55], [0, 0.55]]) box(0.1, 0.7, 0.1, dark, PIANO.x + dx, h + 0.35, PIANO.z + dz)
    // 강대상
    box(0.55, 1.1, 0.75, M(P.wood, { roughness: 0.5 }), PODIUM.x, h + 0.55, PODIUM.z)
    box(0.6, 0.04, 0.8, M(P.woodLight, { roughness: 0.4 }), PODIUM.x, h + 1.12, PODIUM.z)
    // 매달린 검은 스피커 (세로로 쌓인 상자)
    for (const [x, z] of SPEAKERS) for (let k = 0; k < 4; k++) box(0.5, 0.26, 0.7, dark, x, 3.6 - k * 0.28, z, k * 0.05)
  }

  // ===== 나무 원기둥 (아래 짙은 받침) =====
  {
    const shaft = new THREE.CylinderGeometry(COLUMN_R, COLUMN_R, CEIL, 40)
    shaft.translate(0, CEIL / 2, 0)
    instanced(shaft, M(P.woodLight, { roughness: 0.5 }), COLUMNS.map(([x, z]) => ({ p: [x, 0, z] })))
    instanced(new THREE.CylinderGeometry(COLUMN_R + 0.04, COLUMN_R + 0.04, 0.12, 40).translate(0, 0.06, 0), dark, COLUMNS.map(([x, z]) => ({ p: [x, 0, z] })))
  }

  // ===== 회색 접이식 의자 (무대 = 서쪽을 본다) =====
  {
    const seats = chairSeats()
    // 로컬: 앞 = -x (서쪽)
    const shell = mergeGeometries([
      new THREE.BoxGeometry(0.45, 0.06, 0.46).translate(0, 0.46, 0),
      new THREE.BoxGeometry(0.06, 0.42, 0.46).translate(0.22, 0.72, 0).rotateZ(0),
    ])!
    const frame = mergeGeometries([
      new THREE.BoxGeometry(0.03, 0.46, 0.03).translate(-0.18, 0.23, -0.2),
      new THREE.BoxGeometry(0.03, 0.46, 0.03).translate(-0.18, 0.23, 0.2),
      new THREE.BoxGeometry(0.03, 0.95, 0.03).translate(0.24, 0.47, -0.2),
      new THREE.BoxGeometry(0.03, 0.95, 0.03).translate(0.24, 0.47, 0.2),
    ])!
    // QT 모임에서 뒤돌아(동쪽을 보고) 앉은 사람의 의자는 같이 돌려 등받이가 등 뒤로 가게 (사용자 요청)
    const turned = new Set(HWAPYEONG_QT.filter((s) => Math.cos(s.ry - Math.PI / 2) > 0.5).map((s) => `${s.x},${s.z}`))
    const items = seats.map(([x, z]): Item => ({ p: [x, 0, z], ry: turned.has(`${x},${z}`) ? Math.PI : 0 }))
    instanced(shell, M(P.chairGrey, { roughness: 0.85 }), items)
    instanced(frame, steel, items)
  }

  // ===== 동쪽: 수납 카트 (쌓인 하얀 접이식 테이블) · 북동 테이블 + 의자 =====
  {
    for (const [x, z] of CARTS) {
      const { w, d, h } = CART
      box(w, 0.06, d, steel, x, 0.15, z)
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.04, h, 0.04, steel, x + sx * (w / 2 - 0.03), h / 2, z + sz * (d / 2 - 0.03))
      for (let k = 0; k < 9; k++) box(w - 0.14, 0.05, d - 0.1, white, x, 0.25 + k * 0.1, z)
    }
    const { w, d, h } = TABLE
    instanced(new THREE.BoxGeometry(w, 0.04, d), white, TABLES.map(([x, z]) => ({ p: [x, h, z] })))
    const legs = TABLES.flatMap(([x, z]) => [-1, 1].flatMap((sx) => [-1, 1].map((sz): Item => ({ p: [x + sx * (w / 2 - 0.06), h / 2, z + sz * (d / 2 - 0.06)] }))))
    instanced(new THREE.BoxGeometry(0.03, h, 0.03), steel, legs)
    const chairs: Item[] = TABLES.flatMap(([x, z]) => [-0.45, 0.45].flatMap((dx) => [
      { p: [x + dx, 0, z - d / 2 - 0.35] as [number, number, number], ry: Math.PI / 2 },
      { p: [x + dx, 0, z + d / 2 + 0.35] as [number, number, number], ry: -Math.PI / 2 },
    ]))
    const seat = mergeGeometries([
      new THREE.BoxGeometry(0.45, 0.06, 0.46).translate(0, 0.46, 0),
      new THREE.BoxGeometry(0.06, 0.42, 0.46).translate(0.22, 0.72, 0),
    ])!
    instanced(seat, M(P.chairGrey, { roughness: 0.85 }), chairs)
  }

  // ===== 출입문 (나무 양문, 안쪽) + 위 초록 비상구 표시 =====
  {
    const doorMat = new THREE.MeshStandardMaterial({ map: T.hallDoor, roughness: 0.55 })
    const exit = basic({ color: hex(P.exitGreen) })
    for (const d of DOORS) {
      const [ax, az] = d.at
      const x = d.wall === 'e' ? HALF_W : ax, z = d.wall === 'n' ? -HALF_D : d.wall === 's' ? HALF_D : az
      const ry = d.wall === 'n' ? 0 : d.wall === 's' ? Math.PI : -Math.PI / 2
      const nx = Math.sin(ry), nz = Math.cos(ry)
      box(2.5, 2.75, 0.08, woodDeep, x + nx * 0.04, 1.375, z + nz * 0.04, ry)
      plane(2.3, 2.6, doorMat, x + nx * 0.09, 1.3, z + nz * 0.09, ry)
      box(0.6, 0.22, 0.05, exit, x + nx * 0.06, 3.05, z + nz * 0.06, ry)
    }
  }

  // ===== 북쪽 벽 TV (영상 왼쪽 벽) =====
  box(1.5, 0.9, 0.06, dark, -4, 2.8, -HALF_D + 0.05)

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
