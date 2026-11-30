/**
 * 실감 나는 화면 (사용자: "전체적으로 high fidelity" — 빛·그림자·재질, 기기에 맞춰 자동). 모든 방에 한 번에 걸린다.
 * - 반사: 주변 환경 빛(RoomEnvironment)을 장면에 깔고, 재질마다 세기를 맞춘다 (금속·유리는 또렷, 나무·천은 아주 살짝)
 * - 그림자: 구석·물체 밑·사람 발밑의 은은한 음영 (화면 공간 AO, N8AO)
 * - 빛번짐: 조명·스크린 둘레만 (아주 밝은 곳만)
 * - 계단 현상 다듬기 + 색감(ACES)
 * 단계(high·mid·low)는 quality.ts.
 */
import { useFrame, useThree } from '@react-three/fiber'
import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { useEffect, useLayoutEffect, useRef } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import type { RoomId } from '../config/church'
import { QUALITY, envIntensityFor, type Quality } from './quality'

function tuneSceneEnv(scene: THREE.Scene) {
  scene.traverse((o) => {
    const mats = (o as THREE.Mesh).material
    if (!mats) return
    for (const m of Array.isArray(mats) ? mats : [mats]) {
      const sm = m as THREE.MeshStandardMaterial
      if (!sm.isMeshStandardMaterial || sm.userData.envTuned) continue
      sm.envMapIntensity = envIntensityFor(sm)
      sm.userData.envTuned = true
    }
  })
}

/** 주변 환경 빛 + 재질별 반사 세기 (방 이동 시 즉시·새 재질도 바로 맞춘다) */
function Reflections({ room }: { room: RoomId }) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const acc = useRef(0)
  const burst = useRef(0)
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = env
    return () => {
      scene.environment = null
      env.dispose()
      pmrem.dispose()
    }
  }, [gl, scene])
  useLayoutEffect(() => {
    tuneSceneEnv(scene)
    burst.current = 4
    acc.current = 0
  }, [scene, room])
  useFrame((_, dt) => {
    if (burst.current > 0) {
      burst.current--
      tuneSceneEnv(scene)
      return
    }
    acc.current += dt
    if (acc.current < 0.5) return
    acc.current = 0
    tuneSceneEnv(scene)
  })
  return null
}

/** 구석 음영(AO)으로 어두워진 만큼 노출을 올려 방마다 맞춰 둔 밝기를 지킨다 */
const AO_EXPOSURE = 1.05

function ExposureLift({ k }: { k: number }) {
  const gl = useThree((s) => s.gl)
  useEffect(() => {
    const base = gl.toneMappingExposure
    gl.toneMappingExposure = base * k
    return () => {
      gl.toneMappingExposure = base
    }
  }, [gl, k])
  return null
}

export default function Effects({ quality, room }: { quality: Quality; room: RoomId }) {
  const q = QUALITY[quality]
  return (
    <>
      {q.reflections && <Reflections room={room} />}
      {q.ao && <ExposureLift k={AO_EXPOSURE} />}
      {(q.ao || q.bloom) && (
        <EffectComposer multisampling={0}>
          {q.ao ? (
            <N8AO
              halfRes={q.ao.halfRes}
              aoSamples={q.ao.samples}
              denoiseSamples={q.ao.halfRes ? 4 : 8}
              aoRadius={q.ao.radius}
              distanceFalloff={1}
              intensity={q.ao.intensity}
              color="#2a1d14"
            />
          ) : (
            <></>
          )}
          {q.bloom ? <Bloom mipmapBlur luminanceThreshold={1.04} luminanceSmoothing={0.08} intensity={0.38} radius={0.55} /> : <></>}
          {q.smaa ? <SMAA /> : <></>}
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      )}
    </>
  )
}
