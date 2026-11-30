/**
 * 1층 로비 캔버스 텍스처 — 한 번만 만들고 LobbyHall 이 사라질 때 dispose.
 * 바닥(베이지 돌 + 고동 마름모), 둥근 무늬, 나무 판넬, 세로 홈 기둥, 유리 커튼월, 나무 양문, 금색 장식, TV, 표지.
 */
import * as THREE from 'three'
import { PALETTE as P } from '../../palette'
import { canvasTex as tex } from '../tex'
import { SANS, SERIF } from '../sarang/textures'

/** 결정적 난수 (같은 무늬가 매번 같게) */
export function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

/** 바닥 한 장 = 1.6m (0.8m 돌 4장, 모서리마다 고동 마름모 1/4 → 이어 붙이면 1.6m 격자 마름모) */
export const FLOOR_TILE_M = 1.6

export function speckle(g: CanvasRenderingContext2D, W: number, H: number, n: number, seed: number) {
  const r = rng(seed)
  const cols = ['120,108,92', '255,252,246', '150,138,120', '90,80,70', '235,226,210']
  for (let i = 0; i < n; i++) {
    g.fillStyle = `rgba(${cols[Math.floor(r() * cols.length)]},${0.1 + r() * 0.22})`
    const s = 1 + r() * 2.6
    g.fillRect(r() * W, r() * H, s, s)
  }
}

export function fitText(g: CanvasRenderingContext2D, text: string, maxW: number, weight: number, size: number, family: string) {
  let s = size
  g.font = `${weight} ${s}px ${family}`
  while (g.measureText(text).width > maxW && s > 10) {
    s -= 2
    g.font = `${weight} ${s}px ${family}`
  }
}

export interface LobbyTextures {
  floor: THREE.CanvasTexture
  medallion: THREE.CanvasTexture
  panel: THREE.CanvasTexture
  column: THREE.CanvasTexture
  /** 2F 바닥 회녹색 카펫 (CARPET_M 마다 반복) */
  carpet: THREE.CanvasTexture
  curtain: THREE.CanvasTexture
  door: THREE.CanvasTexture
  goldPanel: THREE.CanvasTexture
  brochures: THREE.CanvasTexture
  bulletin: THREE.CanvasTexture
  tv: THREE.CanvasTexture[]
  sign(text: string, opts?: { bg?: string; fg?: string; w?: number; h?: number; serif?: boolean }): THREE.CanvasTexture
  dispose(): void
}

export function makeLobbyTextures(): LobbyTextures {
  const made: THREE.Texture[] = []
  const keep = <T extends THREE.Texture>(t: T) => (made.push(t), t)
  let disposed = false
  /** 텍스트를 그리고, 웹폰트가 늦게 오면 한 번 다시 그린다 (그 사이 로비가 사라졌으면 건드리지 않는다) */
  const textTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void, font: string) => {
    const t = tex(w, h, draw)
    document.fonts?.load(font).then(() => {
      if (disposed) return
      const c = t.image as HTMLCanvasElement
      draw(c.getContext('2d')!, c.width, c.height)
      t.needsUpdate = true
    }).catch(() => {})
    return t
  }

  // ---- 바닥: 베이지 화강암 + 줄눈 + 고동 마름모 ----
  const floor = keep(tex(512, 512, (g, W, H) => {
    g.fillStyle = P.stone
    g.fillRect(0, 0, W, H)
    // 돌마다 아주 조금 다른 톤
    const tones = ['rgba(255,250,240,.10)', 'rgba(120,100,80,.06)', 'rgba(255,245,230,.05)', 'rgba(110,95,80,.09)']
    for (let i = 0; i < 4; i++) {
      g.fillStyle = tones[i]
      g.fillRect((i % 2) * (W / 2), Math.floor(i / 2) * (H / 2), W / 2, H / 2)
    }
    speckle(g, W, H, 9000, 7)
    // 줄눈
    g.strokeStyle = 'rgba(110,96,80,.45)'
    g.lineWidth = 2
    for (const v of [0, W / 2, W]) {
      g.beginPath(); g.moveTo(v, 0); g.lineTo(v, H); g.stroke()
      g.beginPath(); g.moveTo(0, v); g.lineTo(W, v); g.stroke()
    }
    // 모서리 고동 마름모 (반대각 0.17m)
    const d = (0.17 / FLOOR_TILE_M) * W
    g.fillStyle = P.dark
    for (const [cx, cy] of [[0, 0], [W, 0], [0, H], [W, H]]) {
      g.beginPath()
      g.moveTo(cx, cy - d); g.lineTo(cx + d, cy); g.lineTo(cx, cy + d); g.lineTo(cx - d, cy); g.closePath()
      g.fill()
    }
  }))
  floor.wrapS = floor.wrapT = THREE.RepeatWrapping
  floor.anisotropy = 8

  // ---- 바닥 가운데 고동 둥근 무늬 (투명 바탕) ----
  const medallion = keep(tex(1024, 1024, (g, W) => {
    const c = W / 2
    const R = W / 2 - 4 // = MEDALLION.r
    const ring = (r0: number, r1: number, color: string) => {
      g.beginPath()
      g.arc(c, c, R * r1, 0, Math.PI * 2)
      g.arc(c, c, R * r0, 0, Math.PI * 2, true)
      g.fillStyle = color
      g.fill('evenodd')
    }
    ring(0.955, 1, P.dark)
    ring(0.8, 0.955, P.ring)
    ring(0.77, 0.8, P.dark)
    ring(0.62, 0.645, P.ring)
    // 띠 안의 돌 결
    g.save()
    g.globalCompositeOperation = 'source-atop'
    speckle(g, W, W, 14000, 11)
    g.restore()
    // 가운데 작은 별 무늬 (네 방향)
    g.fillStyle = 'rgba(138,90,58,.85)'
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2
      g.beginPath()
      g.moveTo(c + Math.cos(a) * R * 0.22, c + Math.sin(a) * R * 0.22)
      g.lineTo(c + Math.cos(a + Math.PI / 4) * R * 0.05, c + Math.sin(a + Math.PI / 4) * R * 0.05)
      g.lineTo(c + Math.cos(a - Math.PI / 4) * R * 0.05, c + Math.sin(a - Math.PI / 4) * R * 0.05)
      g.closePath()
      g.fill()
    }
  }))

  // ---- 나무 판넬 벽: 1.2m 폭 세로 판넬, 3m 높이 한 장 ----
  const panel = keep(tex(256, 640, (g, W, H) => {
    const r = rng(3)
    const grd = g.createLinearGradient(0, 0, W, 0)
    grd.addColorStop(0, P.wood); grd.addColorStop(0.5, P.woodLight); grd.addColorStop(1, P.wood)
    g.fillStyle = grd
    g.fillRect(0, 0, W, H)
    // 나뭇결
    for (let i = 0; i < 70; i++) {
      g.strokeStyle = `rgba(${r() < 0.5 ? '154,114,70' : '240,215,170'},${0.12 + r() * 0.15})`
      g.lineWidth = 1 + r() * 2
      const x = r() * W
      g.beginPath()
      g.moveTo(x, 0)
      g.bezierCurveTo(x + (r() - 0.5) * 18, H * 0.33, x + (r() - 0.5) * 18, H * 0.66, x + (r() - 0.5) * 10, H)
      g.stroke()
    }
    // 판넬 사이 홈 (짙은 줄 + 밝은 모서리)
    g.fillStyle = 'rgba(90,60,30,.55)'
    g.fillRect(W - 6, 0, 6, H)
    g.fillStyle = 'rgba(255,240,210,.35)'
    g.fillRect(0, 0, 3, H)
  }))
  panel.wrapS = panel.wrapT = THREE.RepeatWrapping

  // ---- 2F 회녹색 카펫 (영상) ----
  const carpet = keep(tex(256, 256, (g, W, H) => {
    g.fillStyle = P.carpetSage
    g.fillRect(0, 0, W, H)
    const r = rng(2026)
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = r() < 0.6 ? `rgba(110,114,98,${0.12 + r() * 0.2})` : `rgba(235,236,224,${0.08 + r() * 0.15})`
      g.fillRect(r() * W, r() * H, 1 + r() * 1.5, 1 + r() * 1.5)
    }
  }))
  carpet.wrapS = carpet.wrapT = THREE.RepeatWrapping

  // ---- 세로 홈 원기둥 ----
  const column = keep(tex(512, 64, (g, W, H) => {
    const n = 32
    const cw = W / n
    for (let i = 0; i < n; i++) {
      const grd = g.createLinearGradient(i * cw, 0, (i + 1) * cw, 0)
      grd.addColorStop(0, P.fluteMid); grd.addColorStop(0.35, P.woodLight); grd.addColorStop(0.7, P.wood); grd.addColorStop(1, P.fluteDark)
      g.fillStyle = grd
      g.fillRect(i * cw, 0, cw, H)
    }
  }))
  column.wrapS = THREE.RepeatWrapping

  // ---- 남쪽 유리 커튼월 (밖은 낮 하늘·건물·나무) ----
  const curtain = keep(tex(1024, 256, (g, W, H) => {
    const sky = g.createLinearGradient(0, 0, 0, H)
    sky.addColorStop(0, P.skyTop); sky.addColorStop(0.6, P.sky); sky.addColorStop(1, P.skyLow)
    g.fillStyle = sky
    g.fillRect(0, 0, W, H)
    const r = rng(5)
    // 건너편 건물
    for (let x = 0; x < W; x += 40 + r() * 70) {
      const h = H * (0.25 + r() * 0.35)
      g.fillStyle = `rgba(${150 + r() * 40},${165 + r() * 30},${180 + r() * 30},.55)`
      g.fillRect(x, H - h, 30 + r() * 60, h)
    }
    // 나무
    for (let x = 0; x < W; x += 18 + r() * 30) {
      g.fillStyle = `rgba(${90 + r() * 40},${130 + r() * 40},${80 + r() * 30},.75)`
      g.beginPath()
      g.arc(x, H - 14 - r() * 10, 14 + r() * 14, 0, Math.PI * 2)
      g.fill()
    }
    // 유리 반사
    g.fillStyle = 'rgba(255,255,255,.18)'
    for (let x = 0; x < W; x += 96) {
      g.beginPath(); g.moveTo(x + 10, 0); g.lineTo(x + 40, 0); g.lineTo(x + 10, H); g.lineTo(x - 20, H); g.closePath(); g.fill()
    }
    // 창틀: 세로 1.5m(24칸), 가로 3m 마다 (9m 높이 = 3단)
    g.fillStyle = P.mullion
    for (let i = 0; i <= 24; i++) g.fillRect((i / 24) * W - 2, 0, 4, H)
    for (const y of [0, H / 3, (2 * H) / 3, H]) g.fillRect(0, y - 4, W, 8)
  }))

  // ---- 나무 양문 (두 짝, 가로 홈 판넬) ----
  const door = keep(tex(256, 360, (g, W, H) => {
    g.fillStyle = P.door
    g.fillRect(0, 0, W, H)
    const r = rng(9)
    for (let i = 0; i < 40; i++) {
      g.strokeStyle = `rgba(120,80,40,${0.08 + r() * 0.1})`
      g.lineWidth = 1 + r() * 2
      const x = r() * W
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 8, H); g.stroke()
    }
    for (const x0 of [0, W / 2]) {
      g.strokeStyle = 'rgba(90,60,30,.45)'
      g.lineWidth = 3
      g.strokeRect(x0 + 16, 18, W / 2 - 32, H * 0.42)
      g.strokeRect(x0 + 16, H * 0.5, W / 2 - 32, H * 0.45)
    }
    g.fillStyle = 'rgba(70,45,20,.8)'
    g.fillRect(W / 2 - 2, 0, 4, H)
    // 손잡이(빨간 줄 감은 금색 바)
    g.fillStyle = P.gold
    g.fillRect(W / 2 - 16, H * 0.42, 6, H * 0.16)
    g.fillRect(W / 2 + 10, H * 0.42, 6, H * 0.16)
  }))

  // ---- 문 위 금색 장식 판넬 (작은 네모 점 무늬) ----
  const goldPanel = keep(tex(256, 160, (g, W, H) => {
    const grd = g.createLinearGradient(0, 0, W, H)
    grd.addColorStop(0, P.goldWarm); grd.addColorStop(0.5, P.goldLight); grd.addColorStop(1, P.gold)
    g.fillStyle = grd
    g.fillRect(0, 0, W, H)
    g.strokeStyle = 'rgba(140,100,40,.6)'
    g.lineWidth = 4
    g.strokeRect(10, 10, W - 20, H - 20)
    g.strokeRect(W / 2 - 50, 22, 100, H - 44)
    g.fillStyle = 'rgba(150,110,45,.75)'
    const r = rng(13)
    for (let i = 0; i < 26; i++) {
      const x = 30 + r() * (W - 60), y = 24 + r() * (H - 48)
      g.fillRect(x, y, 5, 5)
    }
  }))

  // ---- 주보·전단 꽂이 ----
  const brochures = keep(tex(128, 256, (g, W, H) => {
    g.fillStyle = P.woodDeep
    g.fillRect(0, 0, W, H)
    const cols = [P.flyerPink, P.flyerBlue, P.flyerYellow, P.flyerGreen, P.cream, P.flyerPurple, P.flyerOrange]
    const r = rng(17)
    for (let row = 0; row < 5; row++) {
      for (let k = 0; k < 2; k++) {
        const x = 8 + k * 58, y = 10 + row * 48
        g.fillStyle = cols[Math.floor(r() * cols.length)]
        g.fillRect(x, y, 52, 40)
        g.fillStyle = 'rgba(255,255,255,.75)'
        g.fillRect(x + 6, y + 6, 30, 4)
        g.fillRect(x + 6, y + 14, 22, 3)
      }
      g.fillStyle = 'rgba(60,40,20,.6)'
      g.fillRect(0, 48 + row * 48, W, 4)
    }
  }))

  // ---- TV 안내 화면 ----
  const tvScreen = (title: string, sub: string, top: string, bottom: string) => {
    const font = `700 64px ${SANS}`
    return keep(textTex(512, 288, (g, W, H) => {
      const grd = g.createLinearGradient(0, 0, W, H)
      grd.addColorStop(0, top); grd.addColorStop(1, bottom)
      g.fillStyle = grd
      g.fillRect(0, 0, W, H)
      g.fillStyle = 'rgba(255,255,255,.12)'
      g.beginPath(); g.arc(W * 0.85, H * 0.15, 90, 0, Math.PI * 2); g.fill()
      g.fillStyle = P.tvText
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      fitText(g, title, W - 50, 700, 54, SANS)
      g.fillText(title, W / 2, H * 0.45)
      g.fillStyle = 'rgba(255,243,214,.92)'
      fitText(g, sub, W - 60, 400, 28, SANS)
      g.fillText(sub, W / 2, H * 0.72)
    }, font))
  }
  const tv = [
    tvScreen('만나에 오신 걸 환영해요', '1층 로비 · 사랑홀', P.tvBlue, P.screen),
    tvScreen('주일 예배 안내', '사랑홀에서 함께 예배해요', P.tvPurple, P.tvPurpleDeep),
    tvScreen('원형커피숍', '계단으로 B1에 내려가요', P.tvBrown, P.tvBrownDeep),
    tvScreen('오늘도 평안하세요', '함께 걷는 믿음의 길', P.tvTeal, P.tvTealDeep),
  ]

  // ---- 계단 옆 안내 게시판 텍스처 (예배시간·목사님 소개·행사 소개) ----
  const bulletin = keep(textTex(512, 320, (g, W, H) => {
    g.fillStyle = P.cream
    g.fillRect(0, 0, W, H)
    g.fillStyle = P.dark
    g.fillRect(0, 0, W, 62)
    g.fillStyle = P.light
    g.font = `700 26px ${SANS}`
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText('교회 안내 게시판', W / 2, 32)
    const cards = [
      { t: '예배시간 안내', sub: '주일 · 수요 · 금요', accent: '#c4476e' },
      { t: '목사님 소개', sub: '교역자 안내', accent: '#5a4a3c' },
      { t: '행사 소개', sub: '웹페이지 연결', accent: '#b4823c' },
    ]
    const cw = 144, gap = 16, startX = (W - (cw * 3 + gap * 2)) / 2
    cards.forEach((c, i) => {
      const x = startX + i * (cw + gap), y = 84, ch = 196
      g.fillStyle = '#fffaf2'
      g.fillRect(x, y, cw, ch)
      g.fillStyle = c.accent
      g.fillRect(x, y, cw, 10)
      g.strokeStyle = P.woodLight
      g.lineWidth = 3
      g.strokeRect(x, y, cw, ch)
      g.fillStyle = P.dark
      g.font = `700 18px ${SANS}`
      g.fillText(c.t, x + cw / 2, y + 66)
      g.fillStyle = '#7e6a55'
      g.font = `500 14px ${SANS}`
      g.fillText(c.sub, x + cw / 2, y + 106)
      g.fillStyle = P.cream
      g.fillRect(x + 22, y + 144, cw - 44, 28)
      g.fillStyle = P.dark
      g.font = `700 13px ${SANS}`
      g.fillText('클릭하여 보기', x + cw / 2, y + 158)
    })
  }, `700 26px ${SANS}`))

  const sign: LobbyTextures['sign'] = (text, o = {}) => {
    const w = o.w ?? 512, h = o.h ?? 128
    const family = o.serif === false ? SANS : SERIF
    return keep(textTex(w, h, (g, W, H) => {
      g.fillStyle = o.bg ?? P.dark
      g.fillRect(0, 0, W, H)
      g.fillStyle = o.fg ?? P.goldLight
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      fitText(g, text, W - 40, 700, Math.floor(H * 0.55), family)
      g.fillText(text, W / 2, H / 2 + 3)
    }, `700 60px ${family}`))
  }

  return {
    floor, medallion, panel, column, carpet, curtain, door, goldPanel, brochures, bulletin, tv, sign,
    dispose: () => {
      disposed = true
      made.forEach((t) => t.dispose())
    },
  }
}
