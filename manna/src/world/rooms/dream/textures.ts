/**
 * B2 드림홀 캔버스 텍스처 — 원목 마루, 주름 흰 커튼, 흡음 벽 판넬, 가로 나무 띠, 미세요 목문, 천장 격자광·LED 시계.
 */
import * as THREE from 'three'
import { PALETTE as P } from '../../palette'
import { fitText, rng } from '../lobby/textures'
import { SANS } from '../sarang/textures'
import { canvasTex as tex } from '../tex'

export const PLANK_M = 2.4
export const SLAT_M = 1.2

export interface DreamTextures {
  plank: THREE.CanvasTexture
  curtain: THREE.CanvasTexture
  acoustic: THREE.CanvasTexture
  slat: THREE.CanvasTexture
  glassDoor: THREE.CanvasTexture
  skylightGrid: THREE.CanvasTexture
  plaque: THREE.CanvasTexture
  tvScreen: THREE.CanvasTexture
  clock: THREE.CanvasTexture
  dispose(): void
}

/** 드림홀 원목 양문 ('미세요' 세로 스티커 + 양옆 세로 유리창) — 드림홀 내·외부 공용 */
export function paintDreamDoor(g: CanvasRenderingContext2D, W: number, H: number) {
  g.fillStyle = P.wood
  g.fillRect(0, 0, W, H)
  // 양옆 세로 긴 유리창
  g.fillStyle = P.glass
  g.fillRect(22, 24, 34, H - 58)
  g.fillRect(W - 56, 24, 34, H - 58)
  g.strokeStyle = P.woodDeep
  g.lineWidth = 4
  g.strokeRect(22, 24, 34, H - 58)
  g.strokeRect(W - 56, 24, 34, H - 58)
  // 가운데 이음선 + 세로 짙은 원목 손잡이
  g.fillStyle = P.darkWoodGrain
  g.fillRect(W / 2 - 2, 0, 4, H)
  g.fillStyle = P.woodDeep
  g.fillRect(W / 2 - 28, H * 0.36, 9, H * 0.34)
  g.fillRect(W / 2 + 19, H * 0.36, 9, H * 0.34)
  // 흰 '미세요' 스티커 2개
  for (const sx of [W / 2 - 16, W / 2 + 6]) {
    g.fillStyle = P.white
    g.fillRect(sx, H * 0.45, 11, H * 0.16)
    g.fillStyle = P.dark
    g.font = `700 8px ${SANS}`
    g.textAlign = 'center'
    g.fillText('미', sx + 5.5, H * 0.485)
    g.fillText('세', sx + 5.5, H * 0.525)
    g.fillText('요', sx + 5.5, H * 0.565)
  }
}

export function makeDreamTextures(): DreamTextures {
  const made: THREE.Texture[] = []
  const keep = <T extends THREE.Texture>(t: T) => (made.push(t), t)
  const rep = <T extends THREE.Texture>(t: T) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    return t
  }

  // 짙은 원목 마루 (드림홀.mp4 바닥)
  const plank = keep(rep(tex(512, 512, (g, W, H) => {
    g.fillStyle = P.darkWoodFloor
    g.fillRect(0, 0, W, H)
    const r = rng(107)
    const rows = 10, rh = H / rows
    for (let i = 0; i < rows; i++) {
      const y = i * rh
      g.fillStyle = r() < 0.5 ? 'rgba(61,36,22,.16)' : 'rgba(138,86,52,.18)'
      g.fillRect(0, y, W, rh)
      for (let k = 0; k < 10; k++) {
        g.strokeStyle = 'rgba(61,36,22,.22)'
        g.lineWidth = 0.8 + r() * 1.2
        const yy = y + 3 + r() * (rh - 6)
        g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(W * 0.3, yy + (r() - 0.5) * 4, W * 0.7, yy + (r() - 0.5) * 4, W, yy); g.stroke()
      }
      g.fillStyle = P.darkWoodGrain
      g.fillRect(0, y, W, 2)
      const off = r() * W
      g.fillRect(off % W, y, 2, rh)
    }
  })))

  // 주름 커튼 (따뜻한 아이보리 세로 주름 + 다과 테이블 스커트 겸용)
  const curtain = keep(rep(tex(256, 256, (g, W, H) => {
    g.fillStyle = P.dreamCurtain
    g.fillRect(0, 0, W, H)
    const folds = 16, fw = W / folds
    for (let i = 0; i < folds; i++) {
      const grd = g.createLinearGradient(i * fw, 0, (i + 1) * fw, 0)
      grd.addColorStop(0, 'rgba(150,138,120,.26)')
      grd.addColorStop(0.45, 'rgba(255,253,248,.16)')
      grd.addColorStop(0.85, 'rgba(160,148,130,.18)')
      grd.addColorStop(1, 'rgba(130,118,100,.28)')
      g.fillStyle = grd
      g.fillRect(i * fw, 0, fw, H)
    }
  })))

  // 강단 뒤 베이지 흡음 판넬
  const acoustic = keep(rep(tex(256, 256, (g, W, H) => {
    g.fillStyle = P.fabricBeige
    g.fillRect(0, 0, W, H)
    g.strokeStyle = P.fabricSeam
    g.lineWidth = 2
    for (const x of [0, W / 2]) g.strokeRect(x + 1, 1, W / 2 - 2, H - 2)
    g.fillRect(0, H / 2, W, 2)
  })))

  // 강단 옆 가로 나무 띠 벽
  const slat = keep(rep(tex(256, 256, (g, W, H) => {
    g.fillStyle = P.slatWood
    g.fillRect(0, 0, W, H)
    const n = 18, sh = H / n
    for (let i = 0; i < n; i++) {
      g.fillStyle = i % 2 === 0 ? 'rgba(255,236,200,.14)' : 'rgba(110,70,35,.12)'
      g.fillRect(0, i * sh, W, sh)
      g.fillStyle = P.slatShadow
      g.fillRect(0, i * sh + sh - 2.5, W, 2.5)
    }
  })))

  // 드림홀 원목 양문 ('미세요 PUSH' 세로 스티커 + 양옆 세로 유리창 — 드림홀.mp4 frame_03)
  const glassDoor = keep(tex(256, 320, paintDreamDoor))

  // 천장 조명 미세 격자 무늬 (드림홀.mp4 frame_06 / frame_12)
  const skylightGrid = keep(rep(tex(256, 256, (g, W, H) => {
    g.fillStyle = P.glowSoft
    g.fillRect(0, 0, W, H)
    g.strokeStyle = P.stone
    g.lineWidth = 3
    for (let i = 1; i < 4; i++) {
      g.beginPath(); g.moveTo((W / 4) * i, 0); g.lineTo((W / 4) * i, H); g.stroke()
      g.beginPath(); g.moveTo(0, (H / 4) * i); g.lineTo(W, (H / 4) * i); g.stroke()
    }
  })))

  // 파란 방 명패 ('드림홀')
  const plaque = keep(tex(256, 96, (g, W, H) => {
    g.fillStyle = P.b2PlaqueBlue
    g.fillRect(0, 0, W, H)
    g.fillStyle = P.tvText
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    fitText(g, '드림홀', W - 28, 700, 44, SANS)
    g.fillText('드림홀', W / 2, H / 2)
  }))

  // 기둥 앞 검은 TV 화면 (드림홀.mp4 frame_10 — 대기 화면)
  const tvScreen = keep(tex(512, 288, (g, W, H) => {
    g.fillStyle = P.tvBezel
    g.fillRect(0, 0, W, H)
    const grd = g.createLinearGradient(0, 0, W, H)
    grd.addColorStop(0, P.tvBezel); grd.addColorStop(1, P.tvPurpleDeep)
    g.fillStyle = grd
    g.fillRect(10, 10, W - 20, H - 20)
    g.fillStyle = P.tvText
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    fitText(g, '드림홀', W - 80, 700, 48, SANS)
    g.fillText('드림홀', W / 2, H * 0.44)
    fitText(g, 'DREAM HALL', W - 80, 400, 22, SANS)
    g.fillStyle = P.steel
    g.fillText('DREAM HALL', W / 2, H * 0.66)
  }))

  // 벽 파란 LED 디지털 시계 (드림홀.mp4 frame_05)
  const clock = keep(tex(128, 128, (g, W, H) => {
    g.fillStyle = P.tvBezel
    g.beginPath(); g.arc(W / 2, H / 2, 58, 0, Math.PI * 2); g.fill()
    g.strokeStyle = P.flyerBlue
    g.lineWidth = 4
    g.beginPath(); g.arc(W / 2, H / 2, 50, 0, Math.PI * 2); g.stroke()
    g.fillStyle = P.flyerBlue
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = `700 28px ${SANS}`
    g.fillText('12:00', W / 2, H / 2)
  }))

  return {
    plank, curtain, acoustic, slat, glassDoor, skylightGrid, plaque, tvScreen, clock,
    dispose: () => made.forEach((t) => t.dispose()),
  }
}
