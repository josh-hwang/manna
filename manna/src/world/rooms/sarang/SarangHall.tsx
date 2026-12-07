/**
 * 사랑홀(본당) — docs/reference/sarang_hall.html 재현.
 * 건축은 build.ts, 군중은 crowd.ts, 좌표는 layout.ts. 여기서는 조명·안개·프레임 갱신·정리만.
 */
import { useFrame, useThree } from '@react-three/fiber'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { usePlayer } from '../../../state/player'
import { SermonButton } from '../../../worship/SermonPicker'
import { useModalClose } from '../../../ui/useModalClose'
import WorshipScreen from '../../../worship/WorshipScreen'
import { BaseLights, Door } from '../Lobby'
import { PALETTE, hex } from '../../palette'
import { watchStandUp } from './standUp'
import { buildSarangHall } from './build'
import { buildCrowd, gatherPeople } from './crowd'
import { PEWS, isReservedPew, zf } from './layout'
import { SCREEN_REDRAW_S, VERSES, drawClock, drawScreens, makeSquares, screensToDraw } from './textures'
import { useWorship } from '../../../worship/worship'
import PraiseBand from '../feat/sojeong/PraiseBand'
import StandingPeople from '../feat/sojeong/npc/StandingPeople'
import { setNpcSeats } from '../feat/sojeong/sarangSeats'

/** 레퍼런스 군중 수: 데스크톱 ~800, 터치 기기 ~300 */
const crowdTarget = () => (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches ? 150 : 250) // 두세 자리씩 띄워 여유 있게 (사용자: 다닥다닥 말 것)

/** 이 z 보다 무대 쪽으로 오면 찬양팀이 신나게 찬양 (강단 앞 몇 줄) */
const HYPE_Z = 8

const STAGE_LIGHTS: [number, number, number, number][] = [[-10, 8, -4, 0.38], [10, 8, -4, 0.38], [0, 9, -2, 0.42], [0, 4, -6, 0.25]]
/** 2차 톤: 강단은 따뜻한 흰빛(sun), 회중석은 아이보리 조명(lamp) */
const STAGE_LAMP = hex(PALETTE.sun)
const HALL_LAMP = hex(PALETTE.lamp)
const HALL_LIGHTS: [number, number, number][] = [[-12, 4.6, 22], [12, 4.6, 22], [0, 4.6, 24], [0, 4.6, 16], [-20, 4.6, 8], [20, 4.6, 8]]

export default function SarangHall() {
  const scene = useThree((s) => s.scene)
  const hall = useMemo(buildSarangHall, [])
  const crowd = useMemo(() => {
    const people = gatherPeople(PEWS, zf, isReservedPew, crowdTarget())
    setNpcSeats(people.map((p): [number, number] => [p.x, p.z])) // '이 줄에 앉기' 가 회중 자리를 피한다
    return buildCrowd(people)
  }, [])
  const squares = useMemo(makeSquares, [])
  useEffect(() => () => {
    hall.dispose()
    crowd.dispose()
  }, [hall, crowd])

  // 레퍼런스 S.fog
  useEffect(() => {
    const prev = scene.fog
    scene.fog = new THREE.Fog(0x2e2419, 40, 90)
    return () => {
      scene.fog = prev
    }
  }, [scene])

  // standUp(): 회중석에서 일어나면 가로 통로 지점으로 (기도에서 일어날 때는 제자리)
  useEffect(() => watchStandUp(), [])

  // 스크린·시계 모두 0.5초마다 다시 그림 (첫 프레임에 바로 그린다)
  const tick = useRef({ scr: 1, clk: 1 })
  // 무대에 다가가면(강단 앞 HYPE_Z 보다 앞) 찬양팀이 손 들고 박수 치며 찬양 — 부드럽게 켜고 끈다 (소정 작업, 사용자 요청)
  const hype = useRef(0)
  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime
    const dt = Math.min(delta, 0.05)
    const pz = usePlayer.getState().pos[1]
    const want = pz < HYPE_Z ? 1 : 0
    hype.current += (want - hype.current) * Math.min(1, dt * 2.5)
    crowd.animate(t, hype.current)
    const k = tick.current
    k.scr += dt
    if (k.scr > SCREEN_REDRAW_S) {
      // 서 있을 때 시작한 예배 영상 iframe이 스크린 0을 덮는다 (앉으면 2D 패널로 옮겨 가 0번이 다시 보인다)
      const covered = useWorship.getState().started && usePlayer.getState().pose !== 'sit'
      drawScreens(screensToDraw(hall.screens, covered), squares, t)
      k.scr = 0
    }
    k.clk += dt
    if (k.clk > 0.5) {
      drawClock(hall.clock, Date.now())
      k.clk = 0
    }
  })

  return (
    <group>
      <BaseLights hemi={0.58} amb={0.16} keyLight={0.35} />
      {STAGE_LIGHTS.map(([x, y, z, i]) => (
        <pointLight key={`${x},${y},${z}`} args={[STAGE_LAMP, i, 22, 1.8]} position={[x, y, z]} />
      ))}
      {HALL_LIGHTS.map(([x, y, z]) => (
        <pointLight key={`${x},${y},${z}`} args={[HALL_LAMP, 0.38, 14, 1.8]} position={[x, y, z]} />
      ))}
      <primitive object={hall.root} />
      {/* 강단 오른편 찬양팀 밴드: 드럼 · 전자피아노 · 기타 연주자 (소정 작업) */}
      <PraiseBand />
      {/* 강단 가운데 목사님 (소정 작업, 사용자 요청) */}
      <StandingPeople room="sanctuary" />
      <primitive object={crowd.group} />
      {/* Task 7: 큰 왼쪽 LED 스크린 위 예배 영상 (서 있을 때) */}
      <WorshipScreen />
      {/* 로비로 나가는 금색 문 (뒤쪽 벽 가운데) */}
      <Door position={[0, 31.85]} ry={Math.PI} kind="gold" label="로비" />
    </group>
  )
}

/** 앉은 동안 하단 바: [📖 말씀] [설교 선택] */
export function SarangSeatExtra() {
  return (
    <>
      <VerseButton />
      <SermonButton />
    </>
  )
}

/** 앉은 동안 하단 바의 [📖 말씀] + 레퍼런스 openVerse() 카드 */
export function VerseButton() {
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  useModalClose(close, open)
  return (
    <>
      <button onClick={() => setOpen(true)}>📖 말씀</button>
      {open && (
        <div className="modal" onPointerDown={(e) => e.target === e.currentTarget && close()}>
          <div className="card">
            <h2>나를 따르라</h2>
            <div className="sub">오늘의 설교 본문</div>
            <div className="verse">{VERSES[0][0]}</div>
            <div className="ref">{VERSES[0][1]} (개역한글)</div>
            <div className="verse" style={{ fontSize: 16 }}>{VERSES[1][0]}</div>
            <div className="ref">{VERSES[1][1]}</div>
            <div className="row">
              <button className="btn p" onClick={close}>아멘</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
