/**
 * B2 식당 · 로비 복도 캔버스 텍스처 — 식당 연회색 타일, 북쪽 복도 광택 원목 바닥, 베이지 사각 타일 벽,
 * 유리/나무 문, 방 파란 명패, 자주색 방향 안내표지, 트리니티 학생식당 간판, 엘리베이터.
 */
import * as THREE from 'three'
import { PALETTE as P } from '../../palette'
import { fitText, rng, speckle } from '../lobby/textures'
import { SANS } from '../sarang/textures'
import { canvasTex as tex } from '../tex'
import { paintDreamDoor } from '../dream/textures'

export const TILE_M = 1.6

export interface B2Textures {
  cafeFloor: THREE.CanvasTexture
  woodCorrFloor: THREE.CanvasTexture
  corridorFloor: THREE.CanvasTexture
  beigeWall: THREE.CanvasTexture
  corrTileWall: THREE.CanvasTexture
  woodWall: THREE.CanvasTexture
  woodDoor: THREE.CanvasTexture
  dreamDoor: THREE.CanvasTexture
  restroomDoorM: THREE.CanvasTexture
  restroomDoorF: THREE.CanvasTexture
  toiletSign: THREE.CanvasTexture
  glassDoor: THREE.CanvasTexture
  peekGlassDoor: THREE.CanvasTexture
  glassPartition: THREE.CanvasTexture
  frostedWindow: THREE.CanvasTexture
  welcomeBanner: THREE.CanvasTexture
  kidsPoster: THREE.CanvasTexture
  noticeBoard: THREE.CanvasTexture
  elevator: THREE.CanvasTexture
  dirSign: THREE.CanvasTexture
  trinitySign: THREE.CanvasTexture
  plaque(text: string, width?: number): THREE.CanvasTexture
  banner(title: string, sub: string, bg: string): THREE.CanvasTexture
  dispose(): void
}

export function makeB2Textures(): B2Textures {
  const made: THREE.Texture[] = []
  const keep = <T extends THREE.Texture>(t: T) => (made.push(t), t)
  const rep = <T extends THREE.Texture>(t: T) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    return t
  }

  // 식당 연회색 폴리싱 타일
  const cafeFloor = keep(rep(tex(256, 256, (g, W, H) => {
    g.fillStyle = P.cafeteriaFloor
    g.fillRect(0, 0, W, H)
    speckle(g, W, H, 5000, 19)
    g.strokeStyle = P.cafeteriaFloorDark
    g.lineWidth = 2
    g.strokeRect(0, 0, W / 2, H / 2)
    g.strokeRect(W / 2, 0, W / 2, H / 2)
    g.strokeRect(0, H / 2, W / 2, H / 2)
    g.strokeRect(W / 2, H / 2, W / 2, H / 2)
  })))

  // 비전홀·샤론홀 복도 광택 갈색 원목 바닥 (지하2층 식당 및 비전홀.mp4 00:14~00:37)
  const woodCorrFloor = keep(rep(tex(256, 256, (g, W, H) => {
    g.fillStyle = P.darkWoodFloor
    g.fillRect(0, 0, W, H)
    const r = rng(73)
    const rows = 8, rh = H / rows
    for (let i = 0; i < rows; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(138,86,52,.22)' : 'rgba(61,36,22,.16)'
      g.fillRect(0, i * rh, W, rh)
      g.fillStyle = P.darkWoodGrain
      g.fillRect(0, i * rh, W, 1.5)
    }
    const grd = g.createLinearGradient(0, 0, W, H)
    grd.addColorStop(0, 'rgba(255,236,200,0)'); grd.addColorStop(0.5, 'rgba(255,236,200,.14)'); grd.addColorStop(1, 'rgba(255,236,200,0)')
    g.fillStyle = grd
    g.fillRect(0, 0, W, H)
  })))

  // 동쪽/남쪽 복도 짙은 갈회색 타일 (10. 지하 2층...mp4)
  const corridorFloor = keep(rep(tex(256, 256, (g, W, H) => {
    g.fillStyle = P.b2CorridorFloor
    g.fillRect(0, 0, W, H)
    const r = rng(37)
    for (let i = 0; i < 4; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(255,245,230,.05)' : 'rgba(25,20,16,.08)'
      g.fillRect((i % 2) * (W / 2), Math.floor(i / 2) * (H / 2), W / 2, H / 2)
    }
    g.strokeStyle = 'rgba(30,24,20,.45)'
    g.lineWidth = 2
    for (const v of [0, W / 2, W]) {
      g.beginPath(); g.moveTo(v, 0); g.lineTo(v, H); g.stroke()
      g.beginPath(); g.moveTo(0, v); g.lineTo(W, v); g.stroke()
    }
  })))

  // 식당 베이지 가로 나무 줄 벽
  const beigeWall = keep(rep(tex(256, 256, (g, W, H) => {
    g.fillStyle = P.cream
    g.fillRect(0, 0, W, H)
    g.fillStyle = P.wood
    for (const y of [H * 0.25, H * 0.5, H * 0.75]) g.fillRect(0, y - 3, W, 6)
    g.fillStyle = P.dark
    g.fillRect(0, H - 10, W, 10)
  })))

  // 북쪽 복도 큰 크림 석재 타일 벽 (지하2층 식당 및 비전홀.mp4 00:16~00:37)
  const corrTileWall = keep(rep(tex(256, 256, (g, W, H) => {
    g.fillStyle = P.stone
    g.fillRect(0, 0, W, H)
    g.fillStyle = 'rgba(246,239,226,.55)'
    g.fillRect(0, 0, W, H)
    g.strokeStyle = 'rgba(130,118,100,.42)'
    g.lineWidth = 2
    for (let i = 1; i <= 4; i++) {
      const y = (H / 4) * i
      g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke()
    }
    g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.stroke()
    g.fillStyle = P.tvBezel
    g.fillRect(0, H - 10, W, 10)
  })))

  // 세로 짙은 원목 벽 (엘리베이터·주방 측벽)
  const woodWall = keep(rep(tex(256, 256, (g, W, H) => {
    g.fillStyle = P.columnBrown
    g.fillRect(0, 0, W, H)
    for (let x = 0; x < W; x += 16) {
      g.fillStyle = 'rgba(255,230,190,.07)'
      g.fillRect(x, 0, 6, H)
      g.fillStyle = 'rgba(20,12,6,.35)'
      g.fillRect(x + 12, 0, 4, H)
    }
  })))

  const woodDoor = keep(tex(192, 288, (g, W, H) => {
    g.fillStyle = P.door
    g.fillRect(0, 0, W, H)
    g.fillStyle = P.woodDeep
    g.fillRect(0, 0, W, 8); g.fillRect(0, 0, 8, H); g.fillRect(W - 8, 0, 8, H)
    g.fillRect(W / 2 - 2, 0, 4, H)
    for (const x of [W * 0.34, W * 0.62]) {
      g.fillStyle = P.glass
      g.fillRect(x, H * 0.16, 12, H * 0.24)
    }
    g.fillStyle = P.steel
    g.fillRect(W / 2 - 14, H * 0.45, 5, H * 0.14)
    g.fillRect(W / 2 + 9, H * 0.45, 5, H * 0.14)
  }))

  const dreamDoor = keep(tex(256, 320, paintDreamDoor))

  // 화장실 남/여 심볼 도형 그리기 (남자 파란색 · 여자 빨간색)
  const drawPersonIcon = (g: CanvasRenderingContext2D, cx: number, topY: number, scale: number, gender: 'M' | 'F', color: string) => {
    g.fillStyle = color
    const u = scale
    // 머리
    g.beginPath()
    g.arc(cx, topY + 12 * u, 9.5 * u, 0, Math.PI * 2)
    g.fill()
    if (gender === 'M') {
      // 어깨/몸통
      g.fillRect(cx - 17 * u, topY + 25 * u, 34 * u, 36 * u)
      // 양팔
      g.fillRect(cx - 24 * u, topY + 26 * u, 6 * u, 32 * u)
      g.fillRect(cx + 18 * u, topY + 26 * u, 6 * u, 32 * u)
      // 두 다리
      g.fillRect(cx - 12 * u, topY + 61 * u, 10 * u, 37 * u)
      g.fillRect(cx + 2 * u, topY + 61 * u, 10 * u, 37 * u)
    } else {
      // 여자 상체 + 치마 (A라인)
      g.beginPath()
      g.moveTo(cx - 13 * u, topY + 25 * u)
      g.lineTo(cx + 13 * u, topY + 25 * u)
      g.lineTo(cx + 22 * u, topY + 69 * u)
      g.lineTo(cx - 22 * u, topY + 69 * u)
      g.closePath()
      g.fill()
      // 양팔
      g.beginPath()
      g.moveTo(cx - 14 * u, topY + 26 * u)
      g.lineTo(cx - 25 * u, topY + 55 * u)
      g.lineTo(cx - 19 * u, topY + 57 * u)
      g.lineTo(cx - 10 * u, topY + 32 * u)
      g.closePath()
      g.fill()
      g.beginPath()
      g.moveTo(cx + 14 * u, topY + 26 * u)
      g.lineTo(cx + 25 * u, topY + 55 * u)
      g.lineTo(cx + 19 * u, topY + 57 * u)
      g.lineTo(cx + 10 * u, topY + 32 * u)
      g.closePath()
      g.fill()
      // 두 다리
      g.fillRect(cx - 11 * u, topY + 69 * u, 8.5 * u, 29 * u)
      g.fillRect(cx + 2.5 * u, topY + 69 * u, 8.5 * u, 29 * u)
    }
  }

  // 심플한 단색 화장실 문 (손잡이·루버 없이 깔끔한 흰 문판 + 남 파랑/여 빨강 심볼 로고만 표시)
  const makeRestroomDoor = (gender: 'M' | 'F') =>
    keep(tex(192, 288, (g, W, H) => {
      // 슬림 문틀
      g.fillStyle = P.stone
      g.fillRect(0, 0, W, H)
      g.strokeStyle = P.concreteSeam
      g.lineWidth = 2
      g.strokeRect(1, 1, W - 2, H - 2)
      // 깔끔한 화이트 문판
      g.fillStyle = P.white
      g.fillRect(10, 10, W - 20, H - 12)
      g.strokeStyle = P.concrete
      g.lineWidth = 1.5
      g.strokeRect(10, 10, W - 20, H - 12)
      // 남(파란색) / 여(빨간색) 중앙 로고 심볼
      const symColor = gender === 'M' ? P.drPromoBlue : P.drVerseRed
      drawPersonIcon(g, W / 2, H * 0.24, 0.72, gender, symColor)
    }))
  const restroomDoorM = makeRestroomDoor('M')
  const restroomDoorF = makeRestroomDoor('F')

  // 화장실 상단 다크 안내판 (흰 남·여 픽토그램 + 화장실 / Toilet)
  const toiletSign = keep(tex(384, 112, (g, W, H) => {
    g.fillStyle = P.tvBezel
    g.fillRect(0, 0, W, H)
    g.strokeStyle = P.steel
    g.lineWidth = 3
    g.strokeRect(4, 4, W - 8, H - 8)
    drawPersonIcon(g, 52, 18, 0.76, 'M', P.tvText)
    drawPersonIcon(g, 108, 18, 0.76, 'F', P.tvText)
    g.fillStyle = P.steel
    g.fillRect(148, 20, 2, H - 40)
    g.fillStyle = P.tvText
    g.textAlign = 'left'
    g.textBaseline = 'middle'
    g.font = `700 32px ${SANS}`
    g.fillText('화장실', 170, H * 0.4)
    g.fillStyle = P.stone
    g.font = `600 18px ${SANS}`
    g.fillText('RESTROOM', 170, H * 0.74)
  }))

  const glassDoor = keep(tex(256, 288, (g, W, H) => {
    g.fillStyle = P.cream
    g.fillRect(0, 0, W, H)
    g.fillStyle = 'rgba(207,224,234,.5)'
    g.fillRect(14, 14, W - 28, H - 28)
    for (let y = H * 0.42; y < H * 0.68; y += 20) {
      g.fillStyle = 'rgba(246,239,226,.72)'
      g.fillRect(18, y, W - 36, 12)
    }
    g.fillStyle = P.wood
    g.fillRect(0, 0, W, 14); g.fillRect(0, H - 14, W, 14)
    g.fillRect(0, 0, 14, H); g.fillRect(W - 14, 0, 14, H)
    g.fillRect(W / 2 - 6, 0, 12, H)
  }))

  // B2주차장 직결 투명 유리 양문 (유리 너머 주차된 차량과 바닥이 바로 보임)
  const peekGlassDoor = keep(tex(256, 288, (g, W, H) => {
    g.clearRect(0, 0, W, H)
    g.fillStyle = 'rgba(207,224,234,.14)'
    g.fillRect(14, 14, W - 28, H - 28)
    g.fillStyle = 'rgba(255,255,255,.45)'
    g.fillRect(16, H * 0.48, W - 32, 16)
    g.fillStyle = P.tvBezel
    g.fillRect(0, 0, W, 14); g.fillRect(0, H - 14, W, 14)
    g.fillRect(0, 0, 14, H); g.fillRect(W - 14, 0, 14, H)
    g.fillRect(W / 2 - 6, 0, 12, H)
    g.fillStyle = P.steel
    g.fillRect(W / 2 - 18, H * 0.45, 5, H * 0.14)
    g.fillRect(W / 2 + 13, H * 0.45, 5, H * 0.14)
  }))

  // 식당↔북쪽 복도 · 전실 유리 가벽 칸 (지하2층 식당 및 비전홀.mp4 / 교회 동선.mp4)
  const glassPartition = keep(tex(192, 288, (g, W, H) => {
    g.clearRect(0, 0, W, H)
    g.fillStyle = 'rgba(207,224,234,.22)'
    g.fillRect(10, 10, W - 20, H - 20)
    g.fillStyle = P.wood
    g.fillRect(0, 0, W, 12); g.fillRect(0, H - 12, W, 12)
    g.fillRect(0, 0, 12, H); g.fillRect(W - 12, 0, 12, H)
    g.fillRect(0, H * 0.32, W, 10); g.fillRect(0, H * 0.66, W, 10)
  }))

  // 복도 다크 프레임 반투명 유리창 (B2주차장 시야 · JDS홀 유리벽)
  const frostedWindow = keep(tex(256, 256, (g, W, H) => {
    g.clearRect(0, 0, W, H)
    g.fillStyle = 'rgba(207,224,234,.14)'
    g.fillRect(8, 8, W - 16, H - 16)
    g.fillStyle = 'rgba(246,239,226,.55)'
    g.fillRect(10, H * 0.48, W - 20, H * 0.36)
    g.fillStyle = P.tvBezel
    g.fillRect(0, 0, W, 10); g.fillRect(0, H - 10, W, 10)
    g.fillRect(0, 0, 10, H); g.fillRect(W - 10, 0, 10, H)
    g.fillRect(W / 2 - 4, 0, 8, H)
  }))

  // 충성홀 입구 무지개 WELCOME 배너 (교회 동선.mp4 03:03)
  const welcomeBanner = keep(tex(384, 96, (g, W, H) => {
    g.fillStyle = P.white
    g.fillRect(0, 0, W, H)
    const colors = [P.drVerseRed, P.mapleOrange, P.flyerYellow, P.flyerGreen, P.flyerBlue, P.flyerPurple]
    colors.forEach((c, i) => {
      g.fillStyle = c
      g.fillRect((W / colors.length) * i, 0, W / colors.length + 1, 12)
      g.fillRect((W / colors.length) * i, H - 12, W / colors.length + 1, 12)
    })
    g.fillStyle = P.dark
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = `800 44px ${SANS}`
    g.fillText('WELCOME', W / 2, H / 2 + 2)
  }))

  // 전실 노란 어린이 환영해요 포스터 (교회 동선.mp4 02:37)
  const kidsPoster = keep(tex(384, 256, (g, W, H) => {
    g.fillStyle = P.flyerYellow
    g.fillRect(0, 0, W, H)
    g.strokeStyle = P.wood
    g.lineWidth = 10
    g.strokeRect(5, 5, W - 10, H - 10)
    g.fillStyle = P.leafGreen
    g.fillRect(10, H * 0.68, W - 20, H * 0.3)
    g.fillStyle = P.drPromoBlue
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = `800 48px ${SANS}`
    g.fillText('환영해요!', W / 2, H * 0.36)
    g.fillStyle = P.tvText
    g.font = `700 24px ${SANS}`
    g.fillText('충성홀 · 유치부 예배', W / 2, H * 0.82)
  }))

  // 복도 게시판 (교회 동선.mp4 02:35 / 04:05)
  const noticeBoard = keep(tex(384, 192, (g, W, H) => {
    g.fillStyle = P.concrete
    g.fillRect(0, 0, W, H)
    g.strokeStyle = P.steel
    g.lineWidth = 8
    g.strokeRect(4, 4, W - 8, H - 8)
    for (let c = 0; c < 4; c++) {
      g.fillStyle = P.white
      g.fillRect(22 + c * 88, 22, 74, 100)
      g.fillStyle = c % 2 ? P.flyerBlue : P.flyerYellow
      g.fillRect(26 + c * 88, 26, 66, 22)
    }
    g.fillStyle = P.white
    g.fillRect(22, 134, W - 44, 38)
  }))

  // 엘리베이터 (원형카페...mp4 00:58)
  const elevator = keep(tex(256, 320, (g, W, H) => {
    g.fillStyle = P.columnBrown
    g.fillRect(0, 0, W, H)
    g.fillStyle = P.steel
    g.fillRect(24, 34, W - 48, H - 34)
    g.fillStyle = P.concrete
    g.fillRect(38, 48, (W - 76) / 2 - 2, H - 48)
    g.fillRect(W / 2 + 2, 48, (W - 76) / 2 - 2, H - 48)
    g.fillStyle = P.tvBezel
    g.fillRect(W / 2 - 28, 12, 56, 18)
    g.fillStyle = P.flyerOrange
    g.font = `700 13px ${SANS}`
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText('B2', W / 2, 21)
  }))

  // 자주색 방향 표지판 (계단·복도 교차부 안내판 — 좌·우 분리 여백)
  const dirSign = keep(tex(768, 224, (g, W, H) => {
    g.fillStyle = P.b2SignBurgundy
    g.fillRect(0, 0, W, H)
    g.strokeStyle = P.cream
    g.lineWidth = 4
    g.strokeRect(8, 8, W - 16, H - 16)
    g.fillStyle = P.cream
    g.fillRect(W / 2 - 1, 26, 2, H - 52)
    g.fillStyle = P.tvText
    g.font = `700 24px ${SANS}`
    g.textBaseline = 'middle'
    g.textAlign = 'left'
    g.fillText('← 식당 · 비전홀', 28, H * 0.34)
    g.fillText('← 드림홀 · 샤론홀', 28, H * 0.68)
    g.textAlign = 'right'
    g.fillText('충성홀 · 시온홀 →', W - 28, H * 0.34)
    g.fillText('B2주차장 · JDS홀 →', W - 28, H * 0.68)
  }))

  const trinitySign = keep(tex(512, 128, (g, W, H) => {
    g.fillStyle = P.cream
    g.fillRect(0, 0, W, H)
    g.fillStyle = P.flyerOrange
    g.beginPath(); g.moveTo(0, 0); g.lineTo(W * 0.42, 0); g.lineTo(W * 0.25, H); g.lineTo(0, H); g.closePath(); g.fill()
    g.fillStyle = P.dark
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    fitText(g, '트리니티 학생식당', W - 40, 700, 44, SANS)
    g.fillText('트리니티 학생식당', W * 0.56, H / 2)
  }))

  const plaque = (text: string, width = 320) =>
    keep(tex(width, 96, (g, W, H) => {
      g.fillStyle = P.b2PlaqueBlue
      g.fillRect(0, 0, W, H)
      g.fillStyle = P.tvText
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      fitText(g, text, W - 28, 700, 38, SANS)
      g.fillText(text, W / 2, H / 2)
    }))

  const banner = (title: string, sub: string, bg: string) =>
    keep(tex(512, 160, (g, W, H) => {
      g.fillStyle = bg
      g.fillRect(0, 0, W, H)
      g.fillStyle = P.tvText
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      fitText(g, title, W - 40, 700, 48, SANS)
      g.fillText(title, W / 2, H * 0.38)
      fitText(g, sub, W - 40, 500, 26, SANS)
      g.fillStyle = P.light
      g.fillText(sub, W / 2, H * 0.72)
    }))

  return {
    cafeFloor, woodCorrFloor, corridorFloor, beigeWall, corrTileWall, woodWall,
    woodDoor, dreamDoor, restroomDoorM, restroomDoorF, toiletSign,
    glassDoor, peekGlassDoor, glassPartition, frostedWindow, welcomeBanner, kidsPoster, noticeBoard,
    elevator, dirSign, trinitySign, plaque, banner,
    dispose: () => made.forEach((t) => t.dispose()),
  }
}
