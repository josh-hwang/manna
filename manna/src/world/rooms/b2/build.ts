/**
 * B2 식당 · 로비 복도 건축 — 지하2층 도면도.png + 원형카페에서...mp4 + 지하2층 식당 및 비전홀.mp4 재현.
 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { PALETTE as P, hex } from '../../palette'
import {
  B2_CLOSED_DOORS, B2_ROOM_DOORS, B2_STAIRS, CAFETERIA_PILLAR, CAFETERIA_PILLARS, CEIL, CORRIDOR_BENCHES,
  DINING_TABLES, DINING_TABLE_SIZE, DINING_WING, DREAM_CORE_R, EAST_CORR, HALF_DOWN_STAIRS, HALF_DROP_Y, NORTH_CORR,
  RING_OUT_R, SOUTH_EAST_PASS, STAIR_RIM_R, VESTIBULE, polar,
} from './layout'
import { TILE_M, makeB2Textures } from './textures'
import { addGlassReflection } from '../feat/sojeong/glassReflect'

export interface B2Scene {
  root: THREE.Group
  dispose(): void
}

const rad = (d: number) => (d * Math.PI) / 180

export function buildB2(): B2Scene {
  const S = new THREE.Group()
  S.name = 'b2'
  const T = makeB2Textures()
  const disposables: THREE.Texture[] = []

  const mc = new Map<string, THREE.MeshStandardMaterial>()
  const M = (c: string, o?: THREE.MeshStandardMaterialParameters) => {
    const k = c + (o ? JSON.stringify(o) : '')
    let m = mc.get(k)
    if (!m) mc.set(k, (m = new THREE.MeshStandardMaterial({ color: hex(c), roughness: 0.75, ...o })))
    return m
  }
  const add = <O extends THREE.Object3D>(o: O, p: THREE.Object3D = S) => (p.add(o), o)
  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, ry = 0) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.rotation.y = ry
    return add(m)
  }
  const box = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, ry = 0) =>
    mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, ry)
  const uvScale = <G extends THREE.BufferGeometry>(g: G, sx: number, sy: number) => {
    const a = g.attributes.uv as THREE.BufferAttribute
    for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * sx, a.getY(i) * sy)
    return g
  }
  const uvWall = <G extends THREE.BufferGeometry>(g: G, w: number, h: number, yCenter: number, tileX: number) => {
    const a = g.attributes.uv as THREE.BufferAttribute
    for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * (w / tileX), (yCenter + (a.getY(i) - 0.5) * h) / CEIL)
    return g
  }
  const plane = (w: number, h: number, mat: THREE.Material, x: number, y: number, z: number, ry = 0, tile?: number) =>
    mesh(tile ? uvWall(new THREE.PlaneGeometry(w, h), w, h, y, tile) : new THREE.PlaneGeometry(w, h), mat, x, y, z, ry)
  const floorPlane = (w: number, d: number, mat: THREE.Material, x: number, y: number, z: number, tile = TILE_M) => {
    const g = uvScale(new THREE.PlaneGeometry(w, d), w / tile, d / tile)
    g.rotateX(-Math.PI / 2)
    return mesh(g, mat, x, y, z)
  }
  const o3 = new THREE.Object3D()
  type Item = { p: [number, number, number]; ry?: number; s?: [number, number, number] }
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
  const rep = (t: THREE.Texture, rx: number, ry: number) => {
    const c = t.clone()
    c.needsUpdate = true
    c.repeat.set(rx, ry)
    disposables.push(c)
    return c
  }
  const arcGeo = (r: number, b0: number, b1: number, y0: number, y1: number, outward = false) => {
    const n = Math.max(2, Math.ceil(Math.abs(b1 - b0) / 3))
    const pos: number[] = [], uv: number[] = [], idx: number[] = []
    for (let i = 0; i <= n; i++) {
      const t = i / n
      const [x, z] = polar(b0 + (b1 - b0) * t, r)
      pos.push(x, y0, z, x, y1, z)
      uv.push(t, y0 / CEIL, t, y1 / CEIL)
      if (i > 0) {
        const a = (i - 1) * 2, b = a + 1, c = a + 2, d = a + 3
        if (outward) idx.push(a, d, c, a, b, d)
        else idx.push(a, c, d, a, d, b)
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.setIndex(idx)
    g.computeVertexNormals()
    return g
  }

  const cafeFloorMat = new THREE.MeshStandardMaterial({ map: T.cafeFloor, roughness: 0.55, metalness: 0.03, polygonOffset: true, polygonOffsetFactor: -2 })
  const woodCorrFloorMat = new THREE.MeshStandardMaterial({ map: T.woodCorrFloor, roughness: 0.45, metalness: 0.04, polygonOffset: true, polygonOffsetFactor: -3 })
  const corrFloorMat = new THREE.MeshStandardMaterial({ map: T.corridorFloor, roughness: 0.55 })
  const wallMat = new THREE.MeshStandardMaterial({ map: T.beigeWall, roughness: 0.88 })
  const tileWallMat = new THREE.MeshStandardMaterial({ map: T.corrTileWall, roughness: 0.82 })
  const woodWallMat = new THREE.MeshStandardMaterial({ map: T.woodWall, roughness: 0.65 })
  const creamWall = M(P.cream, { roughness: 0.9 })
  const ceilMat = M(P.cream, { roughness: 0.95 })
  const steel = M(P.steel, { metalness: 0.7, roughness: 0.3 })
  const wood = M(P.wood, { roughness: 0.55 })

  const restDoorM = new THREE.MeshBasicMaterial({ map: T.restroomDoorM })
  const restDoorF = new THREE.MeshBasicMaterial({ map: T.restroomDoorF })
  const toiletSignMat = new THREE.MeshBasicMaterial({ map: T.toiletSign })
  const restroomPair = (
    xMen: number, xWomen: number, yBase: number, z: number, ry: number,
    doorW: number, doorH: number, showHeader = true,
  ) => {
    const zSign = z + Math.cos(ry) * 0.02
    plane(doorW, doorH, restDoorM, xMen, yBase + doorH / 2, z, ry).name = 'restroom-door-m'
    plane(doorW, doorH, restDoorF, xWomen, yBase + doorH / 2, z, ry).name = 'restroom-door-f'
    if (showHeader) plane(1.5, 0.44, toiletSignMat, (xMen + xWomen) / 2, yBase + doorH + 0.36, zSign, ry)
  }

  // ===== 바닥 · 천장 =====
  {
    const ringFloor = new THREE.RingGeometry(DREAM_CORE_R, RING_OUT_R, 72, 1, rad(90 - 335), rad(170)).rotateX(-Math.PI / 2)
    add(new THREE.Mesh(ringFloor, corrFloorMat))
    const ringCeil = new THREE.RingGeometry(DREAM_CORE_R, RING_OUT_R, 72, 1, rad(90 - 335), rad(170)).rotateX(-Math.PI / 2).translate(0, CEIL, 0)
    const doubleCeilMat = ceilMat.clone()
    doubleCeilMat.side = THREE.DoubleSide
    add(new THREE.Mesh(ringCeil, doubleCeilMat))
    add(new THREE.Mesh(new THREE.CircleGeometry(DREAM_CORE_R + 0.1, 72).rotateX(Math.PI / 2).translate(0, CEIL - 0.002, 0), ceilMat))
    add(new THREE.Mesh(new THREE.CircleGeometry(DREAM_CORE_R + 0.1, 72).rotateX(-Math.PI / 2).translate(0, -0.005, 0), corrFloorMat))
  }
  floorPlane(7.2, 15.8, corrFloorMat, -19.0, 0.002, -4.1)
  mesh(new THREE.PlaneGeometry(7.2, 15.8).rotateX(Math.PI / 2), ceilMat, -19.0, CEIL - 0.004, -4.1)
  floorPlane(6.8, 12.0, corrFloorMat, 0, 0.002, 21.0)
  mesh(new THREE.PlaneGeometry(6.8, 12.0).rotateX(Math.PI / 2), ceilMat, 0, CEIL - 0.004, 21.0)

  // 메인 식당 바닥 (z=-12..-25.5, x=-22.6..6.8) + 식당 안쪽 통로 바닥 (z=-25.5..-36.5)
  floorPlane(29.4, 13.5, cafeFloorMat, -7.9, 0.004, -18.75).name = 'cafeteria-floor'
  mesh(new THREE.PlaneGeometry(29.4, 13.5).rotateX(Math.PI / 2), ceilMat, -7.9, CEIL - 0.008, -18.75)
  {
    const wingZ1 = -25.5
    const dw = DINING_WING.x1 - DINING_WING.x0
    const dd = wingZ1 - DINING_WING.z0
    const dcx = (DINING_WING.x0 + DINING_WING.x1) / 2
    const dcz = (DINING_WING.z0 + wingZ1) / 2
    floorPlane(dw, dd, cafeFloorMat, dcx, 0.005, dcz)
    mesh(new THREE.PlaneGeometry(dw + 12, dd + 2).rotateX(Math.PI / 2), ceilMat, dcx, CEIL - 0.01, dcz)
  }

  // 유리 가벽(z=-36.5) 너머 북쪽 복도 바닥 (광택 원목 바닥)
  {
    const w = NORTH_CORR.x1 - NORTH_CORR.x0
    const d = NORTH_CORR.z1 - NORTH_CORR.z0
    const cx = (NORTH_CORR.x0 + NORTH_CORR.x1) / 2
    const cz = (NORTH_CORR.z0 + NORTH_CORR.z1) / 2
    floorPlane(w, d, woodCorrFloorMat, cx, 0.006, cz, 2.0).name = 'north-corridor-floor'
    mesh(new THREE.PlaneGeometry(w + 14, d + 6).rotateX(Math.PI / 2), ceilMat, cx, CEIL - 0.012, cz - 2)
  }
  // 동쪽 반층 아래 복도 + 전실(시온·충성홀 앞) + JDS홀 로비(연회색 타일) 바닥 (y=HALF_DROP_Y)
  floorPlane(EAST_CORR.jdsLobbyX - 6.8, 5.6, corrFloorMat, (6.8 + EAST_CORR.jdsLobbyX) / 2, HALF_DROP_Y, -15.6).name = 'east-corridor-floor'
  floorPlane(
    VESTIBULE.x1 - VESTIBULE.x0, VESTIBULE.z1 - VESTIBULE.z0, corrFloorMat,
    (VESTIBULE.x0 + VESTIBULE.x1) / 2, HALF_DROP_Y, (VESTIBULE.z0 + VESTIBULE.z1) / 2,
  ).name = 'vestibule-floor'
  floorPlane(
    EAST_CORR.x1 - EAST_CORR.jdsLobbyX, 5.6, cafeFloorMat,
    (EAST_CORR.jdsLobbyX + EAST_CORR.x1) / 2, HALF_DROP_Y, -15.6,
  ).name = 'jds-lobby-floor'
  mesh(new THREE.PlaneGeometry(42.0, 24.0).rotateX(Math.PI / 2), ceilMat, 27.0, CEIL - 0.006, -15.6)

  // ===== 드림홀 외벽 원통 + 외곽 곡선 계단 2곳 =====
  {
    const len = 2 * Math.PI * DREAM_CORE_R
    const mat = new THREE.MeshStandardMaterial({ map: rep(T.beigeWall, len / 3.2, 1), roughness: 0.88 })
    add(new THREE.Mesh(arcGeo(DREAM_CORE_R, 0, 360, HALF_DROP_Y, CEIL, true), mat)).name = 'dream-outer-wall'

    for (const [d, ry, ox, oz] of [
      [B2_ROOM_DOORS.dreamW, -Math.PI / 2, -0.15, 0],
      [B2_ROOM_DOORS.dreamN, Math.PI, 0, -0.15],
      [B2_ROOM_DOORS.dreamS, 0, 0, 0.15],
    ] as const) {
      const wx = d.at[0] - ox * 3.5, wz = d.at[1] - oz * 3.5
      plane(2.5, 2.52, M(P.woodDeep, { roughness: 0.5 }), wx + ox * 0.5, 1.26, wz + oz * 0.5, ry)
      plane(2.3, 2.38, new THREE.MeshBasicMaterial({ map: T.dreamDoor }), wx + ox, 1.2, wz + oz, ry).name = `door-${d.pair}`
      plane(0.55, 0.2, new THREE.MeshBasicMaterial({ map: T.plaque('드림홀') }), wx + ox + (ry === 0 || ry === Math.PI ? 1.55 : 0), 1.65, wz + oz + (ry !== 0 && ry !== Math.PI ? 1.55 : 0), ry)
    }
  }

  // ===== 외곽 곡선 벽 (서남쪽 190..260 · 서쪽 엘리베이터 일자 연결벽 · 남쪽 6시/3시) =====
  {
    const len = rad(260 - 190) * RING_OUT_R
    const mat = new THREE.MeshStandardMaterial({ map: rep(T.beigeWall, len / 3.2, 1), roughness: 0.85 })
    add(new THREE.Mesh(arcGeo(RING_OUT_R, 190, 260, 0, CEIL, false), mat))
    // 서쪽 x=-22.6 연속 외벽 (서쪽 엘리베이터 홀 z=3.6 → 식당 북벽 z=-25.5 직선 연결, 식당 내 돌출 벽 없음)
    plane(15.6, CEIL, wallMat, -22.6, CEIL / 2, -4.2, Math.PI / 2, CEIL)
    plane(7.2, CEIL, woodWallMat, -22.56, CEIL / 2, 0, Math.PI / 2, CEIL)
    plane(3.0, 2.8, new THREE.MeshBasicMaterial({ map: T.elevator }), -22.5, 1.4, 0, Math.PI / 2).name = 'west-elevator'
    plane(2.75, CEIL, wallMat, -21.22, CEIL / 2, 3.6, Math.PI, CEIL)

    // 남쪽 6시 복도 (서쪽은 외곽 곡선벽 b=190 끝점 z=19.9 남쪽만 막아 이스라엘홀·에스더홀 통로 개방) + 3시 방향(화장실 → 반층 계단 → B2주차장)
    plane(7.1, CEIL, wallMat, -3.4, CEIL / 2, 23.45, Math.PI / 2, CEIL)
    plane(3.4, CEIL, wallMat, 3.4, CEIL / 2, 16.7, -Math.PI / 2, CEIL)
    plane(4.6, CEIL, wallMat, 3.4, CEIL / 2, 24.7, -Math.PI / 2, CEIL)
    plane(6.8, CEIL, wallMat, 0, CEIL / 2, 27.0, Math.PI, CEIL)

    // 6시 → 3시 방향 통로 (화장실 → 반층 내려가는 계단 → B2주차장)
    const passH = CEIL - HALF_DROP_Y
    const passMidY = (CEIL + HALF_DROP_Y) / 2
    const passW = SOUTH_EAST_PASS.x1 - 3.4
    const passCx = (3.4 + SOUTH_EAST_PASS.x1) / 2
    floorPlane(5.6, 4.0, corrFloorMat, 6.2, 0.002, 20.4)
    floorPlane(SOUTH_EAST_PASS.x1 - 9.0, 4.0, corrFloorMat, (9.0 + SOUTH_EAST_PASS.x1) / 2, HALF_DROP_Y, 20.4)
    mesh(new THREE.PlaneGeometry(passW + 0.6, 4.2).rotateX(Math.PI / 2), ceilMat, passCx, CEIL - 0.005, 20.4)
    plane(passW, passH, wallMat, passCx, passMidY, SOUTH_EAST_PASS.z0, 0, CEIL)
    plane(passW, passH, wallMat, passCx, passMidY, SOUTH_EAST_PASS.z1, Math.PI, CEIL)
    plane(4.0, passH, wallMat, SOUTH_EAST_PASS.x1, passMidY, 20.4, -Math.PI / 2, CEIL)
    // 남쪽 통로 화장실 문 2 (심플 문판 + 남 파랑/여 빨강 로고 + 상단 화장실 안내판)
    restroomPair(5.35, 7.05, 0, SOUTH_EAST_PASS.z1 - 0.05, Math.PI, 1.15, 2.1)
    // 반층 계단 아래 B2주차장 연결문 (door-b2-parking-s)
    addGlassReflection(Object.assign(plane(2.6, 2.45, new THREE.MeshBasicMaterial({ map: T.glassDoor }), SOUTH_EAST_PASS.x1 - 0.06, HALF_DROP_Y + 1.22, 20.4, -Math.PI / 2), { name: 'door-b2-parking-s' }), 2.6, 2.45)
    plane(1.2, 0.34, new THREE.MeshBasicMaterial({ map: T.plaque('B2주차장') }), SOUTH_EAST_PASS.x1 - 0.08, HALF_DROP_Y + 2.75, 20.4, -Math.PI / 2)
  }

  // ===== 메인 식당 + 안쪽 식당 통로 (우측: VIP홀 · 엘리베이터 2대 · 트리니티 학생식당) =====
  {
    // 메인 식당 서벽 & 북쪽 좌·우 날개벽(z=-25.5) & 동북 모서리 벽(x=6.8)
    // 모든 tile 값을 CEIL(4.0) 통일 → 코너에서 줄무늬 높이가 완전히 일치
    plane(13.6, CEIL, wallMat, -22.6, CEIL / 2, -18.75, Math.PI / 2, CEIL)
    plane(6.4, CEIL, wallMat, -19.4, CEIL / 2, -25.5, 0, CEIL)
    plane(9.8, CEIL, wallMat, -0.6, CEIL / 2, -25.5, 0, CEIL) // 커피숍 계단(x 4.3~6.7) 자리는 계단 끝 벽이 대신한다 (개구부)
    plane(7.1, CEIL, wallMat, 6.8, CEIL / 2, -21.95, -Math.PI / 2, CEIL)
    for (const [px, pz] of CAFETERIA_PILLARS) {
      box(CAFETERIA_PILLAR.w, CEIL, CAFETERIA_PILLAR.d, creamWall, px, CEIL / 2, pz).name = 'cafeteria-pillar'
    }

    // 안쪽 식당 통로 좌·우 벽 (z=-25.5..-36.5, 식당 북벽 z=-25.5와 돌출 없이 직각 연결)
    const wingZ1 = -25.5
    const dd = wingZ1 - DINING_WING.z0
    const dcz = (wingZ1 + DINING_WING.z0) / 2
    plane(dd, CEIL, wallMat, DINING_WING.x0, CEIL / 2, dcz, Math.PI / 2, CEIL)
    plane(dd, CEIL, wallMat, DINING_WING.x1, CEIL / 2, dcz, -Math.PI / 2, CEIL)

    // 우측 벽(x=-5.5): 세로 짙은 원목 벽 위에 엘리베이터 2대 (학생식당 입구 우측 — 원형카페...mp4 00:54~00:59)
    plane(4.6, CEIL, woodWallMat, DINING_WING.x1 - 0.04, CEIL / 2, -29.6, -Math.PI / 2, CEIL)
    plane(1.9, 2.75, new THREE.MeshBasicMaterial({ map: T.elevator }), DINING_WING.x1 - 0.07, 1.375, -28.5, -Math.PI / 2).name = 'cafeteria-elevator-1'
    plane(1.9, 2.75, new THREE.MeshBasicMaterial({ map: T.elevator }), DINING_WING.x1 - 0.07, 1.375, -30.7, -Math.PI / 2).name = 'cafeteria-elevator-2'

    // 트리니티 학생식당 입구 유리 벽 & 사인 & 실제 출입문 (z=-32.2..-35.8, 우측 벽)
    plane(3.6, 1.0, new THREE.MeshBasicMaterial({ map: T.trinitySign }), DINING_WING.x1 - 0.07, 3.15, -34.0, -Math.PI / 2).name = 'trinity-sign'
    plane(2.0, 2.45, new THREE.MeshBasicMaterial({ map: T.woodDoor }), DINING_WING.x1 - 0.06, 1.22, -34.0, -Math.PI / 2).name = 'door-b2-trinity'
    plane(0.9, 0.22, new THREE.MeshBasicMaterial({ map: T.plaque('트리니티 학생식당') }), DINING_WING.x1 - 0.08, 2.55, -34.0, -Math.PI / 2)
    const glassPartMat = new THREE.MeshBasicMaterial({ map: T.glassPartition, transparent: true, side: THREE.DoubleSide, depthWrite: false })
    plane(1.1, 2.55, glassPartMat, DINING_WING.x1 - 0.06, 1.275, -32.4, -Math.PI / 2)
    plane(1.1, 2.55, glassPartMat, DINING_WING.x1 - 0.06, 1.275, -35.6, -Math.PI / 2)

    // 유리 가벽(가림막, z=-36.5) — 비전홀B 중간 위치, 식당과 북쪽 복도를 분리
    plane(1.65, 2.7, glassPartMat, -15.35, 1.35, DINING_WING.z0, 0).name = 'cafeteria-glass-wall-l'
    plane(1.25, 2.7, glassPartMat, -10.95, 1.35, DINING_WING.z0, 0).name = 'cafeteria-glass-wall-r'
    plane(4.8, CEIL, wallMat, -7.9, CEIL / 2, DINING_WING.z0, 0, CEIL)
    plane(5.9, CEIL - 2.7, M(P.cream, { roughness: 0.9, side: THREE.DoubleSide }), -13.25, (CEIL + 2.7) / 2, DINING_WING.z0, 0)
    plane(0.6, 0.24, M(P.exitGreen, { emissive: hex(P.exitGreen), emissiveIntensity: 0.4 }), -13.0, 2.95, DINING_WING.z0 + 0.06, 0)
  }

  // ===== 가림막 너머 북쪽 복도 (왼편: 비전홀B·정수기·비전홀A, 오른편: 샤론홀, 정면: 반계단 위 화장실) =====
  {
    const cx = (NORTH_CORR.x0 + NORTH_CORR.x1) / 2
    const w = NORTH_CORR.x1 - NORTH_CORR.x0
    const d = NORTH_CORR.z1 - NORTH_CORR.z0
    const cz = (NORTH_CORR.z0 + NORTH_CORR.z1) / 2
    plane(d, CEIL, tileWallMat, NORTH_CORR.x0, CEIL / 2, cz, Math.PI / 2, CEIL).name = 'north-corr-west'
    plane(d, CEIL, tileWallMat, NORTH_CORR.x1, CEIL / 2, cz, -Math.PI / 2, CEIL).name = 'north-corr-east'
    plane(w, CEIL, tileWallMat, cx, CEIL / 2, NORTH_CORR.z0, 0, CEIL)

    for (const [dDoor, name, ry] of [
      [B2_ROOM_DOORS.visionB, '비전홀B', Math.PI / 2],
      [B2_ROOM_DOORS.sharon, '샤론홀', -Math.PI / 2],
      [B2_ROOM_DOORS.visionA, '비전홀A', Math.PI / 2],
    ] as const) {
      const wx = dDoor.at[0] < cx ? NORTH_CORR.x0 + 0.05 : NORTH_CORR.x1 - 0.05
      const ox = ry > 0 ? 0.03 : -0.03
      plane(2.1, 2.45, new THREE.MeshBasicMaterial({ map: T.woodDoor }), wx, 1.22, dDoor.at[1], ry).name = `door-${dDoor.pair}`
      plane(0.58, 0.22, new THREE.MeshBasicMaterial({ map: T.plaque(name) }), wx + ox, 1.65, dDoor.at[1] + 1.25, ry)
    }

    // 샤론홀 앞 원목 격자 가림막
    box(0.12, 1.75, 1.3, wood, NORTH_CORR.x1 - 0.35, 0.88, -40.7).name = 'sharon-screen'
    // 비전홀A 앞 정수기 · 분리수거함 · 소화기
    box(0.45, 1.25, 0.45, M(P.white, { roughness: 0.4 }), NORTH_CORR.x0 + 0.3, 0.625, -46.2).name = 'water-dispenser'
    box(0.42, 0.78, 0.42, M(P.steel, { metalness: 0.6, roughness: 0.35 }), NORTH_CORR.x0 + 0.3, 0.39, -46.9)
    box(0.16, 0.52, 0.16, M(P.drExtinguisher, { roughness: 0.4 }), NORTH_CORR.x0 + 0.22, 0.26, -47.5)

    // 복도 정면 반계단 위 화장실(남/여) · 숙소동 (복도 양쪽 벽·화장실 벽까지 빈 공간 없이 마감)
    const stairSteps: Item[] = []
    const noseItems: Item[] = []
    for (let i = 0; i < 6; i++) {
      const h = (i + 1) * 0.18
      const z = -54.2 - i * 0.32
      stairSteps.push({ p: [cx, h / 2, z], s: [w, h, 0.32] })
      noseItems.push({ p: [cx, h + 0.012, z + 0.15] })
    }
    const topH = 6 * 0.18
    stairSteps.push({ p: [cx, topH / 2, -56.14], s: [w, topH, 0.72] })
    const stairMat = M(P.graniteLight, { roughness: 0.55 })
    instanced(new THREE.BoxGeometry(1, 1, 1), stairMat, stairSteps).name = 'restroom-half-stairs'
    instanced(new THREE.BoxGeometry(w, 0.025, 0.04), M(P.tvBezel, { roughness: 0.7 }), noseItems)
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 8), steel)
    rail.position.set(cx, 1.45, -55.0)
    rail.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 1.1, -2.0).normalize())
    add(rail)
    restroomPair(cx - 1.3, cx + 1.3, topH, NORTH_CORR.z0 + 0.06, 0, 1.3, 2.1, false)
  }

  // ===== 동쪽 반층 아래 복도 · 시온·충성홀 전실 · B2주차장 유리 시야 · JDS홀 로비 =====
  {
    const eastH = CEIL - HALF_DROP_Y
    const eastMidY = (CEIL + HALF_DROP_Y) / 2
    const glassPartMat = new THREE.MeshBasicMaterial({ map: T.glassPartition, transparent: true, side: THREE.DoubleSide, depthWrite: false })
    const frostMat = new THREE.MeshBasicMaterial({ map: T.frostedWindow, transparent: true, side: THREE.DoubleSide, depthWrite: false })

    // 남쪽 벽(z=-12.8): 서쪽(화장실 x=6.8..17.6) + 가운데 B2주차장 유리벽(17.6..26.4) + 동쪽(벤치·JDS 사물함 26.4..46.5)
    plane(17.6 - 6.8, eastH, creamWall, (6.8 + 17.6) / 2, eastMidY, -12.8, Math.PI, CEIL)
    plane(46.5 - 26.4, eastH, creamWall, (26.4 + 46.5) / 2, eastMidY, -12.8, Math.PI, CEIL)
    plane(46.5 - 33.0, eastH, creamWall, (33.0 + 46.5) / 2, eastMidY, -18.4, 0, CEIL)
    plane(5.8, eastH, creamWall, 46.5, eastMidY, -15.6, -Math.PI / 2, CEIL)

    // B2주차장 직결 유리벽 & 양여닫이 유리문 (z=-12.8, x=17.6..26.4 — 높은 유리 프레임 + 상단 트랜섬)
    const glassWallH = 3.5
    plane(3.1, glassWallH, frostMat, 19.15, HALF_DROP_Y + glassWallH / 2, -12.82, Math.PI)
    plane(3.1, glassWallH, frostMat, 24.85, HALF_DROP_Y + glassWallH / 2, -12.82, Math.PI)
    plane(2.6, 0.85, frostMat, 22.0, HALF_DROP_Y + 3.07, -12.82, Math.PI)
    plane(8.8, eastH - glassWallH, creamWall, 22.0, HALF_DROP_Y + glassWallH + (eastH - glassWallH) / 2, -12.8, Math.PI, CEIL)
    addGlassReflection(Object.assign(plane(2.6, 2.65, new THREE.MeshBasicMaterial({ map: T.peekGlassDoor, transparent: true }), 22.0, HALF_DROP_Y + 1.32, -12.82, Math.PI), { name: 'door-b2-parking' }), 2.6, 2.65, { opacity: 0.25 })
    plane(1.6, 0.4, new THREE.MeshBasicMaterial({ map: T.plaque('B2주차장', 384) }), 22.0, HALF_DROP_Y + 4.15, -12.86, Math.PI)
    // 유리벽 너머 미리보기 B2주차장 공간 (x=17.2..27.0, z=-12.8..-4.8)
    floorPlane(9.8, 8.0, M(P.b2ParkingFloor, { roughness: 0.6 }), 22.1, HALF_DROP_Y, -8.8, 2.0)
    floorPlane(2.6, 7.8, M(P.leafGreen, { roughness: 0.7 }), 22.0, HALF_DROP_Y + 0.01, -8.8, 2.0)
    box(9.8, eastH, 0.12, M(P.concrete, { roughness: 0.9 }), 22.1, eastMidY, -4.8)
    box(0.12, eastH, 8.0, M(P.concrete, { roughness: 0.9 }), 17.2, eastMidY, -8.8)
    box(0.12, eastH, 8.0, M(P.concrete, { roughness: 0.9 }), 27.0, eastMidY, -8.8)
    box(0.8, eastH, 0.8, M(P.concreteSeam, { roughness: 0.85 }), 19.2, eastMidY, -9.2)
    box(0.84, 0.4, 0.84, M(P.safetyYellow, { roughness: 0.5 }), 19.2, HALF_DROP_Y + 0.55, -9.2)
    box(0.8, eastH, 0.8, M(P.concreteSeam, { roughness: 0.85 }), 24.8, eastMidY, -9.2)
    box(0.84, 0.4, 0.84, M(P.safetyYellow, { roughness: 0.5 }), 24.8, HALF_DROP_Y + 0.55, -9.2)
    for (const [cx, cz, col] of [[19.5, -7.2, P.carSilver], [24.6, -7.0, P.carNavy]] as const) {
      box(1.75, 0.66, 3.6, M(col, { roughness: 0.35, metalness: 0.25 }), cx, HALF_DROP_Y + 0.48, cz)
      box(1.5, 0.48, 1.9, M(P.curtainGlass, { roughness: 0.25 }), cx, HALF_DROP_Y + 1.02, cz)
    }

    // 화장실 (B2주차장 유리문 우측 = 서쪽 x=12.2 / 13.8)
    restroomPair(12.2, 13.8, HALF_DROP_Y, -12.85, Math.PI, 1.15, 2.05)

    // 북쪽 벽(z=-18.4): 충성홀 남벽(6.8..18.2) + 전실 유리 가벽·유리문(18.2..25.8) + 복도 유리창(25.8..33.0)
    plane(18.2 - 6.8, eastH, creamWall, (6.8 + 18.2) / 2, eastMidY, -18.4, 0, CEIL)
    plane(2.6, 1.7, new THREE.MeshBasicMaterial({ map: T.banner('충성홀 · 유치부 예배', '예수님을 따라가요', P.visionBannerBlue) }), 13.2, HALF_DROP_Y + 1.35, -18.32, 0)
    // 전실 입구 유리 가벽(z=-18.4, x=18.2..25.8) — 높은 층고(3.6m) 유리벽 + 트랜섬 + 상단 홀 안내표지
    const vestGlassH = 3.6
    plane(2.4, vestGlassH, glassPartMat, 19.4, HALF_DROP_Y + vestGlassH / 2, -18.4, 0)
    plane(2.4, vestGlassH, glassPartMat, 24.6, HALF_DROP_Y + vestGlassH / 2, -18.4, 0)
    plane(2.8, 0.9, glassPartMat, 22.0, HALF_DROP_Y + 3.15, -18.4, 0)
    box(7.6, eastH - vestGlassH, 0.14, creamWall, 22.0, HALF_DROP_Y + vestGlassH + (eastH - vestGlassH) / 2, -18.4)
    addGlassReflection(plane(1.2, 2.7, glassPartMat, 20.6, HALF_DROP_Y + 1.35, -19.0, Math.PI * 0.42), 1.2, 2.7) // 열린 유리문도 비친다
    addGlassReflection(plane(1.2, 2.7, glassPartMat, 23.4, HALF_DROP_Y + 1.35, -19.0, -Math.PI * 0.42), 1.2, 2.7)
    plane(2.8, 0.46, new THREE.MeshBasicMaterial({ map: T.plaque('↑ 충성홀 · 시온홀 · B1 계단', 560) }), 22.0, HALF_DROP_Y + 4.35, -18.31, 0).name = 'vestibule-sign-front'
    plane(2.8, 0.46, new THREE.MeshBasicMaterial({ map: T.plaque('↓ B2주차장 · JDS홀 · 화장실 · 식당', 560) }), 22.0, HALF_DROP_Y + 4.35, -18.49, Math.PI)

    // 시온홀 · 충성홀 · B1계단 전실 벽체 (x=18.2..25.8, z=-24.6..-18.4)
    plane(6.2, eastH, creamWall, VESTIBULE.x0, eastMidY, -21.5, Math.PI / 2, CEIL)
    plane(7.6, eastH, creamWall, 22.0, eastMidY, VESTIBULE.z0, 0, CEIL)
    plane(2.2, eastH, creamWall, VESTIBULE.x1, eastMidY, -23.5, -Math.PI / 2, CEIL)
    plane(1.4, eastH, creamWall, VESTIBULE.x1, eastMidY, -19.1, -Math.PI / 2, CEIL)
    // 시온홀 입구 (계단 내려오자마자 우측 북벽 z=-24.6)
    plane(2.0, 2.45, new THREE.MeshBasicMaterial({ map: T.woodDoor }), 22.4, HALF_DROP_Y + 1.22, VESTIBULE.z0 + 0.05, 0).name = 'door-b2-zion'
    plane(0.62, 0.22, new THREE.MeshBasicMaterial({ map: T.plaque('시온홀') }), 21.1, HALF_DROP_Y + 1.7, VESTIBULE.z0 + 0.07, 0)
    // 충성홀 입구 (계단 내려와 1~2시 방면 서벽 x=18.2 + WELCOME 배너 + 유치부 배너 + 환영해요 포스터 + 의자 2)
    plane(2.0, 2.45, new THREE.MeshBasicMaterial({ map: T.woodDoor }), VESTIBULE.x0 + 0.05, HALF_DROP_Y + 1.22, -20.8, Math.PI / 2).name = 'door-b2-chungseong'
    plane(0.62, 0.22, new THREE.MeshBasicMaterial({ map: T.plaque('충성홀') }), VESTIBULE.x0 + 0.07, HALF_DROP_Y + 1.7, -19.55, Math.PI / 2)
    plane(1.9, 0.46, new THREE.MeshBasicMaterial({ map: T.welcomeBanner }), VESTIBULE.x0 + 0.06, HALF_DROP_Y + 2.72, -20.8, Math.PI / 2)
    plane(1.5, 1.0, new THREE.MeshBasicMaterial({ map: T.kidsPoster }), VESTIBULE.x0 + 0.06, HALF_DROP_Y + 1.75, -23.1, Math.PI / 2)
    box(0.05, 1.5, 0.56, M(P.steel, { roughness: 0.5 }), VESTIBULE.x0 + 0.22, HALF_DROP_Y + 0.75, -19.35)
    plane(0.54, 1.46, new THREE.MeshBasicMaterial({ map: T.banner('유치부 예배', '충성홀 (신발 벗기)', P.flyerYellow) }), VESTIBULE.x0 + 0.26, HALF_DROP_Y + 0.75, -19.35, Math.PI / 2)
    box(0.42, 0.45, 0.42, M(P.tvBezel, { roughness: 0.7 }), VESTIBULE.x0 + 0.3, HALF_DROP_Y + 0.225, -22.7)
    box(0.42, 0.45, 0.42, M(P.tvBezel, { roughness: 0.7 }), VESTIBULE.x0 + 0.3, HALF_DROP_Y + 0.225, -23.3)

    // JDS홀 방향 복도 유리창 + 게시판 (x=25.8..33.0 — 겹침 없이 분리 배치)
    plane(7.2, eastH, creamWall, (25.8 + 33.0) / 2, eastMidY, -18.4, 0, CEIL)
    plane(4.6, 1.8, frostMat, 29.5, HALF_DROP_Y + 1.75, -18.34, 0)
    plane(3.6, 1.8, frostMat, 30.3, HALF_DROP_Y + 1.75, -12.86, Math.PI)
    plane(1.4, 0.85, new THREE.MeshBasicMaterial({ map: T.noticeBoard }), 27.3, HALF_DROP_Y + 1.85, -12.85, Math.PI)

    // JDS홀 로비 구분 유리 양문 (x=33.0) — 높은 층고(3.6m) 유리벽 + 트랜섬 + 상단 홀 안내표지 + 휴지통
    plane(1.4, vestGlassH, glassPartMat, 33.0, HALF_DROP_Y + vestGlassH / 2, -17.7, Math.PI / 2)
    plane(1.4, vestGlassH, glassPartMat, 33.0, HALF_DROP_Y + vestGlassH / 2, -13.5, Math.PI / 2)
    plane(2.8, 0.9, glassPartMat, 33.0, HALF_DROP_Y + 3.15, -15.6, Math.PI / 2)
    box(0.14, eastH - vestGlassH, 5.6, creamWall, 33.0, HALF_DROP_Y + vestGlassH + (eastH - vestGlassH) / 2, -15.6)
    addGlassReflection(plane(1.1, 2.7, glassPartMat, 33.6, HALF_DROP_Y + 1.35, -16.8, 0.18), 1.1, 2.7)
    addGlassReflection(plane(1.1, 2.7, glassPartMat, 33.6, HALF_DROP_Y + 1.35, -14.4, -0.18), 1.1, 2.7)
    plane(2.2, 0.46, new THREE.MeshBasicMaterial({ map: T.plaque('↑ JDS홀', 420) }), 32.91, HALF_DROP_Y + 4.35, -15.6, -Math.PI / 2).name = 'jds-lobby-sign'
    plane(2.8, 0.46, new THREE.MeshBasicMaterial({ map: T.plaque('↑ 충성·시온홀 · B2주차장 · 식당', 560) }), 33.09, HALF_DROP_Y + 4.35, -15.6, Math.PI / 2)
    mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.65, 12), M(P.steel, { roughness: 0.5 }), 32.5, HALF_DROP_Y + 0.325, -13.3)
    mesh(new THREE.SphereGeometry(0.22, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(P.drExtinguisher, { roughness: 0.4 }), 32.5, HALF_DROP_Y + 0.65, -13.3)

    // JDS홀 로비 (x=33.0..46.5): 뒤쪽 출입문 2개 + 유리창 + 체크인 테이블 + 사물함 줄 + 벤치
    plane(2.0, 2.45, new THREE.MeshBasicMaterial({ map: T.woodDoor }), 36.2, HALF_DROP_Y + 1.22, -18.34, 0).name = 'door-b2-jds-1'
    plane(0.62, 0.22, new THREE.MeshBasicMaterial({ map: T.plaque('JDS홀') }), 34.9, HALF_DROP_Y + 1.7, -18.32, 0)
    plane(2.0, 2.45, new THREE.MeshBasicMaterial({ map: T.woodDoor }), 42.8, HALF_DROP_Y + 1.22, -18.34, 0).name = 'door-b2-jds-2'
    plane(0.62, 0.22, new THREE.MeshBasicMaterial({ map: T.plaque('JDS홀') }), 44.1, HALF_DROP_Y + 1.7, -18.32, 0)
    plane(3.6, 1.5, frostMat, 39.5, HALF_DROP_Y + 1.8, -18.34, 0)
    box(1.6, 0.74, 0.6, M(P.white, { roughness: 0.4 }), 39.4, HALF_DROP_Y + 0.37, -17.9)
    box(4.4, 2.1, 0.5, M(P.stone, { roughness: 0.6 }), 43.8, HALF_DROP_Y + 1.05, -13.1)

    for (const [bx, bz] of CORRIDOR_BENCHES) {
      box(1.5, 0.44, 0.48, wood, bx, HALF_DROP_Y + 0.22, bz).name = 'corridor-bench'
    }
  }

  // ===== 반층 내려가는 계단 2곳 (12시→JDS홀 방향 · 6시 화장실 지나 3시→B2주차장) =====
  for (const s of HALF_DOWN_STAIRS) {
    const dx = (s.x1 - s.x0) / s.steps
    const w = s.z1 - s.z0
    const zc = (s.z0 + s.z1) / 2
    box(0.08, -HALF_DROP_Y, w, M(P.stone, { roughness: 0.45 }), s.x0 - 0.03, HALF_DROP_Y / 2, zc)
    const stepItems: Item[] = [], noseItems: Item[] = []
    for (let i = 0; i < s.steps; i++) {
      const topY = -(i + 1) * s.drop
      const botY = HALF_DROP_Y - 0.02
      const h = Math.max(0.08, topY - botY)
      const x = s.x0 + dx * (i + 0.5)
      stepItems.push({ p: [x, botY + h / 2, zc], s: [1, h, 1] })
      noseItems.push({ p: [x - dx * 0.48, topY + 0.015, zc] })
    }
    noseItems.push({ p: [s.x0 - 0.02, 0.015, zc] })
    instanced(new THREE.BoxGeometry(dx, 1, w), M(P.stone, { roughness: 0.45 }), stepItems).name = `b2-half-down-${s.id}`
    instanced(new THREE.BoxGeometry(0.04, 0.025, w), M(P.dark, { roughness: 0.6 }), noseItems)
    const span = s.x1 - s.x0
    const dropH = s.steps * s.drop
    for (const sideZ of [s.z0 + 0.15, s.z1 - 0.15]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, Math.hypot(span, dropH), 8), steel)
      rail.position.set((s.x0 + s.x1) / 2, -dropH / 2 + 0.9, sideZ)
      rail.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(span, -dropH, 0).normalize())
      add(rail)
    }
    box(0.12, 0.72, w, creamWall, s.x0, CEIL - 0.36, zc)
    plane(2.4, 0.42, new THREE.MeshBasicMaterial({ map: T.plaque(s.label) }), s.x0 - 0.08, CEIL - 0.36, zc, -Math.PI / 2).name = `half-down-sign-${s.id}`
    const backLabel = s.id === 'east-down' ? '↑ 식당 · 드림홀' : '↑ 드림홀 · 화장실 · B1주차장'
    plane(2.4, 0.42, new THREE.MeshBasicMaterial({ map: T.plaque(backLabel) }), s.x0 + 0.08, CEIL - 0.36, zc, Math.PI / 2)
  }

  // ===== 준비 중 문 + 명패 =====
  for (const d of B2_CLOSED_DOORS) {
    const nx = Math.sin(d.ry), nz = Math.cos(d.ry)
    const by = d.baseY ?? 0
    if (d.kind === 'stair') {
      plane(1.6, 0.34, new THREE.MeshBasicMaterial({ map: T.plaque('화장실 (남 / 여) · 숙소동') }), d.doorAt[0], by + 3.48, NORTH_CORR.z0 + 0.08, d.ry).name = `closed-${d.name}`
      continue
    }
    const tex = d.kind === 'glass' ? T.glassDoor : T.woodDoor
    const dw = d.name === 'VIP홀' ? 1.6 : 2.0
    const door = plane(dw, 2.4, new THREE.MeshBasicMaterial({ map: tex }), d.doorAt[0] + nx * 0.06, by + 1.2, d.doorAt[1] + nz * 0.06, d.ry)
    door.name = `closed-${d.name}`
    if (d.kind === 'glass') addGlassReflection(door, dw, 2.4) // 유리문은 앞이 비친다
    plane(0.75, 0.22, new THREE.MeshBasicMaterial({ map: T.plaque(d.name) }), d.doorAt[0] + nx * 0.08, by + 2.68, d.doorAt[1] + nz * 0.08, d.ry)
  }

  // ===== B1 올라가는 계단 2곳 (cafe는 식당 북·동 벽 모서리에 건축형 측벽·원목 핸드레일로 마감, foyer는 동쪽 복도 북벽) =====
  const slopedWallGeo = (x0: number, x1: number, z0: number, y0: number, z1: number, y1: number) => {
    const p: number[] = []
    const q = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number, dx: number, dy: number, dz: number) =>
      p.push(ax, ay, az, bx, by, bz, cx, cy, cz, ax, ay, az, cx, cy, cz, dx, dy, dz)
    // z1 < z0 이므로 -X 외벽 법선이 정확히 바깥(-X)을 향하도록 감김 순서 지정
    q(x0, 0, z0, x0, y0, z0, x0, y1, z1, x0, 0, z1) // -X face (식당 방향)
    q(x1, 0, z1, x1, y1, z1, x1, y0, z0, x1, 0, z0) // +X face (계단 방향)
    q(x0, y0, z0, x1, y0, z0, x1, y1, z1, x0, y1, z1) // 윗면 경사
    q(x0, 0, z0, x0, y0, z0, x1, y0, z0, x1, 0, z0) // z0 앞 단면
    q(x1, 0, z1, x1, y1, z1, x0, y1, z1, x0, 0, z1) // z1 뒤 단면
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
    g.computeVertexNormals()
    return g
  }
  const stairTreadMat = M(P.graniteLight, { roughness: 0.45 })
  const stairNoseMat = M(P.woodDeep, { roughness: 0.5 })
  const stairSideMat = M(P.cream, { roughness: 0.78 })
  const stairBalustradeMat = M(P.cream, { roughness: 0.78, side: THREE.DoubleSide })
  const railWoodMat = M(P.wood, { roughness: 0.45 })
  for (const s of B2_STAIRS) {
    const topY = s.steps * s.rise
    if (s.dir === 'E') {
      const len = s.zEnd - s.x
      const dx = len / s.steps
      const xMid = (s.x + s.zEnd) / 2
      const eastH = CEIL - s.baseY
      const stepItems: Item[] = [], noseItems: Item[] = []
      for (let i = 0; i < s.steps; i++) {
        const h = (i + 1) * s.rise
        const x = s.x + dx * (i + 0.5)
        stepItems.push({ p: [x, s.baseY + h / 2, s.zStart], s: [1, h, 1] })
        noseItems.push({ p: [s.x + dx * i, s.baseY + h + 0.015, s.zStart] })
      }
      instanced(new THREE.BoxGeometry(Math.abs(dx), 1, s.w), stairTreadMat, stepItems).name = `b2-stair-${s.id}`
      instanced(new THREE.BoxGeometry(0.06, 0.03, s.w), stairNoseMat, noseItems)
      for (const side of [-1, 1]) {
        const wallZ = s.zStart + side * (s.w / 2 + 0.02)
        plane(len + 0.4, eastH, stairSideMat, xMid, s.baseY + eastH / 2, wallZ, side === 1 ? Math.PI : 0)
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, Math.hypot(len, topY), 8), steel)
        rail.position.set(xMid, s.baseY + topY / 2 + 0.9, s.zStart + side * (s.w / 2 - 0.12))
        rail.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(len, topY, 0).normalize())
        add(rail)
      }
      plane(len * 0.7, 1.1, new THREE.MeshBasicMaterial({ map: T.noticeBoard }), xMid, s.baseY + 2.4, s.zStart - s.w / 2 + 0.04, 0)
      box(0.12, eastH, s.w + 0.12, stairSideMat, s.zEnd + 0.05, s.baseY + eastH / 2, s.zStart)
      plane(s.w * 0.85, 2.1, new THREE.MeshBasicMaterial({ map: T.woodDoor }), s.zEnd - 0.03, s.baseY + topY + 1.05, s.zStart, -Math.PI / 2)
      box(0.16, 0.95, s.w + 0.2, stairSideMat, s.x, CEIL - 0.475, s.zStart)
      plane(s.w * 0.92, 0.48, new THREE.MeshBasicMaterial({ map: T.plaque(s.label) }), s.x - 0.09, CEIL - 0.48, s.zStart, -Math.PI / 2).name = `stair-sign-${s.id}`
      continue
    }
    const dz = (s.zEnd - s.zStart) / s.steps
    const stepItems: Item[] = [], noseItems: Item[] = []
    for (let i = 0; i < s.steps; i++) {
      const h = (i + 1) * s.rise
      const z = s.zStart + dz * (i + 0.5)
      stepItems.push({ p: [s.x, s.baseY + h / 2, z], s: [1, h, 1] })
      noseItems.push({ p: [s.x, s.baseY + h + 0.015, s.zStart + dz * i] })
    }
    instanced(new THREE.BoxGeometry(s.w, 1, Math.abs(dz)), stairTreadMat, stepItems).name = `b2-stair-${s.id}`
    instanced(new THREE.BoxGeometry(s.w, 0.03, 0.06), stairNoseMat, noseItems)
    const len = Math.abs(s.zEnd - s.zStart)
    const zMid = (s.zStart + s.zEnd) / 2
    // 동쪽 벽면 마감 (줄무늬 벽을 크림·원목 띠 계단실 벽으로 덮어 식당과 조화)
    box(0.08, CEIL, len + 0.15, stairSideMat, s.x + s.w / 2 + 0.02, CEIL / 2, zMid - 0.05)
    box(0.1, 0.14, len + 0.15, M(P.dark, { roughness: 0.7 }), s.x + s.w / 2 + 0.01, 0.07, zMid - 0.05)
    // 동쪽 벽부착 원목 핸드레일
    const eastRail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, Math.hypot(len, topY)), railWoodMat)
    eastRail.position.set(s.x + s.w / 2 - 0.08, topY / 2 + 0.9, zMid)
    eastRail.rotation.x = Math.atan2(topY, len)
    add(eastRail)

    // 서쪽 노출 측: 계단 단차를 가리는 매끈한 크림 경사 난간벽 + 바닥 걸레받이 + 원목 상부 캡
    const wx = s.x - s.w / 2 - 0.05
    add(new THREE.Mesh(slopedWallGeo(wx - 0.06, wx + 0.06, s.zStart, 0.92, s.zEnd, topY + 0.92), stairBalustradeMat))
    box(0.13, 0.14, len, M(P.dark, { roughness: 0.7 }), wx, 0.07, zMid)
    const slopeCap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, Math.hypot(len, topY) + 0.12), railWoodMat)
    slopeCap.position.set(wx, topY / 2 + 0.94, zMid)
    slopeCap.rotation.x = Math.atan2(topY, len)
    add(slopeCap)

    // 계단 입구 아치 문틀(서쪽 기둥 + 상부 헤더 보) + 표지판 부착 (허공 부유 제거)
    box(0.16, CEIL, 0.2, stairSideMat, wx, CEIL / 2, s.zStart)
    box(0.18, 0.14, 0.22, M(P.dark, { roughness: 0.7 }), wx, 0.07, s.zStart)
    box(s.w + 0.28, 0.9, 0.18, stairSideMat, s.x, CEIL - 0.45, s.zStart)
    box(s.w + 0.28, 0.06, 0.2, railWoodMat, s.x, CEIL - 0.92, s.zStart)
    plane(s.w * 0.9, 0.48, new THREE.MeshBasicMaterial({ map: T.plaque(s.label) }), s.x, CEIL - 0.46, s.zStart + 0.1, 0).name = `stair-sign-${s.id}`

    // 계단 상단 끝 벽: 가운데를 뚫어 너머로 B1 원형커피숍 안이 보인다 (사용자 요청 — 커피숍 한 귀퉁이는 Concourse 의 b2CafePeek)
    {
      const wz = s.zEnd - 0.08, ow = s.w * 0.82, oy1 = CEIL - 0.12, ww = s.w + 0.1, jw = (ww - ow) / 2
      box(ww, topY, 0.1, stairSideMat, s.x, topY / 2, wz)
      for (const sd of [-1, 1]) box(jw, CEIL - topY, 0.1, stairSideMat, s.x + sd * (ow / 2 + jw / 2), (topY + CEIL) / 2, wz)
      box(ow, CEIL - oy1, 0.1, stairSideMat, s.x, (oy1 + CEIL) / 2, wz)
      const trim = M(P.woodDeep, { roughness: 0.55 })
      for (const sd of [-1, 1]) box(0.06, oy1 - topY, 0.14, trim, s.x + sd * (ow / 2 + 0.03), (topY + oy1) / 2, wz)
      box(ow + 0.12, 0.06, 0.14, trim, s.x, oy1 + 0.03, wz)
    }
  }
  plane(3.2, 1.0, new THREE.MeshBasicMaterial({ map: T.dirSign }), 2.2, 3.05, -18.35, 0).name = 'b2-dir-sign'

  // ===== 식당 긴 테이블 + 갈색 의자 =====
  {
    const { w, d, h } = DINING_TABLE_SIZE
    instanced(new THREE.BoxGeometry(w, 0.04, d), M(P.cream, { roughness: 0.4 }), DINING_TABLES.map((t) => ({ p: [t.x, h, t.z] }))).name = 'cafeteria-tables'
    const legGeo = mergeGeometries([
      [-w / 2 + 0.12, -d / 2 + 0.1],
      [w / 2 - 0.12, -d / 2 + 0.1],
      [-w / 2 + 0.12, d / 2 - 0.1],
      [w / 2 - 0.12, d / 2 - 0.1],
    ].map(([lx, lz]) => new THREE.CylinderGeometry(0.022, 0.022, h, 8).translate(lx, h / 2, lz)))!
    instanced(legGeo, steel, DINING_TABLES.map((t) => ({ p: [t.x, 0, t.z] })))

    const chairSeat = mergeGeometries([
      new THREE.BoxGeometry(0.44, 0.05, 0.42).translate(0, 0.45, 0),
      new THREE.BoxGeometry(0.42, 0.36, 0.04).translate(0, 0.66, -0.19),
    ])!
    const chairLegs = mergeGeometries([
      [-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18],
    ].map(([lx, lz]) => new THREE.CylinderGeometry(0.015, 0.015, 0.44, 6).translate(lx, 0.22, lz)))!
    const chairItems: Item[] = DINING_TABLES.flatMap((t) =>
      t.chairs.map(([cx, cz]): Item => ({ p: [cx, 0, cz], ry: cz < t.z ? 0 : Math.PI })),
    )
    instanced(chairSeat, M(P.wood, { roughness: 0.55 }), chairItems).name = 'cafeteria-chairs'
    instanced(chairLegs, steel, chairItems)
  }

  // ===== 천장 매입등 =====
  {
    const dl = new THREE.CircleGeometry(0.12, 12).rotateX(Math.PI / 2)
    const lampMat = new THREE.MeshBasicMaterial({ color: hex(P.light) })
    const lamps: Item[] = []
    for (let x = -21; x <= 4; x += 4.5)
      for (let z = -24; z <= -15; z += 4.0)
        if (Math.hypot(x, z) > DREAM_CORE_R + 0.8) lamps.push({ p: [x, CEIL - 0.01, z] })
    for (let z = -54; z <= -27; z += 3.2) lamps.push({ p: [-11.5, CEIL - 0.01, z] })
    for (let x = 8; x <= 45; x += 4.2) lamps.push({ p: [x, CEIL - 0.01, -15.6] })
    for (let x = 19.5; x <= 24.5; x += 2.5) lamps.push({ p: [x, CEIL - 0.01, -21.5] })
    for (let x = 5; x <= SOUTH_EAST_PASS.x1 - 1; x += 3.5) lamps.push({ p: [x, CEIL - 0.01, 20.4] })
    for (let b = 180; b <= 325; b += 18) {
      const [lx, lz] = polar(b, (STAIR_RIM_R + RING_OUT_R) / 2)
      lamps.push({ p: [lx, CEIL - 0.01, lz] })
    }
    instanced(dl, lampMat, lamps).name = 'b2-downlights'
  }

  return {
    root: S,
    dispose() {
      S.traverse((o) => {
        const m = o as THREE.Mesh
        if (m.geometry) m.geometry.dispose()
        if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose())
      })
      disposables.forEach((t) => t.dispose())
      T.dispose()
    },
  }
}
