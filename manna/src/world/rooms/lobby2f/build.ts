/**
 * 2F 사랑홀 로비 가구 (사용자 영상 기준) — 1F 건물(lobby/build.ts)을 내려 놓은 위에 2F 에만 보이는 것.
 * 로비 양쪽 옆(남·북) 사랑홀 쪽 벽에 큰 TV·나무 장·강대상, 통로 건너 TV 를 보는 모임 의자(앞줄 나무 팔걸이, 뒤 은빛 접이식),
 * 세로 홈 나무 기둥, 남북 끝 벽 흰 접이식 칸막이, 북쪽 끝 세족 청동 조각상, 검은 스탠딩 테이블.
 * 좌표는 이 방(바닥 y=0), 배치는 layout.ts.
 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { PALETTE as P, hex } from '../../palette'
import { canvasTex } from '../tex'
import { EAST_X, END_Z } from '../lobby/layout'
import {
  CHAIR_COL_DZ, CHAIR_ROWS_X, COLUMNS_2F, COLUMN_2F_R, GATHER_Z, H, HIGH_TABLES_2F, HIGH_TABLE_R, LECTERNS_2F, PARTITION_H, PARTITION_X,
  STATUE_2F, TV_2F, TV_CABINET_2F,
} from './layout'

export interface Lobby2FScene {
  root: THREE.Group
  dispose(): void
}

/** 상자 하나 (가운데 x,y,z) — 합치기용 */
const bx = (w: number, h: number, d: number, x: number, y: number, z: number, rx = 0, rz = 0) => {
  const g = new THREE.BoxGeometry(w, h, d)
  if (rx) g.rotateX(rx)
  if (rz) g.rotateZ(rz)
  g.translate(x, y, z)
  return g
}
const cyl = (r: number, h: number, x: number, y: number, z: number, n = 10) => {
  const g = new THREE.CylinderGeometry(r, r, h, n)
  g.translate(x, y, z)
  return g
}
const merge = (gs: THREE.BufferGeometry[]) => {
  const m = mergeGeometries(gs.map((g) => g.toNonIndexed()))!
  gs.forEach((g) => g.dispose())
  return m
}

export function buildLobby2F(): Lobby2FScene {
  const S = new THREE.Group()
  S.name = 'lobby2f'
  const geos: THREE.BufferGeometry[] = []
  const mats: THREE.Material[] = []
  const texs: THREE.Texture[] = []
  const M = (c: string, o?: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial({ color: hex(c), roughness: 0.7, ...o })
    mats.push(m)
    return m
  }
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, ry = 0) => {
    geos.push(geo)
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.rotation.y = ry
    S.add(m)
    return m
  }
  const o3 = new THREE.Object3D()
  const instanced = (geo: THREE.BufferGeometry, mat: THREE.Material, items: { p: [number, number, number]; ry?: number }[]) => {
    geos.push(geo)
    const im = new THREE.InstancedMesh(geo, mat, items.length)
    items.forEach(({ p, ry = 0 }, i) => {
      o3.position.set(...p)
      o3.rotation.set(0, ry, 0)
      o3.updateMatrix()
      im.setMatrixAt(i, o3.matrix)
    })
    im.frustumCulled = false
    S.add(im)
  }

  const wood = M(P.wood, { roughness: 0.55 })
  const woodDeep = M(P.woodDeep, { roughness: 0.6 })
  const gold = M(P.gold, { metalness: 0.6, roughness: 0.35 })
  const black = M(P.foldSeat, { roughness: 0.5 })

  // ===== 양쪽 옆 사랑홀 쪽 벽: 큰 TV + 나무 장 + 강대상 =====
  {
    const tvTex = canvasTex(512, 288, (g, W, Hh) => {
      const grd = g.createLinearGradient(0, 0, W, Hh)
      grd.addColorStop(0, '#13213f'); grd.addColorStop(0.55, '#2c4a7c'); grd.addColorStop(1, '#0d1730')
      g.fillStyle = grd
      g.fillRect(0, 0, W, Hh)
      const glow = g.createRadialGradient(W * 0.68, Hh * 0.4, 4, W * 0.68, Hh * 0.4, Hh * 0.7)
      glow.addColorStop(0, 'rgba(255,240,210,.55)'); glow.addColorStop(1, 'rgba(255,240,210,0)')
      g.fillStyle = glow
      g.fillRect(0, 0, W, Hh)
      g.fillStyle = '#f6efe2'
      g.font = `700 40px 'Gowun Batang', serif`
      g.fillText('사랑홀 2층 로비', 34, Hh - 78)
      g.font = `400 24px 'Gowun Batang', serif`
      g.fillText('예배 중계 · 소그룹 모임', 36, Hh - 40)
    })
    texs.push(tvTex)
    const x = EAST_X - 0.04
    const bezel = M(P.tvBezel, { roughness: 0.4 })
    const screen = new THREE.MeshBasicMaterial({ map: tvTex })
    mats.push(screen)
    const c = TV_CABINET_2F
    for (const z of GATHER_Z) {
      add(new THREE.BoxGeometry(0.07, TV_2F.h + 0.06, TV_2F.w + 0.06), bezel, x, TV_2F.y, z)
      add(new THREE.PlaneGeometry(TV_2F.w, TV_2F.h), screen, x - 0.04, TV_2F.y, z, -Math.PI / 2)
      add(new THREE.BoxGeometry(c.d, c.h, c.w), wood, EAST_X - c.d / 2, c.h / 2, z)
      add(new THREE.BoxGeometry(c.d + 0.04, 0.04, c.w + 0.04), woodDeep, EAST_X - c.d / 2, c.h + 0.02, z)
    }
    // 강대상: 몸통 + 비스듬한 윗판 (서쪽 의자들을 본다)
    for (const [lx, lz] of LECTERNS_2F) {
      add(merge([bx(0.45, 1.02, 0.55, 0, 0.51, 0), bx(0.6, 0.05, 0.62, -0.03, 1.08, 0, 0, -0.25)]), wood, lx, 0, lz)
      add(new THREE.BoxGeometry(0.47, 0.06, 0.57), woodDeep, lx, 0.03, lz)
    }
  }

  // ===== 모임 의자: TV(동, +x) 를 본다 — 의자 앞이 로컬 +z, ry π/2 로 +x =====
  {
    const face = Math.PI / 2
    // 나무 팔걸이 의자 (맨 앞줄)
    const armWood = merge([
      ...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => bx(0.05, 0.46, 0.05, sx * 0.25, 0.23, sz * 0.22))),
      ...[-1, 1].flatMap((sx) => [bx(0.06, 0.05, 0.54, sx * 0.27, 0.68, 0), bx(0.05, 0.22, 0.05, sx * 0.27, 0.57, 0.22)]),
      bx(0.58, 0.52, 0.05, 0, 0.88, -0.25, -0.12),
    ])
    const armCushion = merge([bx(0.48, 0.08, 0.46, 0, 0.5, 0.01), bx(0.44, 0.36, 0.05, 0, 0.86, -0.21, -0.12)])
    const front = GATHER_Z.flatMap((gz) => CHAIR_COL_DZ.map((dz) => ({ p: [CHAIR_ROWS_X[0], 0, gz + dz] as [number, number, number], ry: face })))
    instanced(armWood, M(P.armchairWood, { roughness: 0.55 }), front)
    instanced(armCushion, M(P.cushionBeige, { roughness: 0.9 }), front)
    // 은빛 접이식 의자 (뒤 줄)
    const foldFrame = merge([
      cyl(0.014, 0.46, -0.2, 0.23, 0.19), cyl(0.014, 0.46, 0.2, 0.23, 0.19),
      cyl(0.014, 0.9, -0.2, 0.45, -0.2), cyl(0.014, 0.9, 0.2, 0.45, -0.2),
      bx(0.4, 0.02, 0.02, 0, 0.12, 0.19), bx(0.4, 0.02, 0.02, 0, 0.12, -0.2),
    ])
    const foldSeat = merge([bx(0.42, 0.035, 0.4, 0, 0.46, 0), bx(0.4, 0.2, 0.025, 0, 0.76, -0.21, -0.1)])
    const back = GATHER_Z.flatMap((gz) => CHAIR_ROWS_X.slice(1).flatMap((x) => CHAIR_COL_DZ.map((dz) => ({ p: [x, 0, gz + dz] as [number, number, number], ry: face }))))
    instanced(foldFrame, M(P.foldSteel, { metalness: 0.75, roughness: 0.3 }), back)
    instanced(foldSeat, black, back)
  }

  // ===== 세로 홈 나무 원기둥 (바닥~천장) =====
  {
    const flute = canvasTex(512, 64, (g, W, Hh) => {
      const n = 32, cw = W / n
      for (let i = 0; i < n; i++) {
        const grd = g.createLinearGradient(i * cw, 0, (i + 1) * cw, 0)
        grd.addColorStop(0, P.fluteMid); grd.addColorStop(0.35, P.woodLight); grd.addColorStop(0.7, P.wood); grd.addColorStop(1, P.fluteDark)
        g.fillStyle = grd
        g.fillRect(i * cw, 0, cw, Hh)
      }
    })
    flute.wrapS = THREE.RepeatWrapping
    texs.push(flute)
    const shaftMat = new THREE.MeshStandardMaterial({ map: flute, roughness: 0.5 })
    mats.push(shaftMat)
    const items = COLUMNS_2F.map(([x, z]) => ({ p: [x, 0, z] as [number, number, number] }))
    const shaft = new THREE.CylinderGeometry(COLUMN_2F_R, COLUMN_2F_R, H, 48, 1, true)
    shaft.translate(0, H / 2, 0)
    instanced(shaft, shaftMat, items)
    instanced(cyl(COLUMN_2F_R + 0.08, 0.12, 0, 0.06, 0, 32), woodDeep, items)
    instanced(cyl(COLUMN_2F_R + 0.05, 0.06, 0, H - 0.03, 0, 32), gold, items)
  }

  // ===== 남북 끝 벽: 흰 접이식 칸막이 (1.2m 판, 위에 레일) =====
  {
    const [x0, x1] = PARTITION_X
    const n = Math.round((x1 - x0) / 1.2), pw = (x1 - x0) / n
    const panels: THREE.BufferGeometry[] = []
    const seams: THREE.BufferGeometry[] = []
    for (const s of [-1, 1]) {
      const z = s * (END_Z - 0.1)
      for (let i = 0; i < n; i++) panels.push(bx(pw - 0.03, PARTITION_H, 0.07, x0 + pw * (i + 0.5), PARTITION_H / 2, z))
      seams.push(bx(x1 - x0, PARTITION_H, 0.02, (x0 + x1) / 2, PARTITION_H / 2, s * (END_Z - 0.05)))
      seams.push(bx(x1 - x0 + 0.1, 0.1, 0.12, (x0 + x1) / 2, PARTITION_H + 0.05, z))
    }
    add(merge(panels), M(P.partition, { roughness: 0.85 }))
    add(merge(seams), M(P.partitionSeam, { roughness: 0.85 }))
  }

  // ===== 사랑홀 쪽 벽 가운데: 세족 청동 조각상 (앉은 분의 발을 무릎 꿇고 씻기는 모습, 블록) =====
  {
    const { x, z, w, d, ry } = STATUE_2F
    add(new THREE.BoxGeometry(w, 0.14, d), M(P.plinthDark, { roughness: 0.45 }), x, 0.07, z)
    const b = 0.14 // 받침 윗면
    // 앉은 분 (동쪽, 서쪽을 본다)
    const seated = [
      bx(0.42, 0.42, 0.44, 0.5, b + 0.21, 0), // 돌 의자
      bx(0.3, 0.66, 0.42, 0.52, b + 0.42 + 0.33, 0), // 몸 (옷자락)
      bx(0.2, 0.22, 0.2, 0.5, b + 1.2, 0), // 머리
      bx(0.44, 0.15, 0.36, 0.26, b + 0.5, 0), // 넓적다리
      bx(0.14, 0.42, 0.32, 0.08, b + 0.22, 0), // 정강이
      bx(0.12, 0.42, 0.1, 0.4, b + 0.86, 0.24, 0, -0.5), // 팔
      bx(0.12, 0.42, 0.1, 0.4, b + 0.86, -0.24, 0, -0.5),
    ]
    // 무릎 꿇은 분 (서쪽, 동쪽으로 몸을 숙인다)
    const kneel = [
      bx(0.46, 0.13, 0.34, -0.72, b + 0.07, 0), // 정강이 (바닥에)
      bx(0.16, 0.36, 0.34, -0.5, b + 0.3, 0), // 넓적다리
      bx(0.3, 0.56, 0.4, -0.34, b + 0.66, 0, 0, -0.75), // 숙인 몸
      bx(0.2, 0.2, 0.2, -0.08, b + 0.78, 0), // 숙인 머리
      bx(0.36, 0.09, 0.09, -0.12, b + 0.4, 0.16, 0, -0.6), // 발로 뻗은 팔
      bx(0.36, 0.09, 0.09, -0.12, b + 0.4, -0.16, 0, -0.6),
    ]
    const bronze = M(P.statueBronze, { metalness: 0.55, roughness: 0.42 })
    add(merge([...seated, ...kneel]).rotateY(ry), bronze, x, 0, z)
    // 대야
    add(new THREE.CylinderGeometry(0.2, 0.15, 0.1, 20), bronze, x + 0.08 * Math.cos(ry), b + 0.05, z - 0.08 * Math.sin(ry))
  }

  // ===== 검은 스탠딩 테이블 =====
  {
    const t = merge([cyl(0.24, 0.03, 0, 0.015, 0, 20), cyl(0.03, 1.04, 0, 0.55, 0, 8), cyl(HIGH_TABLE_R, 0.03, 0, 1.08, 0, 24)])
    instanced(t, black, HIGH_TABLES_2F.map(([x, z]) => ({ p: [x, 0, z] as [number, number, number] })))
  }

  return {
    root: S,
    dispose() {
      geos.forEach((g) => g.dispose())
      mats.forEach((m) => m.dispose())
      texs.forEach((t) => t.dispose())
    },
  }
}
