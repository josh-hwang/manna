/**
 * 사랑홀 앞 광장 큰 크리스마스트리 (사진): 짙은 잎 원뿔 · 금빛 작은 전구 · 빨간 방울 · 분홍 네모서리 별 · 'Merry Christmas' · 꼭대기 흰 별.
 * 바깥(rooms/outside)과 사랑홀 로비 1F·2F 유리 너머 광장(rooms/lobby)이 같은 트리를 쓴다 — 좌표는 같은 x·z (PLAZA_TREE), 밑동 높이 y0 만 다르다.
 */
import * as THREE from 'three'
import { PALETTE as P, hex } from '../../palette'
import { PLAZA_TREE } from './layout'

type Item = { p: [number, number, number] }

export interface PlazaTree {
  root: THREE.Group
  bulbs: THREE.InstancedMesh
  star: THREE.Group
  sparkles: THREE.Points
  base: Float32Array
  dispose(): void
}

export function buildPlazaTree(y0: number): PlazaTree {
  const S = new THREE.Group()
  S.name = 'plaza-tree'
  const T = PLAZA_TREE
  const own: THREE.Texture[] = []
  const tex = (w: number, h: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void) => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    draw(c.getContext('2d')!, w, h)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    own.push(t)
    return t
  }
  const M = (c: string, o?: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ color: hex(c), roughness: 0.75, ...o })
  const basic = (o: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial(o)
  const add = <O extends THREE.Object3D>(o: O) => (S.add(o), o)
  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, ry = 0) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.rotation.y = ry
    return add(m)
  }
  const plane = (w: number, h: number, mat: THREE.Material, x: number, y: number, z: number, ry = 0) => mesh(new THREE.PlaneGeometry(w, h), mat, x, y, z, ry)
  const o3 = new THREE.Object3D()
  const instanced = (geo: THREE.BufferGeometry, mat: THREE.Material, items: Item[]) => {
    const im = new THREE.InstancedMesh(geo, mat, items.length)
    items.forEach(({ p }, i) => {
      o3.position.set(...p)
      o3.updateMatrix()
      im.setMatrixAt(i, o3.matrix)
    })
    im.frustumCulled = false
    return add(im)
  }

    const coneH = T.h - 2
    mesh(new THREE.ConeGeometry(T.r, coneH, 24, 6), M(P.bigTreeFir, { roughness: 1, flatShading: true }), T.x, y0 + coneH / 2, T.z)
    // 밑동 둘레 받침
    mesh(new THREE.CylinderGeometry(T.r + 0.15, T.r + 0.25, 0.35, 24), M(P.bigTreeFir, { roughness: 0.95 }), T.x, y0 + 0.17, T.z)
    const onCone = (h: number, a: number, out = 0.05): [number, number, number] => {
      const r = T.r * (1 - h / coneH) + out
      return [T.x + Math.cos(a) * r, y0 + h, T.z + Math.sin(a) * r]
    }
    // 금빛 작은 전구 (빛을 받지 않고 스스로 밝게)
    const gold: Item[] = []
    for (let i = 0; i < 2200; i++) gold.push({ p: onCone(0.3 + (i / 2200) * (coneH - 0.7), i * 2.39996, 0.04) })
    const treeBulbs = instanced(new THREE.SphereGeometry(0.1, 6, 4), basic({ color: hex(P.white) }), gold)
    const gc = new THREE.Color(hex(P.bigTreeGold))
    for (let i = 0; i < gold.length; i++) treeBulbs.setColorAt(i, gc)
    // 다가가면 트리 둘레로 올라가는 반짝이 가루 (처음엔 안 보임)
    const N = 220
    const sparkleBase = new Float32Array(N * 3)
    for (let i = 0; i < N; i++) {
      const h = Math.random() * (coneH + 1)
      const a = Math.random() * Math.PI * 2
      const r = T.r * Math.max(0, 1 - h / coneH) + 0.4 + Math.random() * 1.6
      sparkleBase.set([T.x + Math.cos(a) * r, y0 + h, T.z + Math.sin(a) * r], i * 3)
    }
    const sg = new THREE.BufferGeometry()
    sg.setAttribute('position', new THREE.Float32BufferAttribute(sparkleBase.slice(), 3))
    const glint = tex(64, 64, (g, W, H) => {
      const gr = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2)
      gr.addColorStop(0, 'rgba(255,255,255,1)')
      gr.addColorStop(0.25, 'rgba(255,226,150,0.9)')
      gr.addColorStop(1, 'rgba(255,200,90,0)')
      g.fillStyle = gr
      g.fillRect(0, 0, W, H)
      g.fillStyle = 'rgba(255,255,255,0.9)'
      g.fillRect(W / 2 - 1, 4, 2, H - 8)
      g.fillRect(4, H / 2 - 1, W - 8, 2)
    })
    const treeSparkles = new THREE.Points(sg, new THREE.PointsMaterial({ map: glint, size: 0.55, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }))
    treeSparkles.frustumCulled = false
    add(treeSparkles)
    // 빨간 방울
    const balls: Item[] = []
    for (let i = 0; i < 150; i++) balls.push({ p: onCone(0.5 + (i / 150) * (coneH - 1.4), i * 1.7, 0.12) })
    instanced(new THREE.SphereGeometry(0.22, 10, 8), M(P.bigTreeBall, { roughness: 0.3, metalness: 0.3 }), balls)
    // 분홍 네모서리 별 (광장 쪽을 본다)
    const star4 = (rOut: number, rIn: number) => {
      const sh = new THREE.Shape()
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + Math.PI / 2, r = i % 2 ? rIn : rOut
        sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r)
      }
      return new THREE.ShapeGeometry(sh)
    }
    const pinkGeo = star4(0.6, 0.17)
    const pinkMat = basic({ color: hex(P.bigTreePink), side: THREE.DoubleSide })
    // 광장 한가운데라 네 방향 어디서 봐도 별이 보이게, 아래에서 위로 돌아가며
    for (let i = 0; i < 22; i++) {
      const h = 1.3 + (i / 22) * (coneH - 3.5)
      const ang = i * 2.39996
      const q = onCone(h, ang, 0.16)
      mesh(pinkGeo, pinkMat, q[0], q[1], q[2], Math.atan2(Math.cos(ang), Math.sin(ang)))
    }
    // 'Merry Christmas' 금빛 글씨: 계단에서 올라오는 쪽(남)과 사랑홀 유리문 쪽(동)
    const merry = tex(512, 192, (g, W, H) => {
      g.clearRect(0, 0, W, H)
      g.fillStyle = P.bigTreeGold
      g.font = `italic 600 ${H * 0.36}px serif`
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText('Merry', W / 2, H * 0.3)
      g.fillText('Christmas', W / 2, H * 0.72)
    })
    for (const ang of [Math.PI / 2, 0]) {
      const q = onCone(coneH * 0.42, ang, 0.3)
      plane(3.6, 1.35, basic({ map: merry, transparent: true, depthWrite: false, side: THREE.DoubleSide }), q[0], q[1], q[2], Math.atan2(Math.cos(ang), Math.sin(ang)))
    }
    // 꼭대기 흰 별 (빛나는 네모서리 별, 두 겹 엇갈려 어느 쪽에서도 보인다)
    const topStar = star4(1.2, 0.26)
    const white = basic({ color: hex(P.white), side: THREE.DoubleSide })
    const treeStar = new THREE.Group()
    treeStar.position.set(T.x, y0 + coneH + 1.1, T.z)
    for (const ry of [0, Math.PI / 2]) {
      const m = new THREE.Mesh(topStar, white)
      m.rotation.y = ry
      treeStar.add(m)
    }
    add(treeStar)

  return {
    root: S,
    bulbs: treeBulbs,
    star: treeStar,
    sparkles: treeSparkles,
    base: sparkleBase,
    dispose() {
      S.traverse((o) => {
        const m = o as THREE.Mesh
        if (m.geometry) m.geometry.dispose()
        if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose())
        if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose()
      })
      own.forEach((t) => t.dispose())
    },
  }
}
