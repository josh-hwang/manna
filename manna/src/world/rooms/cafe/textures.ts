/**
 * B1 원형커피숍 캔버스 텍스처 — 한 번만 만들고 Cafe 가 사라질 때 dispose.
 * 베이지 화강암 바닥, 화강암(기둥·도서관 벽), 금색 "도서관" 글씨, 나무 카운터, 진열 냉장고, 메뉴판,
 * 선교 포스터(블록 실루엣), 세로 안내 화면, 전단, 문(유리·나무·복도), TV, 표지.
 */
import * as THREE from 'three'
import { DRINKS } from '../../../cafe/drinks'
import { PALETTE as P } from '../../palette'
import { fitText, rng, speckle } from '../lobby/textures'
import { SANS, SERIF } from '../sarang/textures'
import { canvasTex as tex } from '../tex'

/** 바닥 텍스처 한 장 = 1.6m (0.8m 돌 4장) */
export const FLOOR_TILE_M = 1.6
/** 화강암 텍스처 한 장 = 가로 1.2m × 세로 1.1m (돌 블록 2×2) */
export const GRANITE_M = { w: 1.2, h: 1.1 }

/** 원목 마루 텍스처 한 장 = 2.4m (판 8줄 × 0.3m) */
export const PLANK_M = 2.4

export interface CafeTextures {
  floor: THREE.CanvasTexture
  /** 가운데 단: 짙게 윤나는 원목 마루 */
  plank: THREE.CanvasTexture
  /** 하얀 기둥 아래 1/3 을 감싼 꿀빛 원목 (세로 판) */
  woodWrap: THREE.CanvasTexture
  /** 빛 천장 띠 턱: 아래(밝은 크림) → 위(호박빛) 세로 그라데이션 */
  cove: THREE.CanvasTexture
  granite: THREE.CanvasTexture
  libLetters: THREE.CanvasTexture
  counter: THREE.CanvasTexture
  fridge: THREE.CanvasTexture
  menu: THREE.CanvasTexture
  poster: THREE.CanvasTexture
  signage: THREE.CanvasTexture
  brochures: THREE.CanvasTexture
  door: Record<'glass' | 'wood' | 'corridor', THREE.CanvasTexture>
  tv: THREE.CanvasTexture[]
  sign(text: string, opts?: { bg?: string; fg?: string; w?: number; h?: number; serif?: boolean }): THREE.CanvasTexture
  dispose(): void
}

export function makeCafeTextures(): CafeTextures {
  const made: THREE.Texture[] = []
  const keep = <T extends THREE.Texture>(t: T) => (made.push(t), t)
  let disposed = false
  /** 글씨가 있는 텍스처: 웹폰트가 늦게 오면 한 번 다시 그린다 (그 사이 커피숍이 사라졌으면 건드리지 않는다) */
  const textTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void, font: string) => {
    const t = tex(w, h, draw)
    document.fonts?.load(font).then(() => {
      if (disposed) return
      const c = t.image as HTMLCanvasElement
      const g = c.getContext('2d')!
      g.clearRect(0, 0, c.width, c.height)
      draw(g, c.width, c.height)
      t.needsUpdate = true
    }).catch(() => {})
    return t
  }

  // ---- 빛 천장 띠 턱 (코브 조명) ----
  const cove = keep(tex(4, 64, (g, _W, H) => {
    const grd = g.createLinearGradient(0, 0, 0, H)
    grd.addColorStop(0, P.glow)
    grd.addColorStop(0.55, P.glowSoft)
    grd.addColorStop(1, P.white)
    g.fillStyle = grd
    g.fillRect(0, 0, 4, H)
  }))

  // ---- 바닥: 반짝이는 베이지 화강암 (마름모 없음) ----
  const floor = keep(tex(512, 512, (g, W, H) => {
    g.fillStyle = P.stone
    g.fillRect(0, 0, W, H)
    // 2차 Task 7: 원목빛을 살짝 얹어 회색기를 뺀다
    g.fillStyle = 'rgba(217,189,146,.2)'
    g.fillRect(0, 0, W, H)
    const tones = ['rgba(255,250,240,.10)', 'rgba(120,100,80,.07)', 'rgba(110,95,80,.05)', 'rgba(255,245,230,.08)']
    for (let i = 0; i < 4; i++) {
      g.fillStyle = tones[i]
      g.fillRect((i % 2) * (W / 2), Math.floor(i / 2) * (H / 2), W / 2, H / 2)
    }
    speckle(g, W, H, 11000, 21)
    g.strokeStyle = 'rgba(120,106,90,.42)'
    g.lineWidth = 2
    for (const v of [0, W / 2, W]) {
      g.beginPath(); g.moveTo(v, 0); g.lineTo(v, H); g.stroke()
      g.beginPath(); g.moveTo(0, v); g.lineTo(W, v); g.stroke()
    }
  }))
  floor.wrapS = floor.wrapT = THREE.RepeatWrapping
  floor.anisotropy = 8

  // ---- 가운데 단 원목 마루: 짙은 판 8줄, 판마다 톤·결·엇갈린 이음새 ----
  const plank = keep(tex(512, 512, (g, W, H) => {
    g.fillStyle = P.darkWoodFloor
    g.fillRect(0, 0, W, H)
    const r = rng(61)
    const rows = 8, rh = H / rows
    for (let i = 0; i < rows; i++) {
      const y = i * rh
      g.fillStyle = `rgba(${r() < 0.5 ? '61,36,22' : '138,86,52'},${0.12 + r() * 0.22})`
      g.fillRect(0, y, W, rh)
      for (let k = 0; k < 14; k++) {
        g.strokeStyle = `rgba(${r() < 0.6 ? '61,36,22' : '160,104,64'},${0.15 + r() * 0.25})`
        g.lineWidth = 0.6 + r() * 1.4
        const yy = y + 3 + r() * (rh - 6)
        g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(W * 0.3, yy + (r() - 0.5) * 4, W * 0.7, yy + (r() - 0.5) * 4, W, yy + (r() - 0.5) * 3); g.stroke()
      }
      g.fillStyle = P.darkWoodGrain
      g.fillRect(0, y, W, 2)
      const off = r() * W
      for (const x of [off % W, (off + W / 2) % W]) g.fillRect(x, y, 2, rh)
    }
    // 윤기: 은은한 밝은 사선
    const grd = g.createLinearGradient(0, 0, W, H)
    grd.addColorStop(0, 'rgba(255,220,170,0)'); grd.addColorStop(0.5, 'rgba(255,220,170,.07)'); grd.addColorStop(1, 'rgba(255,220,170,0)')
    g.fillStyle = grd
    g.fillRect(0, 0, W, H)
  }))
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping
  plank.anisotropy = 8

  // ---- 기둥 원목 감싸기: 꿀빛 세로 판 ----
  const woodWrap = keep(tex(256, 128, (g, W, H) => {
    g.fillStyle = P.honey
    g.fillRect(0, 0, W, H)
    const r = rng(67)
    for (let i = 0; i < 40; i++) {
      g.strokeStyle = `rgba(${r() < 0.5 ? '154,114,70' : '245,222,180'},${0.12 + r() * 0.15})`
      g.lineWidth = 1 + r() * 1.5
      const x = r() * W
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 6, H); g.stroke()
    }
    g.fillStyle = 'rgba(120,80,40,.35)'
    for (let x = 0; x < W; x += W / 8) g.fillRect(x, 0, 2, H)
  }))
  woodWrap.wrapS = woodWrap.wrapT = THREE.RepeatWrapping

  // ---- 화강암: 회베이지 + 굵은 점 + 돌 블록 줄눈 ----
  const granite = keep(tex(256, 256, (g, W, H) => {
    g.fillStyle = P.graniteLight
    g.fillRect(0, 0, W, H)
    const r = rng(31)
    const cols = ['70,64,58', '235,229,220', '120,112,104', '160,150,138', '40,36,32']
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = `rgba(${cols[Math.floor(r() * cols.length)]},${0.15 + r() * 0.35})`
      const s = 1 + r() * 2.2
      g.fillRect(r() * W, r() * H, s, s)
    }
    g.strokeStyle = 'rgba(80,72,64,.55)'
    g.lineWidth = 2
    for (const v of [0, W / 2, W]) { g.beginPath(); g.moveTo(v, 0); g.lineTo(v, H); g.stroke() }
    for (const v of [0, H / 2, H]) { g.beginPath(); g.moveTo(0, v); g.lineTo(W, v); g.stroke() }
  }))
  granite.wrapS = granite.wrapT = THREE.RepeatWrapping

  // ---- "도서관" 금색 글씨 (투명 바탕, 글자 사이 넓게) ----
  const libLetters = keep(textTex(1024, 192, (g, W, H) => {
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = `700 128px ${SERIF}`
    const chars = ['도', '서', '관']
    chars.forEach((c, i) => {
      const x = W * (0.2 + i * 0.3)
      g.fillStyle = 'rgba(60,40,10,.45)'
      g.fillText(c, x + 4, H / 2 + 5)
      const grd = g.createLinearGradient(0, 30, 0, H - 30)
      grd.addColorStop(0, P.goldLight); grd.addColorStop(0.5, P.gold); grd.addColorStop(1, P.goldWarm)
      g.fillStyle = grd
      g.fillText(c, x, H / 2)
    })
  }, `700 128px ${SERIF}`))

  // ---- 나무 카운터 앞판: 가로 판넬 3단 (밝은 원목) ----
  const counter = keep(tex(512, 256, (g, W, H) => {
    const r = rng(41)
    g.fillStyle = P.woodLight
    g.fillRect(0, 0, W, H)
    for (let i = 0; i < 90; i++) {
      g.strokeStyle = `rgba(${r() < 0.5 ? '154,114,70' : '245,222,180'},${0.1 + r() * 0.14})`
      g.lineWidth = 1 + r() * 2
      const y = r() * H
      g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(W * 0.3, y + (r() - 0.5) * 10, W * 0.6, y + (r() - 0.5) * 10, W, y + (r() - 0.5) * 6); g.stroke()
    }
    g.fillStyle = 'rgba(120,80,40,.5)'
    for (const y of [H / 3, (2 * H) / 3]) g.fillRect(0, y - 2, W, 4)
    for (const x of [0, W / 2]) g.fillRect(x, 0, 3, H)
    g.fillStyle = 'rgba(255,240,210,.35)'
    for (const y of [H / 3 + 2, (2 * H) / 3 + 2]) g.fillRect(0, y, W, 2)
  }))
  counter.wrapS = counter.wrapT = THREE.RepeatWrapping

  // ---- 진열 냉장고: 밝은 안쪽 + 선반마다 음료병·빵 ----
  const fridge = keep(tex(512, 256, (g, W, H) => {
    const grd = g.createLinearGradient(0, 0, 0, H)
    grd.addColorStop(0, P.white); grd.addColorStop(1, P.light)
    g.fillStyle = grd
    g.fillRect(0, 0, W, H)
    const r = rng(43)
    const bottle = [P.flyerOrange, P.flyerGreen, P.flyerPink, P.flyerBlue, P.flyerYellow, P.rope, P.cream]
    const shelves = [0.3, 0.58, 0.86]
    shelves.forEach((sy, row) => {
      const y = H * sy
      for (let x = 10; x < W - 14; ) {
        if (row === 0) {
          // 위 칸: 빵·샌드위치
          g.fillStyle = r() < 0.5 ? P.goldWarm : P.woodLight
          g.beginPath(); g.ellipse(x + 14, y - 12, 14, 10, 0, 0, Math.PI * 2); g.fill()
          g.fillStyle = 'rgba(255,255,255,.5)'
          g.fillRect(x + 4, y - 20, 20, 3)
          x += 32
        } else {
          const w = 10 + r() * 6, h = 30 + r() * 26
          g.fillStyle = bottle[Math.floor(r() * bottle.length)]
          g.fillRect(x, y - h, w, h)
          g.fillStyle = 'rgba(255,255,255,.55)'
          g.fillRect(x + 2, y - h + 6, 3, h - 12)
          x += w + 4
        }
      }
      g.fillStyle = 'rgba(150,150,150,.8)'
      g.fillRect(0, y, W, 5)
    })
    // 유리 반사
    g.fillStyle = 'rgba(255,255,255,.22)'
    for (let x = 0; x < W; x += 170) {
      g.beginPath(); g.moveTo(x + 20, 0); g.lineTo(x + 70, 0); g.lineTo(x + 10, H); g.lineTo(x - 40, H); g.closePath(); g.fill()
    }
    g.strokeStyle = 'rgba(140,140,140,.9)'
    g.lineWidth = 6
    g.strokeRect(0, 0, W, H)
  }))

  // ---- 메뉴판 (계산대 위에 매달린 판) ----
  const menu = keep(textTex(512, 256, (g, W, H) => {
    g.fillStyle = P.dark
    g.fillRect(0, 0, W, H)
    g.strokeStyle = P.gold
    g.lineWidth = 6
    g.strokeRect(8, 8, W - 16, H - 16)
    g.fillStyle = P.goldLight
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = `700 44px ${SERIF}`
    g.fillText('원형커피숍', W / 2, 46)
    g.font = `500 30px ${SANS}`
    g.fillStyle = P.cream
    DRINKS.forEach((d, i) => {
      const x = i % 2 ? W * 0.72 : W * 0.28, y = 116 + Math.floor(i / 2) * 50
      g.fillText(d.name, x, y)
    })
    g.font = `700 24px ${SANS}`
    g.fillStyle = P.goldLight
    g.fillText('오늘은 모두 무료예요', W / 2, H - 32)
  }, `700 44px ${SERIF}`))

  // ---- 선교 포스터: 문구 + 단색 블록 실루엣 사람들 (실제 사진 대신) ----
  const poster = keep(textTex(2048, 640, (g, W, H) => {
    g.fillStyle = P.white
    g.fillRect(0, 0, W, H)
    // 오른쪽 아래로 흐르는 고동색 띠
    g.fillStyle = P.maroon
    g.beginPath(); g.moveTo(W * 0.38, H); g.lineTo(W, H * 0.25); g.lineTo(W, H * 0.42); g.lineTo(W * 0.52, H); g.closePath(); g.fill()
    g.beginPath(); g.moveTo(0, H * 0.86); g.lineTo(W * 0.12, H); g.lineTo(0, H); g.closePath(); g.fill()
    // 문구
    g.fillStyle = P.dark
    g.textAlign = 'left'
    g.textBaseline = 'alphabetic'
    g.font = `700 86px ${SERIF}`
    g.fillText('선교는 교회의 심장입니다.', 90, 170)
    g.font = `400 34px ${SANS}`
    g.fillStyle = 'rgba(90,74,60,.85)'
    g.fillText('땅끝까지 이르러 내 증인이 되리라 (사도행전 1:8)', 94, 240)
    g.fillText('함께 기도하고, 보내고, 가는 교회', 94, 290)
    // 블록 사람들 (머리 네모 + 몸 네모, 단색)
    const r = rng(53)
    const skins = [P.woodDeep, P.wood, P.woodLight, P.fluteDark, P.bronze]
    const shirts = [P.maroon, P.flyerBlue, P.cream, P.flyerYellow, P.flyerGreen, P.dark, P.flyerOrange, P.tvBlue, P.flyerPurple, P.goldWarm]
    const n = 11
    for (let i = 0; i < n; i++) {
      const back = i % 2 === 1
      const s = back ? 0.86 : 1
      const cx = W * 0.5 + (i / (n - 1)) * W * 0.46 + (r() - 0.5) * 20
      const base = H + 10
      const bw = 110 * s, bh = 300 * s, hs = 74 * s
      const top = base - bh - (back ? 70 : 0)
      g.fillStyle = shirts[i % shirts.length]
      g.fillRect(cx - bw / 2, top, bw, bh + 80)
      g.fillStyle = 'rgba(0,0,0,.08)'
      g.fillRect(cx - 6, top, 12, bh)
      g.fillStyle = skins[Math.floor(r() * skins.length)]
      g.fillRect(cx - hs / 2, top - hs - 8, hs, hs)
      g.fillStyle = P.tvBezel
      g.fillRect(cx - hs / 2, top - hs - 8, hs, hs * 0.22) // 머리카락
      g.fillRect(cx - hs * 0.25, top - hs * 0.55 - 8, 8 * s, 8 * s) // 눈
      g.fillRect(cx + hs * 0.25 - 8 * s, top - hs * 0.55 - 8, 8 * s, 8 * s)
    }
  }, `700 86px ${SERIF}`))

  // ---- 세로 안내 화면 ----
  const signage = keep(textTex(256, 720, (g, W, H) => {
    const grd = g.createLinearGradient(0, 0, 0, H)
    grd.addColorStop(0, P.tvPurple); grd.addColorStop(0.55, P.tvBlue); grd.addColorStop(1, P.tvPurpleDeep)
    g.fillStyle = grd
    g.fillRect(0, 0, W, H)
    g.fillStyle = 'rgba(255,255,255,.12)'
    g.beginPath(); g.arc(W * 0.8, H * 0.12, 90, 0, Math.PI * 2); g.fill()
    g.fillStyle = P.tvText
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = `700 40px ${SANS}`
    g.fillText('오늘의', W / 2, H * 0.24)
    g.font = `700 76px ${SANS}`
    g.fillText('QT', W / 2, H * 0.33)
    g.fillStyle = P.light
    g.font = `400 26px ${SANS}`
    g.fillText('말씀 한 줄로', W / 2, H * 0.45)
    g.fillText('하루를 시작해요', W / 2, H * 0.5)
    g.fillStyle = 'rgba(255,255,255,.88)'
    g.fillRect(28, H * 0.62, W - 56, 3)
    g.font = `700 30px ${SANS}`
    g.fillStyle = P.goldLight
    g.fillText('원형커피숍', W / 2, H * 0.72)
    g.font = `400 24px ${SANS}`
    g.fillStyle = P.tvText
    g.fillText('커피는 무료예요 ☕', W / 2, H * 0.78)
    g.fillText('B1 사랑홀 안내', W / 2, H * 0.9)
  }, `700 76px ${SANS}`))

  // ---- 전단 꽂이 ----
  const brochures = keep(tex(128, 256, (g, W, H) => {
    g.fillStyle = P.white
    g.fillRect(0, 0, W, H)
    const cols = [P.flyerPink, P.flyerBlue, P.flyerYellow, P.flyerGreen, P.cream, P.flyerPurple, P.flyerOrange, P.maroon]
    const r = rng(57)
    for (let row = 0; row < 5; row++) {
      for (let k = 0; k < 2; k++) {
        const x = 8 + k * 58, y = 10 + row * 48
        g.fillStyle = cols[Math.floor(r() * cols.length)]
        g.fillRect(x, y, 52, 40)
        g.fillStyle = 'rgba(255,255,255,.75)'
        g.fillRect(x + 6, y + 6, 30, 4)
        g.fillRect(x + 6, y + 14, 22, 3)
      }
      g.fillStyle = 'rgba(120,120,120,.6)'
      g.fillRect(0, 48 + row * 48, W, 3)
    }
  }))

  // ---- 문: 유리문 (어두운 복도가 비침) / 나무 양문 / 복도 입구 ----
  const corridorBg = (g: CanvasRenderingContext2D, W: number, H: number) => {
    const grd = g.createLinearGradient(0, 0, 0, H)
    grd.addColorStop(0, P.cream); grd.addColorStop(0.55, P.woodLight); grd.addColorStop(1, P.stone)
    g.fillStyle = grd
    g.fillRect(0, 0, W, H)
    // 원근: 복도 끝 + 바닥 줄
    g.fillStyle = 'rgba(90,74,60,.35)'
    g.fillRect(W * 0.32, H * 0.25, W * 0.36, H * 0.5)
    g.fillStyle = 'rgba(255,243,214,.8)'
    g.fillRect(W * 0.36, H * 0.05, W * 0.28, H * 0.05)
    g.strokeStyle = 'rgba(90,74,60,.35)'
    g.lineWidth = 3
    for (const [x0, x1] of [[0, W * 0.32], [W, W * 0.68]]) {
      g.beginPath(); g.moveTo(x0, H); g.lineTo(x1, H * 0.75); g.stroke()
      g.beginPath(); g.moveTo(x0, 0); g.lineTo(x1, H * 0.25); g.stroke()
    }
  }
  const glassDoor = keep(tex(256, 256, (g, W, H) => {
    corridorBg(g, W, H)
    g.fillStyle = 'rgba(207,224,234,.35)'
    g.fillRect(0, 0, W, H)
    g.fillStyle = 'rgba(255,255,255,.25)'
    g.beginPath(); g.moveTo(30, 0); g.lineTo(70, 0); g.lineTo(20, H); g.lineTo(-20, H); g.closePath(); g.fill()
    g.fillStyle = P.steel
    g.fillRect(0, 0, W, 10); g.fillRect(0, H - 14, W, 14); g.fillRect(0, 0, 10, H); g.fillRect(W - 10, 0, 10, H)
    g.fillRect(W / 2 - 4, 0, 8, H)
    g.fillRect(W / 2 - 30, H * 0.45, 6, H * 0.18); g.fillRect(W / 2 + 24, H * 0.45, 6, H * 0.18)
    g.fillStyle = P.flyerYellow
    g.fillRect(0, H - 22, W, 6) // 바닥 노란 안전선
  }))
  const woodDoor = keep(tex(256, 256, (g, W, H) => {
    g.fillStyle = P.door
    g.fillRect(0, 0, W, H)
    const r = rng(59)
    for (let i = 0; i < 40; i++) {
      g.strokeStyle = `rgba(120,80,40,${0.08 + r() * 0.1})`
      g.lineWidth = 1 + r() * 2
      const x = r() * W
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 8, H); g.stroke()
    }
    g.strokeStyle = 'rgba(90,60,30,.45)'
    g.lineWidth = 3
    for (const x0 of [0, W / 2]) g.strokeRect(x0 + 14, 16, W / 2 - 28, H - 32)
    g.fillStyle = 'rgba(70,45,20,.8)'
    g.fillRect(W / 2 - 2, 0, 4, H)
    g.fillStyle = P.steel
    g.fillRect(W / 2 - 16, H * 0.45, 6, H * 0.14); g.fillRect(W / 2 + 10, H * 0.45, 6, H * 0.14)
  }))
  const corridor = keep(tex(256, 256, (g, W, H) => corridorBg(g, W, H)))

  // ---- 카운터 위 TV 2대 ----
  const tvScreen = (title: string, sub: string, top: string, bottom: string) =>
    keep(textTex(512, 288, (g, W, H) => {
      const grd = g.createLinearGradient(0, 0, W, H)
      grd.addColorStop(0, top); grd.addColorStop(1, bottom)
      g.fillStyle = grd
      g.fillRect(0, 0, W, H)
      g.fillStyle = P.tvText
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      fitText(g, title, W - 50, 700, 54, SANS)
      g.fillText(title, W / 2, H * 0.44)
      g.fillStyle = 'rgba(255,243,214,.92)'
      fitText(g, sub, W - 60, 400, 28, SANS)
      g.fillText(sub, W / 2, H * 0.72)
    }, `700 54px ${SANS}`))
  const tv = [
    tvScreen('따뜻한 커피 한 잔', '카운터에서 무료로 받아 가세요', P.tvBrown, P.tvBrownDeep),
    tvScreen('1:1 양육 테이블', '양육자와 함께 말씀을 나눠요', P.tvTeal, P.tvTealDeep),
  ]

  const sign: CafeTextures['sign'] = (text, o = {}) => {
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
    floor, plank, woodWrap, cove, granite, libLetters, counter, fridge, menu, poster, signage, brochures,
    door: { glass: glassDoor, wood: woodDoor, corridor }, tv, sign,
    dispose: () => {
      disposed = true
      made.forEach((t) => t.dispose())
    },
  }
}
