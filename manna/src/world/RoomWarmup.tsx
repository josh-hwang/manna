/**
 * 문을 지날 때 끊김 줄이기 (사용자 요청 '문 통과할 때 버퍼링이 심하다').
 * 새 방의 재질(셰이더)을 첫 화면을 그리기 전에 뒤에서 미리 준비한다 (compileAsync).
 * 준비하는 동안 World 는 3D 그리기를 잠시 멈추고 화면을 살짝 어둡게 덮는다 — 예전처럼 한 프레임에 몰아서 준비하느라 0.4~2초 멈추지 않는다.
 */
import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import * as THREE from 'three'
import type { RoomId } from '../config/church'

/** 준비가 이보다 오래 걸리면 기다리지 않고 그냥 그린다 */
const MAX_WAIT_MS = 2500

export default function RoomWarmup({ room, composer, onReady }: {
  room: RoomId
  /** 효과(EffectComposer)를 쓰면 장면을 렌더 타깃에 그리니, 같은 조건으로 준비해야 다시 만들지 않는다 */
  composer: boolean
  onReady(room: RoomId): void
}) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)

  useEffect(() => {
    let done = false
    const finish = () => {
      if (done) return
      done = true
      onReady(room)
    }
    const fallback = setTimeout(finish, MAX_WAIT_MS)
    // 새 방의 다른 effect(사람들·소품 만들기)가 끝난 뒤에 준비한다
    const start = setTimeout(() => {
      const prev = gl.getRenderTarget()
      const rt = composer ? new THREE.WebGLRenderTarget(1, 1) : null
      try {
        gl.setRenderTarget(rt)
        const ready = gl.compileAsync(scene, camera)
        gl.setRenderTarget(prev)
        ready.then(finish, finish)
      } catch {
        gl.setRenderTarget(prev)
        finish()
      } finally {
        rt?.dispose()
      }
    }, 0)
    return () => {
      done = true
      clearTimeout(fallback)
      clearTimeout(start)
    }
  }, [room, gl, scene, camera, composer, onReady])

  return null
}
