/**
 * 유리문에 앞 사물이 비치게 (소정 작업, 사용자 요청: '이 메타버스에 있는 모든 유리문들은 앞 사물들이 비치도록').
 *
 * addGlassReflection(유리 판 메시, 폭, 높이): 그 판 바로 앞(로컬 +z)에 반투명 거울 한 겹을 붙인다 — 원래 유리 모습(그림·투명)은 그대로,
 * 그 위에 앞쪽 풍경이 옅게 비친다. 거울은 장면을 한 번 더 그리므로 휴대폰에서도 가볍게:
 * <MirrorBudget /> 가 매 프레임 '내 앞쪽 30m 안에서 가장 가까운 두 장'만 켠다 (보고 있는 문만 비친다).
 * 방이 바뀌어 장면에서 빠진 거울은 여기서 알아서 정리(dispose)한다.
 */
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { PALETTE as P, hex } from '../../../palette'

/** 반투명 거울 셰이더: 비친 풍경 × 색 을 opacity 만큼만 덮는다 (원래 Reflector 는 불투명) */
const GlassReflectShader = {
  name: 'GlassReflectShader',
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, opacity: { value: 0.35 } },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vUv;
    #include <common>
    #include <logdepthbuf_pars_vertex>
    void main() {
      vUv = textureMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      #include <logdepthbuf_vertex>
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 color;
    uniform sampler2D tDiffuse;
    uniform float opacity;
    varying vec4 vUv;
    #include <logdepthbuf_pars_fragment>
    void main() {
      #include <logdepthbuf_fragment>
      vec4 base = texture2DProj(tDiffuse, vUv);
      gl_FragColor = vec4(base.rgb * color, opacity);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}

const MIRRORS = new Set<Reflector>()

/**
 * pane: 유리 판 메시(PlaneGeometry 면 그대로, 상자면 앞면 두께 front 를 준다). 거울은 pane 의 자식으로 로컬 +z 쪽 앞에 붙는다.
 * opacity: 비침 세기 (0.2 옅게 ~ 0.5 진하게)
 */
export function addGlassReflection(pane: THREE.Object3D, w: number, h: number, opts: { front?: number; opacity?: number; tint?: string } = {}): Reflector {
  const m = new Reflector(new THREE.PlaneGeometry(w, h), {
    textureWidth: 512, textureHeight: Math.max(256, Math.round((512 * h) / Math.max(w, 0.1))),
    color: hex(opts.tint ?? P.steel), clipBias: 0.003, shader: GlassReflectShader,
  })
  const mat = m.material as THREE.ShaderMaterial
  mat.transparent = true
  mat.depthWrite = false
  mat.uniforms.opacity.value = opts.opacity ?? 0.35
  m.position.z = (opts.front ?? 0) + 0.006
  m.visible = false // MirrorBudget 가 켠다
  m.name = 'glass-reflection'
  pane.add(m)
  MIRRORS.add(m)
  return m
}

const RANGE = 30
const _p = new THREE.Vector3(), _n = new THREE.Vector3(), _q = new THREE.Quaternion()

/** 매 프레임: 카메라 앞쪽(거울이 카메라를 향함) RANGE 안 거울 중 가까운 MAX_ON 장만 켠다. 장면에서 빠진 거울은 정리 */
export function MirrorBudget({ maxOn = 2 }: { maxOn?: number }) {
  const scene = useThree((s) => s.scene)
  useFrame(({ camera }) => {
    const cands: { m: Reflector; d: number }[] = []
    for (const m of MIRRORS) {
      let root: THREE.Object3D = m
      while (root.parent) root = root.parent
      if (root !== scene) {
        // 한 번 장면에 있다가 빠졌다(방을 떠남) → 렌더 타깃까지 정리. 아직 장면에 안 붙은(방을 짓는 중) 거울은 기다린다
        if (m.userData.seen) {
          MIRRORS.delete(m)
          m.dispose()
        }
        continue
      }
      m.userData.seen = true
      m.getWorldPosition(_p)
      _n.set(0, 0, 1).applyQuaternion(m.getWorldQuaternion(_q))
      const toCam = camera.position.clone().sub(_p)
      const d = toCam.length()
      m.visible = false
      if (d < RANGE && toCam.dot(_n) > 0) cands.push({ m, d })
    }
    cands.sort((a, b) => a.d - b.d)
    for (let i = 0; i < Math.min(maxOn, cands.length); i++) cands[i].m.visible = true
  })
  return null
}
