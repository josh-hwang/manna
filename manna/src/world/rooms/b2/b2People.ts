/**
 * B2 식당 식사하는 사람들 8명 — 샐러드 · 도시락 · 식판 · 마주 앉아 대화하며 식사.
 * 순수 PALETTE 상수만 사용하며, 의자 좌표(DINING_TABLES)와 맞춰 배치한다.
 */
import * as THREE from 'three'
import { buildCrowd, type CrowdPerson } from '../../avatar/blockyCrowd'
import { PALETTE as P, hex } from '../../palette'
import { DINING_TABLES, DINING_TABLE_SIZE } from './layout'

export type MealKind = 'salad' | 'bento' | 'tray' | 'chat'

export interface B2Diner {
  id: string
  meal: MealKind
  tableIdx: number
  chairIdx: number
  x: number
  z: number
  ry: number
  top: string
  bottom: string
  long: boolean
}

const DINER_SPECS: {
  tableIdx: number
  chairIdx: number
  meal: MealKind
  top: string
  bottom: string
  long: boolean
}[] = [
  { tableIdx: 1, chairIdx: 0, meal: 'salad', top: P.wearSage, bottom: P.wearCharcoal, long: true },
  { tableIdx: 6, chairIdx: 3, meal: 'salad', top: P.carPink, bottom: P.dark, long: true },
  { tableIdx: 3, chairIdx: 1, meal: 'bento', top: P.wearDenim, bottom: P.dark, long: false },
  { tableIdx: 14, chairIdx: 2, meal: 'bento', top: P.wearBeige, bottom: P.wearCharcoal, long: true },
  { tableIdx: 4, chairIdx: 2, meal: 'tray', top: P.wearNavy, bottom: P.wearCharcoal, long: false },
  { tableIdx: 11, chairIdx: 0, meal: 'tray', top: P.wearOat, bottom: P.dark, long: true },
  // 마주 앉아 대화하며 식사하는 2명 (같은 테이블 0번·2번 좌석)
  { tableIdx: 8, chairIdx: 0, meal: 'chat', top: P.wearWine, bottom: P.wearCharcoal, long: true },
  { tableIdx: 8, chairIdx: 2, meal: 'chat', top: P.wearCamel, bottom: P.dark, long: false },
]

export const B2_DINERS: B2Diner[] = DINER_SPECS.map((s, i) => {
  const t = DINING_TABLES[s.tableIdx]
  const [x, z] = t.chairs[s.chairIdx]
  return {
    ...s,
    id: `b2-diner:${i}`,
    x,
    z,
    ry: z < t.z ? 0 : Math.PI,
  }
})

export function buildB2People(): { group: THREE.Group; update(t: number): void; dispose(): void } {
  const TABLE_TOP = DINING_TABLE_SIZE.h + 0.02
  const root = new THREE.Group()
  root.name = 'b2-people'

  const list: CrowdPerson[] = B2_DINERS.map((d) => ({
    m: new THREE.Matrix4().makeRotationY(d.ry).setPosition(d.x, 0, d.z),
    top: d.top,
    bottom: d.bottom,
    sit: true,
    long: d.long,
    arms: [[-0.74, 0.36], [-0.92, 0.26]],
    head: { tilt: 0.14, roll: 0 },
    seed: d.id,
  }))
  const crowd = buildCrowd(list)
  root.add(crowd.group)

  const props = new THREE.Group()
  props.name = 'b2-people-meals'
  root.add(props)

  const mats: THREE.Material[] = []
  const geos: THREE.BufferGeometry[] = []
  const M = (c: string, o: THREE.MeshStandardMaterialParameters = {}) => {
    const m = new THREE.MeshStandardMaterial({ color: hex(c), roughness: 0.6, ...o })
    mats.push(m)
    return m
  }
  const G = <T extends THREE.BufferGeometry>(geo: T) => {
    geos.push(geo)
    return geo
  }
  const place = (obj: THREE.Object3D, d: B2Diner, lx: number, y: number, lz: number) => {
    obj.position.set(
      d.x + Math.cos(d.ry) * lx + Math.sin(d.ry) * lz,
      y,
      d.z - Math.sin(d.ry) * lx + Math.cos(d.ry) * lz,
    )
    obj.rotation.y = d.ry
  }

  const whiteMat = M(P.white, { roughness: 0.35 })
  const greenMat = M(P.leafGreen, { roughness: 0.75 })
  const redMat = M(P.flyerPink, { roughness: 0.65 })
  const yellowMat = M(P.flyerYellow, { roughness: 0.65 })
  const orangeMat = M(P.flyerOrange, { roughness: 0.65 })
  const darkMat = M(P.dark, { roughness: 0.75 })
  const steelMat = M(P.steel, { metalness: 0.72, roughness: 0.3 })
  const woodMat = M(P.woodDeep, { roughness: 0.6 })
  const soupMat = M(P.wood, { roughness: 0.3 })

  // 샐러드 그릇 + 채소·토핑
  const bowlGeo = G(new THREE.CylinderGeometry(0.11, 0.065, 0.065, 16).translate(0, 0.033, 0))
  const lettuceGeo = G(new THREE.SphereGeometry(0.045, 8, 6))
  const dotGeo = G(new THREE.SphereGeometry(0.022, 8, 6))
  const utensilGeo = G(new THREE.BoxGeometry(0.012, 0.008, 0.16))

  // 도시락
  const bentoBoxGeo = G(new THREE.BoxGeometry(0.24, 0.048, 0.17).translate(0, 0.024, 0))
  const riceBlockGeo = G(new THREE.BoxGeometry(0.095, 0.02, 0.12).translate(0, 0.045, 0))
  const sideGeo = G(new THREE.BoxGeometry(0.055, 0.018, 0.055).translate(0, 0.044, 0))

  // 식판 + 밥·국·반찬
  const trayGeo = G(new THREE.BoxGeometry(0.32, 0.018, 0.22).translate(0, 0.009, 0))
  const riceDomeGeo = G(new THREE.SphereGeometry(0.048, 10, 6).scale(1, 0.55, 1))
  const soupGeo = G(new THREE.CylinderGeometry(0.046, 0.036, 0.025, 12).translate(0, 0.024, 0))
  const cupGeo = G(new THREE.CylinderGeometry(0.036, 0.028, 0.085, 10).translate(0, 0.043, 0))

  const addSalad = (d: B2Diner) => {
    const grp = new THREE.Group()
    grp.add(new THREE.Mesh(bowlGeo, whiteMat))
    for (const [ox, oz] of [[-0.03, -0.02], [0.03, -0.015], [0, 0.028]] as const) {
      const m = new THREE.Mesh(lettuceGeo, greenMat)
      m.position.set(ox, 0.065, oz)
      grp.add(m)
    }
    const tom = new THREE.Mesh(dotGeo, redMat)
    tom.position.set(0.025, 0.095, 0.01)
    const egg = new THREE.Mesh(dotGeo, yellowMat)
    egg.position.set(-0.025, 0.092, -0.01)
    const fork = new THREE.Mesh(utensilGeo, steelMat)
    fork.position.set(0.14, 0.006, 0)
    grp.add(tom, egg, fork)
    place(grp, d, 0, TABLE_TOP, 0.56)
    props.add(grp)
  }

  const addBento = (d: B2Diner, lx = 0) => {
    const grp = new THREE.Group()
    grp.add(new THREE.Mesh(bentoBoxGeo, darkMat))
    const rice = new THREE.Mesh(riceBlockGeo, whiteMat)
    rice.position.x = -0.055
    const side1 = new THREE.Mesh(sideGeo, orangeMat)
    side1.position.set(0.035, 0, -0.035)
    const side2 = new THREE.Mesh(sideGeo, greenMat)
    side2.position.set(0.035, 0, 0.035)
    const side3 = new THREE.Mesh(sideGeo, redMat)
    side3.position.set(0.092, 0, 0)
    const stick = new THREE.Mesh(utensilGeo, woodMat)
    stick.position.set(0.15, 0.006, 0)
    grp.add(rice, side1, side2, side3, stick)
    place(grp, d, lx, TABLE_TOP, 0.56)
    props.add(grp)
  }

  const addTray = (d: B2Diner, lx = 0) => {
    const grp = new THREE.Group()
    grp.add(new THREE.Mesh(trayGeo, steelMat))
    const rice = new THREE.Mesh(riceDomeGeo, whiteMat)
    rice.position.set(-0.085, 0.02, -0.04)
    const soup = new THREE.Mesh(soupGeo, soupMat)
    soup.position.set(0.085, 0, -0.04)
    const dish1 = new THREE.Mesh(sideGeo, greenMat)
    dish1.position.set(-0.08, -0.02, 0.055)
    const dish2 = new THREE.Mesh(sideGeo, orangeMat)
    dish2.position.set(0.0, -0.02, 0.055)
    const dish3 = new THREE.Mesh(sideGeo, yellowMat)
    dish3.position.set(0.08, -0.02, 0.055)
    const spoon = new THREE.Mesh(utensilGeo, steelMat)
    spoon.position.set(0.19, 0.006, 0)
    grp.add(rice, soup, dish1, dish2, dish3, spoon)
    place(grp, d, lx, TABLE_TOP, 0.56)
    props.add(grp)
  }

  for (let i = 0; i < B2_DINERS.length; i++) {
    const d = B2_DINERS[i]
    if (d.meal === 'salad') addSalad(d)
    else if (d.meal === 'bento') addBento(d)
    else if (d.meal === 'tray') addTray(d)
    else {
      // 마주 앉아 대화하는 쌍
      if (i % 2 === 0) addTray(d, 0)
      else addBento(d, 0)
      const cup = new THREE.Mesh(cupGeo, whiteMat)
      place(cup, d, 0.22, TABLE_TOP, 0.54)
      props.add(cup)
    }
  }

  return {
    group: root,
    update(t: number) {
      for (let i = 0; i < B2_DINERS.length; i++) {
        const d = B2_DINERS[i]
        const ph = i * 1.45
        if (d.meal === 'chat') {
          const talk = Math.max(0, Math.sin(t * 0.85 + (i % 2 === 0 ? 0 : Math.PI)))
          const scoop = Math.pow(0.5 - 0.5 * Math.cos(t * 1.85 + ph), 1.6)
          const rAx = talk > 0.25
            ? -0.9 - Math.abs(Math.sin(t * 2.8 + ph)) * 0.38
            : -0.92 - scoop * 0.72
          const rAz = talk > 0.25
            ? 0.28 + Math.cos(t * 2.1 + ph) * 0.1
            : 0.24 + scoop * 0.18
          const lAx = -0.74 + Math.sin(t * 1.3 + ph) * 0.06
          crowd.pose(
            i,
            {
              tilt: talk > 0.25
                ? 0.05 + Math.sin(t * 2.3 + ph) * 0.08
                : 0.1 + scoop * 0.12 + Math.max(0, Math.sin(t * 3.6 + ph)) * 0.06,
              roll: Math.sin(t * 1.4 + ph) * (talk > 0.25 ? 0.09 : 0.05),
            },
            [[lAx, 0.36], [rAx, rAz]],
          )
        } else {
          // 숟가락·포크·젓가락을 들고 식사에서 입으로 번갈아 올리는 자연스러운 식사 모션
          const lift = Math.pow(0.5 - 0.5 * Math.cos(t * 2.15 + ph), 1.6)
          const leftRelax: [number, number] = [-0.74 + Math.sin(t * 1.1 + ph) * 0.05, 0.36]
          const rightEat: [number, number] = [-0.92 - lift * 0.72, 0.24 + lift * 0.18]
          crowd.pose(
            i,
            { tilt: 0.12 + lift * 0.14, roll: Math.sin(t * 1.4 + ph) * 0.045 },
            [leftRelax, rightEat],
          )
        }
      }
      crowd.commit()
    },
    dispose() {
      crowd.dispose()
      root.removeFromParent()
      geos.forEach((g) => g.dispose())
      mats.forEach((m) => m.dispose())
    },
  }
}
