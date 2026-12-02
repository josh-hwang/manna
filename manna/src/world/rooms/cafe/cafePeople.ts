/**
 * B1 원형커피숍 사람들: 커피·차·책·핸드폰 손님 7명 + 카운터 판매 직원 1명.
 * 의자/테이블 배치(layout.ts)와 맞춰 순수 데이터로 먼저 정의하고, buildCafePeople()로 블록 사람과 소품을 한 번에 만든다.
 */
import * as THREE from 'three'
import type { DrinkId } from '../../../cafe/drinks'
import { buildCrowd, type CrowdPerson } from '../../avatar/blockyCrowd'
import { PALETTE as P, hex } from '../../palette'
import { CAFE_TABLES, COUNTER, PLATFORM, TABLE_H, polar } from './layout'

export type CafeActivity = 'coffee' | 'tea' | 'book' | 'phone'

export interface CafeGuest {
  id: string
  activity: CafeActivity
  drink: DrinkId
  tableIdx: number
  seatIdx: number
  x: number
  z: number
  tx: number
  tz: number
  ry: number
  top: string
  bottom: string
  long: boolean
}

const GUEST_SPECS: {
  tableIdx: number
  seatIdx: number
  activity: CafeActivity
  drink: DrinkId
  top: string
  bottom: string
  long: boolean
}[] = [
  // spots.test.ts 가 CAFE_TABLES[0] 의 0·마지막 좌석을 사용하므로 1번 좌석에 앉힌다
  { tableIdx: 0, seatIdx: 1, activity: 'coffee', drink: 'americano', top: P.carNavy, bottom: P.dark, long: false },
  { tableIdx: 1, seatIdx: 0, activity: 'tea', drink: 'yuja', top: P.wearSage, bottom: P.dark, long: true },
  { tableIdx: 2, seatIdx: 1, activity: 'book', drink: 'latte', top: P.wearOat, bottom: P.carNavy, long: false },
  { tableIdx: 3, seatIdx: 2, activity: 'phone', drink: 'americano', top: P.wearDenim, bottom: P.dark, long: true },
  { tableIdx: 4, seatIdx: 0, activity: 'coffee', drink: 'latte', top: P.wearBeige, bottom: P.wearCharcoal, long: true },
  { tableIdx: 8, seatIdx: 0, activity: 'coffee', drink: 'choco', top: P.carPink, bottom: P.dark, long: true },
  { tableIdx: 11, seatIdx: 1, activity: 'tea', drink: 'yuja', top: P.wearWine, bottom: P.wearCharcoal, long: false },
]

export const CAFE_GUESTS: CafeGuest[] = GUEST_SPECS.map((s, i) => {
  const t = CAFE_TABLES[s.tableIdx]
  const [x, z] = t.seats[s.seatIdx]
  return {
    ...s,
    id: `cafe-guest:${i}`,
    x,
    z,
    tx: t.x,
    tz: t.z,
    ry: Math.atan2(t.x - x, t.z - z),
  }
})

/** 손님이 앉아 있는 의자 좌표 — '자리에 앉기' 시 다른 빈 의자를 고르도록 한다 */
export const CAFE_GUEST_SEATS: [number, number][] = CAFE_GUESTS.map((g) => [g.x, g.z])

const [bx, bz] = polar((COUNTER.b0 + COUNTER.bFridge) / 2, COUNTER.r0 + COUNTER.depth + 0.75)
export const CAFE_BARISTA = {
  id: 'cafe-barista',
  x: bx,
  z: bz,
  ry: Math.atan2(-bx, -bz),
  top: P.white,
  bottom: P.dark,
  long: true,
}

const DRINK_COLORS: Record<DrinkId, { lid: string; sleeve: string }> = {
  americano: { lid: P.dark, sleeve: P.wood },
  latte: { lid: P.cream, sleeve: P.woodLight },
  yuja: { lid: P.flyerYellow, sleeve: P.goldWarm },
  choco: { lid: P.ring, sleeve: P.woodDeep },
}

export function buildCafePeople(): { group: THREE.Group; dispose(): void } {
  const FY = PLATFORM.h
  const TABLE_TOP = FY + TABLE_H + 0.018
  const root = new THREE.Group()
  root.name = 'cafe-people'

  const list: CrowdPerson[] = [
    ...CAFE_GUESTS.map((g): CrowdPerson => ({
      m: new THREE.Matrix4().makeRotationY(g.ry).setPosition(g.x, FY, g.z),
      top: g.top,
      bottom: g.bottom,
      sit: true,
      long: g.long,
      seed: g.id,
    })),
    {
      m: new THREE.Matrix4().makeRotationY(CAFE_BARISTA.ry).setPosition(CAFE_BARISTA.x, 0, CAFE_BARISTA.z),
      top: CAFE_BARISTA.top,
      bottom: CAFE_BARISTA.bottom,
      sit: false,
      long: CAFE_BARISTA.long,
      seed: CAFE_BARISTA.id,
    },
  ]
  const crowd = buildCrowd(list)
  root.add(crowd.group)

  const props = new THREE.Group()
  props.name = 'cafe-people-props'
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
  const place = (obj: THREE.Object3D, g: { x: number; z: number; ry: number }, lx: number, y: number, lz: number) => {
    obj.position.set(
      g.x + Math.cos(g.ry) * lx + Math.sin(g.ry) * lz,
      y,
      g.z - Math.sin(g.ry) * lx + Math.cos(g.ry) * lz,
    )
    obj.rotation.y = g.ry
  }

  // 소품 공용 기하
  const cupBodyGeo = G(new THREE.CylinderGeometry(0.055, 0.042, 0.13, 12).translate(0, 0.065, 0))
  const cupSleeveGeo = G(new THREE.CylinderGeometry(0.058, 0.05, 0.055, 12).translate(0, 0.065, 0))
  const cupLidGeo = G(new THREE.CylinderGeometry(0.06, 0.058, 0.02, 12).translate(0, 0.138, 0))
  const saucerGeo = G(new THREE.CylinderGeometry(0.095, 0.065, 0.015, 14).translate(0, 0.008, 0))
  const mugBodyGeo = G(new THREE.CylinderGeometry(0.052, 0.045, 0.095, 14).translate(0, 0.055, 0))
  const teaTopGeo = G(new THREE.CylinderGeometry(0.045, 0.045, 0.01, 14).translate(0, 0.098, 0))
  const bookCoverGeo = G(new THREE.BoxGeometry(0.32, 0.018, 0.22))
  const bookPageGeo = G(new THREE.BoxGeometry(0.145, 0.012, 0.2))
  const phoneBodyGeo = G(new THREE.BoxGeometry(0.11, 0.014, 0.19))
  const phoneScreenGeo = G(new THREE.BoxGeometry(0.095, 0.004, 0.165))

  const whiteMat = M(P.white, { roughness: 0.4 })
  const teaLiquidMat = M(P.gold, { roughness: 0.25 })
  const bookCoverMat = M(P.woodDeep, { roughness: 0.65 })
  const phoneCaseMat = M(P.tvBezel, { roughness: 0.35 })
  const phoneScreenMat = M(P.flyerBlue, { roughness: 0.2, emissive: hex(P.sky), emissiveIntensity: 0.45 })

  const addCup = (g: { x: number; z: number; ry: number }, drink: DrinkId, lx: number, y: number, lz: number) => {
    const { lid, sleeve } = DRINK_COLORS[drink]
    const grp = new THREE.Group()
    grp.add(
      new THREE.Mesh(cupBodyGeo, whiteMat),
      new THREE.Mesh(cupSleeveGeo, M(sleeve, { roughness: 0.7 })),
      new THREE.Mesh(cupLidGeo, M(lid, { roughness: 0.5 })),
    )
    place(grp, g, lx, y, lz)
    props.add(grp)
  }

  const addTeaSet = (g: { x: number; z: number; ry: number }, lx: number, y: number, lz: number) => {
    const grp = new THREE.Group()
    grp.add(
      new THREE.Mesh(saucerGeo, whiteMat),
      new THREE.Mesh(mugBodyGeo, whiteMat),
      new THREE.Mesh(teaTopGeo, teaLiquidMat),
    )
    place(grp, g, lx, y, lz)
    props.add(grp)
  }

  for (const g of CAFE_GUESTS) {
    if (g.activity === 'coffee') {
      addCup(g, g.drink, -0.06, TABLE_TOP, 0.58)
    } else if (g.activity === 'tea') {
      addTeaSet(g, 0.05, TABLE_TOP, 0.58)
    } else if (g.activity === 'book') {
      const book = new THREE.Group()
      book.add(new THREE.Mesh(bookCoverGeo, bookCoverMat))
      for (const side of [-1, 1] as const) {
        const page = new THREE.Mesh(bookPageGeo, whiteMat)
        page.position.set(side * 0.075, 0.012, 0)
        page.rotation.z = side * 0.1
        book.add(page)
      }
      place(book, g, -0.05, TABLE_TOP + 0.01, 0.58)
      props.add(book)
      addCup(g, g.drink, 0.22, TABLE_TOP, 0.56)
    } else if (g.activity === 'phone') {
      const phone = new THREE.Group()
      phone.add(new THREE.Mesh(phoneBodyGeo, phoneCaseMat))
      const scr = new THREE.Mesh(phoneScreenGeo, phoneScreenMat)
      scr.position.y = 0.008
      phone.add(scr)
      place(phone, g, 0, FY + 0.87, 0.44)
      phone.rotation.order = 'YXZ'
      phone.rotation.x = -0.65
      props.add(phone)
      addCup(g, g.drink, 0.18, TABLE_TOP, 0.58)
    }
  }

  // 카운터 판매 직원: 짙은 앞치마 + 카운터 위 준비된 음료
  const apronMat = M(P.espresso, { roughness: 0.85 })
  const apron = new THREE.Mesh(G(new THREE.BoxGeometry(0.46, 0.56, 0.03)), apronMat)
  place(apron, CAFE_BARISTA, 0, 0.88, 0.165)
  const strap = new THREE.Mesh(G(new THREE.BoxGeometry(0.24, 0.06, 0.025)), apronMat)
  place(strap, CAFE_BARISTA, 0, 1.19, 0.162)
  props.add(apron, strap)
  addCup(CAFE_BARISTA, 'latte', 0.18, COUNTER.h + 0.02, 1.05)

  return {
    group: root,
    dispose() {
      crowd.dispose()
      root.removeFromParent()
      geos.forEach((g) => g.dispose())
      mats.forEach((m) => m.dispose())
    },
  }
}
