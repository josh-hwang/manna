/**
 * B2 식당 → B1 원형커피숍 계단 꼭대기 너머로 보이는 커피숍 한 귀퉁이 (소정 작업, 사용자 요청:
 * '벽 뚫고 원형커피숍 내부가 계단 타고 올라가면서 보일 수 있게'). 계단 끝 벽에 낸 개구부 뒤(북쪽)에 닫힌 작은 방으로 짓는다.
 * 실제 커피숍 방은 따로 있어서(층 높이·좌표가 다름) 여기엔 보이는 만큼만: 나무 띠 크림 벽 · 원목 바닥 · 나무 커피 카운터(에스프레소 머신 · 바리스타)
 * · 메뉴판 · 펜던트 등 · 둥근 테이블 둘과 커피 마시는 사람들. B2 점광원(6개)은 다 썼으니 따뜻한 빛은 스스로 빛나는 재질로.
 * 좌표: 개구부 가운데 x = at.x, 벽 z = at.z(이 z 보다 북쪽(-z)이 커피숍), 바닥 높이 at.y.
 */
import * as THREE from 'three'
import { buildCrowd } from '../../../avatar/blockyCrowd'
import { PALETTE as P, hex } from '../../../palette'

export const PEEK = { halfW: 2.2, depth: 5.2, h: 3.4 }

export function buildCafePeek(at: { x: number; z: number; y: number }): { root: THREE.Group; dispose(): void } {
  const S = new THREE.Group()
  S.name = 'b2-cafe-peek'
  S.position.set(at.x, at.y, at.z)
  const geos: THREE.BufferGeometry[] = [], mats: THREE.Material[] = [], texs: THREE.Texture[] = []
  const M = (c: string, o?: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial({ color: hex(c), roughness: 0.7, ...o })
    mats.push(m)
    return m
  }
  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, ry = 0) => {
    geos.push(geo)
    const o = new THREE.Mesh(geo, mat)
    o.position.set(x, y, z)
    o.rotation.y = ry
    S.add(o)
    return o
  }
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, ry = 0) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, ry)
  const plane = (w: number, h: number, m: THREE.Material, x: number, y: number, z: number, ry = 0) => mesh(new THREE.PlaneGeometry(w, h), m, x, y, z, ry)
  const tex = (w: number, h: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void) => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    draw(c.getContext('2d')!, w, h)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    texs.push(t)
    return t
  }
  const { halfW: hw, depth: D, h: H } = PEEK
  const zb = -D // 뒤 벽
  // 따뜻한 조명을 받은 듯 살짝 스스로 빛나는 크림 벽 · 천장
  const warm = (c: string, k = 0.28) => M(c, { roughness: 0.85, emissive: hex(P.glowSoft), emissiveIntensity: k })
  const wall = warm(P.cream)
  // 바닥: 원목 마루
  const floorT = tex(256, 256, (g, W, Hh) => {
    g.fillStyle = P.woodLight
    g.fillRect(0, 0, W, Hh)
    for (let i = 0; i < 16; i++) {
      g.fillStyle = i % 2 ? P.wood : P.woodLight
      g.globalAlpha = 0.35
      g.fillRect(0, i * 16, W, 15)
      g.globalAlpha = 1
      g.fillStyle = P.woodDeep
      g.fillRect((i * 97) % W, i * 16, 2, 16)
    }
  })
  floorT.wrapS = floorT.wrapT = THREE.RepeatWrapping
  floorT.repeat.set(3, 3)
  const floorM = new THREE.MeshStandardMaterial({ map: floorT, roughness: 0.4, emissive: hex(P.glowSoft), emissiveIntensity: 0.12 })
  mats.push(floorM)
  mesh(new THREE.PlaneGeometry(hw * 2, D).rotateX(-Math.PI / 2), floorM, 0, 0.002, -D / 2)
  // 벽 (안쪽을 본다) + 천장
  // 두꺼운 벽(상자)이라 바깥 어디서 봐도 막힌 벽 — 계단 개구부로만 안이 보인다
  box(hw * 2 + 0.2, H, 0.1, wall, 0, H / 2, zb - 0.05)
  for (const s of [-1, 1]) box(0.1, H, D, wall, s * (hw + 0.05), H / 2, -D / 2)
  mesh(new THREE.PlaneGeometry(hw * 2, D).rotateX(Math.PI / 2), warm(P.cream, 0.35), 0, H, -D / 2)
  // 아래 나무 띠 (커피숍처럼)
  const band = M(P.wood, { roughness: 0.6 })
  box(hw * 2, 0.9, 0.03, band, 0, 0.45, zb + 0.015)
  for (const s of [-1, 1]) box(0.03, 0.9, D, band, s * (hw - 0.015), 0.45, -D / 2)
  // 커피 카운터 (뒤쪽, 바리스타 앞)
  const cz = zb + 1.5
  box(2.8, 1.0, 0.55, M(P.wood, { roughness: 0.5 }), -0.5, 0.5, cz)
  box(2.9, 0.05, 0.65, M(P.woodLight, { roughness: 0.35 }), -0.5, 1.03, cz)
  box(2.8, 0.1, 0.5, M(P.dark), -0.5, 0.05, cz + 0.03)
  for (const dx of [-1.2, -0.2, 0.7]) mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.14, 12), M(P.white, { roughness: 0.4 }), -0.5 + dx, 1.13, cz + 0.12)
  // 뒤 작업대 + 에스프레소 머신
  box(3.2, 0.92, 0.6, M(P.woodLight, { roughness: 0.4 }), -0.5, 0.46, zb + 0.33)
  for (const x of [-1.5, -0.5]) {
    box(0.65, 0.5, 0.45, M(P.espresso, { metalness: 0.4, roughness: 0.35 }), x, 1.17, zb + 0.35)
    box(0.45, 0.05, 0.04, M(P.steel, { metalness: 0.7, roughness: 0.3 }), x, 1.3, zb + 0.58)
  }
  // 메뉴판 (뒤 벽)
  const menu = tex(512, 256, (g, W, Hh) => {
    g.fillStyle = P.dark
    g.fillRect(0, 0, W, Hh)
    g.strokeStyle = P.woodLight
    g.lineWidth = 8
    g.strokeRect(10, 10, W - 20, Hh - 20)
    g.fillStyle = P.light
    g.textAlign = 'center'
    g.font = '700 48px "Pretendard", "Apple SD Gothic Neo", sans-serif'
    g.fillText('원형커피숍', W / 2, 70)
    g.font = '500 30px "Pretendard", "Apple SD Gothic Neo", sans-serif'
    g.fillText('아메리카노   라떼', W / 2, 140)
    g.fillText('유자차   핫초코', W / 2, 190)
  })
  const menuM = new THREE.MeshBasicMaterial({ map: menu })
  mats.push(menuM)
  box(2.3, 1.2, 0.05, M(P.wood), -0.4, 2.35, zb + 0.03)
  plane(2.16, 1.06, menuM, -0.4, 2.35, zb + 0.06)
  // 펜던트 등 (카운터 위) — 갓 + 빛나는 전구
  const glow = new THREE.MeshBasicMaterial({ color: hex(P.glowSoft) })
  mats.push(glow)
  for (const x of [-1.5, -0.5, 0.5]) {
    mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.9, 4), M(P.dark), x, H - 0.45, cz)
    mesh(new THREE.ConeGeometry(0.2, 0.22, 20, 1, true), M(P.dark, { side: THREE.DoubleSide }), x, H - 0.98, cz)
    mesh(new THREE.SphereGeometry(0.07, 12, 8), glow, x, H - 1.06, cz)
  }
  // 둥근 테이블 둘 + 노란 원목 의자
  const tables: [number, number][] = [[-1.2, -1.5], [1.1, -2.4]]
  const chairM = M(P.drChairYellow, { roughness: 0.6 }), steel = M(P.steel, { metalness: 0.7, roughness: 0.3 })
  const seats: { x: number; z: number; ry: number }[] = []
  for (const [tx, tz] of tables) {
    mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.035, 28), M(P.white, { roughness: 0.35 }), tx, 0.74, tz)
    mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.72, 10), steel, tx, 0.37, tz)
    mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.03, 20), steel, tx, 0.015, tz)
    for (const a of [Math.PI / 2, -Math.PI / 2]) {
      const sx = tx - Math.sin(a) * 0.75, sz = tz - Math.cos(a) * 0.75
      box(0.44, 0.04, 0.42, chairM, sx, 0.45, sz, a)
      box(0.42, 0.3, 0.03, chairM, sx - Math.sin(a) * 0.21, 0.72, sz - Math.cos(a) * 0.21, a)
      seats.push({ x: sx, z: sz, ry: a })
    }
  }
  // 사람: 바리스타(카운터 뒤, 손님 쪽을 본다) + 테이블에서 커피 마시는 사람 셋
  const tops = [P.carNavy, P.carBeige, P.carMint, P.carBurgundy]
  const crowd = buildCrowd([
    { m: new THREE.Matrix4().setPosition(-0.9, 0, zb + 0.95), top: P.dark, bottom: P.dark, sit: false, long: true, seed: 'peek-barista', face: 'smile', arms: [[-0.9, 0.3], [-0.9, 0.3]] },
    ...seats.slice(0, 3).map((s, i) => ({
      m: new THREE.Matrix4().makeRotationY(s.ry).setPosition(s.x, 0, s.z),
      top: tops[i], bottom: P.dark, sit: true, long: i === 1, seed: `peek-guest-${i}`,
      face: (['gentle', 'joy', 'smile'] as const)[i],
      arms: (i === 0 ? [[-0.64, 0.45], [-2.09, -0.89]] : [[-0.84, 0.87], [-0.84, 0.87]]) as [[number, number], [number, number]],
      head: { tilt: 0.05, roll: i === 1 ? 0.12 : 0 },
      prop: i === 0 ? { kind: 'cup' as const, hand: 'R' as const } : { kind: 'cup' as const, hand: 'both' as const },
    })),
  ])
  S.add(crowd.group)
  return {
    root: S,
    dispose() {
      crowd.dispose()
      geos.forEach((g) => g.dispose())
      mats.forEach((m) => m.dispose())
      texs.forEach((t) => t.dispose())
    },
  }
}
