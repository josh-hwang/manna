/**
 * 교회 바깥 (지상주차장 · 계단 · 광장) — 사용자가 보낸 영상 재현. 건축은 build.ts, 좌표는 layout.ts.
 * 낮빛: 반구광 + 해 (점광원 없음).
 */
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { PALETTE, hex } from '../../palette'
import { getTimeOfDay } from '../../renderer'

const OUTDOOR_LIGHT = {
  sunrise: { sky: 0xff9944, ground: 0x443322, ambient: 0.15, sun: 0xffaa55, sunI: 0.7, sunPos: [-120, 30, 60] as [number, number, number] },
  day:     { sky: hex(PALETTE.skyZenith), ground: hex(PALETTE.facadeStone), ambient: 0.12, sun: hex(PALETTE.sun), sunI: 0.9, sunPos: [-120, 90, 60] as [number, number, number] },
  sunset:  { sky: 0xff6633, ground: 0x332211, ambient: 0.1, sun: 0xff5522, sunI: 0.6, sunPos: [120, 20, -60] as [number, number, number] },
  night:   { sky: 0x111122, ground: 0x0a0a10, ambient: 0.04, sun: 0x334466, sunI: 0.15, sunPos: [-60, 40, 30] as [number, number, number] },
}

function OutdoorLighting() {
  const t = OUTDOOR_LIGHT[getTimeOfDay()]
  return <>
    <hemisphereLight args={[t.sky, t.ground, 0.6]} />
    <ambientLight args={[t.ambient > 0.1 ? 0xfff5e6 : 0x8899cc, t.ambient]} />
    <directionalLight args={[t.sun, t.sunI]} position={t.sunPos} />
    <directionalLight args={[t.sun, t.sunI * 0.6]} position={[t.sunPos[0] * -1, t.sunPos[1] * 0.8, t.sunPos[2] * -1]} />
  </>
}
import { usePeers } from '../../../net/presence'
import { usePlayer } from '../../../state/player'
import { buildOutside } from './build'
import { sparkleLevel } from './layout'
import ParkingCars from '../feat/sojeong/parking/ParkingCars'
import StandingPeople from '../feat/sojeong/npc/StandingPeople'

const GOLD = new THREE.Color(hex(PALETTE.bigTreeGold))
const WHITE = new THREE.Color(hex(PALETTE.white))
const DIM = new THREE.Color(hex(PALETTE.bigTreeGold)).multiplyScalar(0.45)
const _c = new THREE.Color()

export default function Outside() {
  const scene = useMemo(buildOutside, [])
  useEffect(() => () => scene.dispose(), [scene])
  // 바깥에 있는 동안만: 하늘빛 배경 + 먼 곳이 하늘로 스미는 옅은 안개 (나가면 원래대로)
  const three = useThree((s) => s.scene)
  useEffect(() => {
    const bg = three.background, fog = three.fog
    three.background = new THREE.Color(hex(PALETTE.skyHorizon))
    three.fog = new THREE.Fog(hex(PALETTE.skyHorizon), 110, 150)
    return () => {
      three.background = bg
      three.fog = fog
    }
  }, [three])
  // 사람이 트리에 다가가면 반짝반짝: 전구가 하나씩 깜빡이며 흰빛으로 빛나고, 반짝이 가루가 위로 오르고, 꼭대기 별이 숨 쉬듯 커졌다 작아진다
  const level = useRef(0)
  useFrame(({ clock }, dt) => {
    const { bulbs, star, sparkles, base } = scene.tree
    const me = usePlayer.getState().pos
    let want = sparkleLevel(me[0], me[1])
    for (const p of Object.values(usePeers.getState().peers)) want = Math.max(want, sparkleLevel(p.pos[0], p.pos[1]))
    level.current += (want - level.current) * Math.min(1, dt * 2.5)
    const L = level.current, t = clock.elapsedTime
    const mat = sparkles.material as THREE.PointsMaterial
    if (L < 0.01) {
      if (mat.opacity !== 0) {
        mat.opacity = 0
        for (let i = 0; i < bulbs.count; i++) bulbs.setColorAt(i, GOLD)
        bulbs.instanceColor!.needsUpdate = true
        star.scale.setScalar(1)
      }
      return
    }
    for (let i = 0; i < bulbs.count; i++) {
      const w = 0.5 + 0.5 * Math.sin(t * (2.2 + (i % 7) * 0.55) + i * 12.9898)
      const k = w * w * w // 짧게 번쩍
      _c.copy(GOLD).lerp(DIM, L * (1 - w) * 0.8).lerp(WHITE, L * k * 0.85)
      bulbs.setColorAt(i, _c)
    }
    bulbs.instanceColor!.needsUpdate = true
    star.scale.setScalar(1 + L * (0.18 + 0.12 * Math.sin(t * 3)))
    star.rotation.y = t * 0.6 * L
    mat.opacity = L * (0.75 + 0.25 * Math.sin(t * 7))
    const pos = sparkles.geometry.getAttribute('position') as THREE.BufferAttribute
    for (let i = 0; i < pos.count; i++) {
      const rise = ((t * (0.5 + (i % 5) * 0.15) + i * 0.37) % 3) - 1
      pos.setY(i, base[i * 3 + 1] + rise)
      pos.setX(i, base[i * 3] + Math.sin(t + i) * 0.15)
    }
    pos.needsUpdate = true
  })
  return (
    <group>
      {/* 땅 반사는 따뜻한 돌빛(풀빛이면 그늘 벽이 올리브색이 된다) */}
      <OutdoorLighting />
      <primitive object={scene.root} />
      <ParkingCars />
      <StandingPeople room="outside" />
    </group>
  )
}
