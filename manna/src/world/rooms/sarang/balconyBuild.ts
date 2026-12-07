/**
 * 사랑홀 2층·3층 발코니 그리기 (사용자 영상 IMG_7576) — buildSarangHall 이 부른다 (1층에서도 보이고, 2층 방은 사랑홀을 내려 놓고 쓴다).
 * 계단식 단(카펫 디딤판 + 원목 챌판 + 금속 단 끝), 2층 장의자, 가로 통로 노랑·검정 띠와 큰 베이지 돌기둥,
 * 3층 나무 단 + 주황 쿠션 의자, 맨 뒤 회색 벽 + 접이식 의자 + 비상구 문, 가로 통로 양끝 옆벽 출입구 계단(2층 로비 문),
 * 물결 천장판 + 매입등, 천장에 매단 TV. 배치는 balcony.ts, 색은 palette.ts.
 */
import * as THREE from 'three'
import { PALETTE as P, hex } from '../../palette'
import { canvasTex } from '../tex'
import {
  BACK, CROSS, EXIT_X, FLAT_END, FOLDING_X, HANGING_TVS, RAKE, SEAT_ROWS, SIDE_EXIT, SLAB_Y, STONE_COLUMNS, STONE_COLUMN_R,
  UPPER, WALL_Z, balconyY, frontZ,
} from './balcony'
import { JOG_Z, SIDE_BALCONY_Z0, SIDE_FRONT_X, SIDE_WALL_X } from './layout'

const CEIL_Y = 16.84
const XW = 23.9

export function buildBalcony(S: THREE.Group, T: { carpet: THREE.Texture }) {
  const mats = new Map<string, THREE.MeshStandardMaterial>()
  const M = (c: string, o?: THREE.MeshStandardMaterialParameters) => {
    const k = c + (o ? JSON.stringify(o) : '')
    let m = mats.get(k)
    if (!m) mats.set(k, (m = new THREE.MeshStandardMaterial({ color: hex(c), roughness: 0.75, ...o })))
    return m
  }
  const box = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)
    m.position.set(x, y, z)
    m.rotation.set(rx, ry, 0)
    S.add(m)
    return m
  }
  const o3 = new THREE.Object3D()
  const instanced = (geo: THREE.BufferGeometry, mat: THREE.Material, items: { p: [number, number, number]; s?: [number, number, number]; ry?: number }[]) => {
    if (!items.length) return
    const im = new THREE.InstancedMesh(geo, mat, items.length)
    items.forEach(({ p, s = [1, 1, 1], ry = 0 }, i) => {
      o3.position.set(...p)
      o3.rotation.set(0, ry, 0)
      o3.scale.set(...s)
      o3.updateMatrix()
      im.setMatrixAt(i, o3.matrix)
    })
    im.frustumCulled = false
    S.add(im)
  }
  const unit = () => new THREE.BoxGeometry(1, 1, 1)

  const carpetMat = new THREE.MeshStandardMaterial({ map: T.carpet, roughness: 0.95 })
  const riser = M(P.balRiser, { roughness: 0.55 })
  const nose = M(P.balNose, { metalness: 0.5, roughness: 0.35 })
  const platform = M(P.balPlatform, { roughness: 0.5 })
  const hazard = canvasTex(256, 32, (g, W, H) => {
    g.fillStyle = P.tactileYellow
    g.fillRect(0, 0, W, H)
    g.fillStyle = P.balFoldSeat
    for (let x = -H; x < W + H; x += 32) {
      g.beginPath(); g.moveTo(x, H); g.lineTo(x + 14, H); g.lineTo(x + 14 + H, 0); g.lineTo(x + H, 0); g.closePath(); g.fill()
    }
  }, [12, 1])
  const hazardMat = new THREE.MeshStandardMaterial({ map: hazard, roughness: 0.7 })

  /** 단 하나: x0..x1, z0..z1, 윗면 y (발코니 판 기준). 카펫(또는 나무) 윗면 + 원목 챌판 몸통 + 앞 끝 금속 띠 */
  const step = (x0: number, x1: number, z0: number, z1: number, y: number, top: THREE.Material = carpetMat, noseMat: THREE.Material = nose) => {
    if (x1 - x0 < 0.05 || z1 - z0 < 0.05 || y <= 0) return
    box(x1 - x0, y, z1 - z0, riser, (x0 + x1) / 2, SLAB_Y + y / 2, (z0 + z1) / 2)
    box(x1 - x0, 0.02, z1 - z0, top, (x0 + x1) / 2, SLAB_Y + y + 0.01, (z0 + z1) / 2)
    box(x1 - x0, 0.03, 0.06, noseMat, (x0 + x1) / 2, SLAB_Y + y + 0.02, z0 + 0.03)
  }

  // ===== 2층 계단식 단: 앞 난간 곡선 뒤만 (0.5m 띠로 잘라 곡선을 따른다) =====
  for (let k = 1; k < RAKE.rows; k++) {
    const z0 = RAKE.z0 + k * RAKE.d, z1 = z0 + RAKE.d, y = k * RAKE.rise
    for (let x = -SIDE_WALL_X; x < SIDE_WALL_X - 0.01; x += 0.5) {
      const xm = x + 0.25
      const zs = Math.max(z0, frontZ(xm) + 0.15)
      // 옛 옆벽 바깥은 벽이 꺾이는 곳까지만. 높이는 balconyY (옆 줄 앞 공간은 평지)
      const h = balconyY(xm, z0 + 0.1)
      step(x, Math.min(x + 0.5, SIDE_WALL_X), zs, Math.abs(xm) > XW ? Math.min(z1, JOG_Z) : z1, h || (Math.abs(xm) > SIDE_FRONT_X ? 0 : y))
    }
  }
  // 옆 앞 공간(평지) 카펫
  for (const s of [-1, 1]) box(SIDE_WALL_X - SIDE_FRONT_X, 0.02, FLAT_END - SIDE_BALCONY_Z0, carpetMat, s * (SIDE_FRONT_X + SIDE_WALL_X) / 2, SLAB_Y + 0.01, (SIDE_BALCONY_Z0 + FLAT_END) / 2)
  // 가로 통로 (앞 끝 노랑·검정 띠)
  step(-XW, XW, CROSS.z0, CROSS.z1, CROSS.y, carpetMat, hazardMat)
  // 3층 나무 단
  for (let k = 0; k < UPPER.rows; k++) {
    const z0 = UPPER.z0 + k * UPPER.d
    step(-XW, XW, z0, z0 + UPPER.d, CROSS.y + (k + 1) * UPPER.rise, platform, hazardMat)
  }
  // 맨 뒤 통로 (양끝 계단실 자리는 비운다)
  step(-XW, XW, BACK.z0, WALL_Z, BACK.y)

  const woodWall = M(P.balWoodWall, { roughness: 0.6 })
  const handrail = M(P.balHandrail, { roughness: 0.45 })

  // ===== 2층 옆문: 벽 너머 홈으로 계단을 내려가 끝 문 (→ 2층 로비) =====
  {
    const { z, w, x0, x1, steps, run, rise } = SIDE_EXIT
    const topY = SIDE_EXIT.y + 2.7
    for (const s of [-1, 1]) {
      for (let i = 1; i <= steps; i++) {
        const a = x0 + (i - 1) * run, b = i === steps ? x1 : x0 + i * run
        const y = SIDE_EXIT.y - i * rise
        const cx = s * (a + b) / 2
        box(b - a, y, w, riser, cx, SLAB_Y + y / 2, z)
        box(b - a, 0.02, w, carpetMat, cx, SLAB_Y + y + 0.01, z)
        box(0.06, 0.03, w, nose, s * (a + 0.03), SLAB_Y + y + 0.02, z) // 단 끝 (위쪽 가장자리)
      }
      // 양옆 나무 벽 · 천장 · 끝 벽 (문은 Sarang2F 가 단다)
      for (const dz of [-1, 1]) box(x1 - x0 + 0.15, topY + 0.1, 0.15, woodWall, s * (x0 + x1) / 2, SLAB_Y + topY / 2, z + dz * (w / 2 + 0.075))
      box(x1 - x0 + 0.15, 0.12, w + 0.3, M(P.balWave, { roughness: 0.85 }), s * (x0 + x1) / 2, SLAB_Y + topY + 0.06, z)
      box(0.15, topY + 0.1, w + 0.3, woodWall, s * (x1 + 0.075), SLAB_Y + topY / 2, z)
      // 벽 손잡이 (계단 따라 내려간다)
      const run6 = x1 - x0 - 0.3, drop = rise * steps
      const hr = box(Math.hypot(run6, drop), 0.07, 0.07, handrail, s * (x0 + run6 / 2), SLAB_Y + SIDE_EXIT.y - drop / 2 + 0.9, z - w / 2 + 0.08)
      hr.rotation.z = -s * Math.atan2(drop, run6)
      // 출입구 위 비상구 표시 (사랑홀 쪽)
      box(0.06, 0.28, 0.7, new THREE.MeshBasicMaterial({ color: hex(P.exitGreen) }), s * (x0 - 0.05), SLAB_Y + topY + 0.3, z)
    }
  }

  // ===== 2층 장의자 (짙은 갈색 광택) / 3층 주황 쿠션 의자 =====
  const pews = SEAT_ROWS.filter((r) => r.kind === 'pew')
  const pewM = M(P.balPew, { roughness: 0.3, metalness: 0.05 })
  instanced(unit(), pewM, pews.map((r) => ({ p: [(r.x0 + r.x1) / 2, SLAB_Y + r.y + 0.45, r.z + 0.55], s: [r.x1 - r.x0, 0.08, 0.45] })))
  instanced(unit(), pewM, pews.map((r) => ({ p: [(r.x0 + r.x1) / 2, SLAB_Y + r.y + 0.78, r.z + 0.84], s: [r.x1 - r.x0, 0.66, 0.07] })))
  instanced(unit(), M(P.balPewEnd, { roughness: 0.35 }), pews.flatMap((r) => [r.x0, r.x1].map((x) => ({ p: [x, SLAB_Y + r.y + 0.5, r.z + 0.62] as [number, number, number], s: [0.07, 1, 0.62] as [number, number, number] }))))
  const chairs: [number, number, number][] = []
  for (const r of SEAT_ROWS.filter((q) => q.kind === 'chair'))
    for (let x = r.x0 + 0.3; x <= r.x1 - 0.25; x += 0.56) chairs.push([x, SLAB_Y + r.y, r.z + 0.6])
  instanced(unit(), M(P.balChair, { roughness: 0.4 }), chairs.map(([x, y, z]) => ({ p: [x, y + 0.47, z], s: [0.46, 0.08, 0.44] })))
  instanced(unit(), M(P.balChair, { roughness: 0.4 }), chairs.map(([x, y, z]) => ({ p: [x, y + 0.82, z + 0.22], s: [0.44, 0.5, 0.07] })))
  const legs = new THREE.BoxGeometry(0.03, 0.45, 0.03)
  const legItems = chairs.flatMap(([x, y, z]) => [[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.2], [0.2, 0.2]].map(([dx, dz]) => ({ p: [x + dx, y + 0.225, z + dz] as [number, number, number] })))
  instanced(legs, M(P.balChrome, { metalness: 0.8, roughness: 0.25 }), legItems)

  // ===== 가로 통로 큰 베이지 돌기둥 (천장까지) =====
  const colH = CEIL_Y - (SLAB_Y + CROSS.y)
  for (const [x, z] of STONE_COLUMNS) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(STONE_COLUMN_R, STONE_COLUMN_R, colH, 32), M(P.balStone, { roughness: 0.55 }))
    c.position.set(x, SLAB_Y + CROSS.y + colH / 2, z)
    S.add(c)
    const base = new THREE.Mesh(new THREE.CylinderGeometry(STONE_COLUMN_R + 0.06, STONE_COLUMN_R + 0.08, 0.12, 32), M(P.balRiser))
    base.position.set(x, SLAB_Y + CROSS.y + 0.06, z)
    S.add(base)
  }

  // ===== 맨 뒤: 회색 벽 · 접이식 의자 줄 · 비상구 문 =====
  const backY = SLAB_Y + BACK.y
  const gray = new THREE.Mesh(new THREE.PlaneGeometry(2 * XW, 3.4), M(P.balGrayWall, { roughness: 0.9 }))
  gray.position.set(0, backY + 1.7, WALL_Z - 0.03)
  gray.rotation.y = Math.PI
  S.add(gray)
  for (const x of EXIT_X) {
    box(1.6, 2.3, 0.08, M(P.balWoodWall, { roughness: 0.55 }), x, backY + 1.15, WALL_Z - 0.06)
    box(0.05, 0.45, 0.05, nose, x + 0.6, backY + 1.05, WALL_Z - 0.12)
    box(0.7, 0.28, 0.06, new THREE.MeshBasicMaterial({ color: hex(P.exitGreen) }), x, backY + 2.65, WALL_Z - 0.06)
  }
  const folds: [number, number][] = []
  for (let x = -FOLDING_X + 0.3; x <= FOLDING_X - 0.3; x += 0.55) if (EXIT_X.every((e) => Math.abs(x - e) > 1.1)) folds.push([x, WALL_Z - 0.4])
  instanced(unit(), M(P.balFoldSeat, { roughness: 0.5 }), folds.map(([x, z]) => ({ p: [x, backY + 0.46, z], s: [0.42, 0.04, 0.4] })))
  instanced(unit(), M(P.balFoldSeat, { roughness: 0.5 }), folds.map(([x, z]) => ({ p: [x, backY + 0.75, z + 0.2], s: [0.4, 0.24, 0.03] })))
  instanced(new THREE.BoxGeometry(0.025, 0.9, 0.025), M(P.balChrome, { metalness: 0.8, roughness: 0.25 }),
    folds.flatMap(([x, z]) => [-0.19, 0.19].map((dx) => ({ p: [x + dx, backY + 0.45, z + 0.1] as [number, number, number] }))))

  // ===== 물결 천장판 + 매입등 (발코니 위) · 3층 위 비스듬한 판 =====
  const wave = M(P.balWave, { roughness: 0.85, side: THREE.DoubleSide })
  const lamps: { p: [number, number, number] }[] = []
  for (let z = 12.4, i = 0; z < WALL_Z - 0.8; z += 1.6, i++) {
    box(2 * XW, 0.06, 1.7, wave, 0, CEIL_Y - 0.55 - (z > 26 ? (z - 26) * 0.25 : 0), z + 0.8, i % 2 ? 0.2 : -0.2)
    for (let x = -22; x <= 22; x += 1.6) lamps.push({ p: [x + (i % 2) * 0.8, CEIL_Y - 0.75 - (z > 26 ? (z - 26) * 0.25 : 0), z + 1.6] })
  }
  const disc = new THREE.CircleGeometry(0.08, 12)
  disc.rotateX(Math.PI / 2)
  instanced(disc, new THREE.MeshBasicMaterial({ color: hex(P.balLamp), side: THREE.DoubleSide }), lamps)

  // ===== 천장에 매단 TV (발코니 사람들을 본다) =====
  const tvTex = canvasTex(256, 144, (g, W, H) => {
    const grd = g.createLinearGradient(0, 0, W, H)
    grd.addColorStop(0, P.balTv); grd.addColorStop(1, P.balPewEnd)
    g.fillStyle = grd
    g.fillRect(0, 0, W, H)
    g.fillStyle = P.balLamp
    g.font = "700 22px 'Gowun Batang', serif"
    g.textAlign = 'center'
    g.fillText('사랑홀 예배', W / 2, H / 2 + 8)
  })
  for (const [x, z] of HANGING_TVS) {
    const y = SLAB_Y + 7.2
    box(2.5, 1.45, 0.12, M(P.balFoldSeat), x, y, z)
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(2.36, 1.32), new THREE.MeshBasicMaterial({ map: tvTex }))
    scr.position.set(x, y, z + 0.065)
    S.add(scr)
    box(0.05, CEIL_Y - y - 0.7, 0.05, nose, x - 0.8, (y + 0.7 + CEIL_Y) / 2, z)
    box(0.05, CEIL_Y - y - 0.7, 0.05, nose, x + 0.8, (y + 0.7 + CEIL_Y) / 2, z)
  }
}
