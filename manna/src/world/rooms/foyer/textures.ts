/**
 * B1 화평홀·기쁨홀 로비 캔버스 텍스처 — 한 번만 만들고 FoyerHall 이 사라질 때 dispose.
 * 회색 카펫, 짙은 광택 원목 마루, 노출콘크리트 판넬(폼타이 구멍), 베이지 석재 타일(계단실), 화평홀 가로 나무 띠,
 * 기쁨홀 크림 블록 벽, 높은 창 띠, 나무 양문, 유리문, 자판기, 포스터 게시판, 데스크 원목, 글자, 표지.
 */
import * as THREE from 'three'
import { PALETTE as P } from '../../palette'
import { fitText, rng, speckle } from '../lobby/textures'
import { SANS } from '../sarang/textures'
import { canvasTex as tex } from '../tex'

/** 텍스처 한 장의 실제 크기 (m) */
export const CARPET_M = 2
export const PLANK_M = 2.4
/** 콘크리트 판넬 한 장 1.8×0.9m, 텍스처 한 장 = 2×2장 */
export const CONCRETE_M = { w: 3.6, h: 1.8 }
export const TILE_M = { w: 1.2, h: 0.6 }
export const SLAT_M = 1.2
export const BLOCK_M = { w: 1.2, h: 0.8 }

export interface FoyerTextures {
  carpet: THREE.CanvasTexture
  mat: THREE.CanvasTexture
  plank: THREE.CanvasTexture
  concrete: THREE.CanvasTexture
  tile: THREE.CanvasTexture
  slat: THREE.CanvasTexture
  block: THREE.CanvasTexture
  clerestory: THREE.CanvasTexture
  hallDoor: THREE.CanvasTexture
  woodDoor: THREE.CanvasTexture
  glassDouble: THREE.CanvasTexture
  glassSingle: THREE.CanvasTexture
  vending: THREE.CanvasTexture
  posters: THREE.CanvasTexture
  notice: THREE.CanvasTexture
  desk: THREE.CanvasTexture
  stairTop: THREE.CanvasTexture
  /** 투명 바탕 위 글자 (금속 글자 · Information) */
  letters(text: string, opts: { color: string; w: number; h: number; weight?: number; tracking?: number }): THREE.CanvasTexture
  sign(text: string, opts?: { bg?: string; fg?: string; w?: number; h?: number }): THREE.CanvasTexture
  dispose(): void
}

const rep = <T extends THREE.Texture>(t: T) => {
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

export function makeFoyerTextures(): FoyerTextures {
  const made: THREE.Texture[] = []
  const keep = <T extends THREE.Texture>(t: T) => (made.push(t), t)
  let disposed = false
  /** 글씨가 있는 텍스처: 웹폰트가 늦게 오면 한 번 다시 그린다 (그 사이 로비가 사라졌으면 건드리지 않는다) */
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

  // ---- 회색 카펫: 촘촘한 결 + 아주 옅은 얼룩 ----
  const carpetDraw = (base: string, seed: number) => (g: CanvasRenderingContext2D, W: number, H: number) => {
    g.fillStyle = base
    g.fillRect(0, 0, W, H)
    const r = rng(seed)
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = r() < 0.5 ? `rgba(70,64,58,${0.05 + r() * 0.1})` : `rgba(235,228,214,${0.04 + r() * 0.08})`
      g.fillRect(r() * W, r() * H, 1 + r() * 1.5, 1 + r() * 1.5)
    }
    for (let i = 0; i < 6; i++) {
      const x = r() * W, y = r() * H, rr = 40 + r() * 80
      const grd = g.createRadialGradient(x, y, 0, x, y, rr)
      grd.addColorStop(0, 'rgba(110,104,96,.06)'); grd.addColorStop(1, 'rgba(110,104,96,0)')
      g.fillStyle = grd
      g.fillRect(x - rr, y - rr, rr * 2, rr * 2)
    }
  }
  const carpet = keep(rep(tex(256, 256, carpetDraw(P.carpetGrey, 11))))
  const mat = keep(rep(tex(256, 256, (g, W, H) => {
    carpetDraw(P.carpetDark, 23)(g, W, H)
    // 가는 줄무늬 결
    g.strokeStyle = 'rgba(40,36,32,.18)'
    g.lineWidth = 1
    for (let y = 0; y < H; y += 4) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke() }
  })))

  // ---- 짙은 광택 원목 마루: 좁고 긴 판 (판 폭 0.15m → 16줄) ----
  const plank = keep(rep(tex(512, 512, (g, W, H) => {
    g.fillStyle = P.darkWoodFloor
    g.fillRect(0, 0, W, H)
    const r = rng(31)
    const rows = 16, rh = H / rows
    for (let i = 0; i < rows; i++) {
      const off = r() * W
      for (let k = -1; k < 3; k++) {
        const x0 = off + k * (W / 2)
        g.fillStyle = `rgba(${r() < 0.5 ? '120,82,56' : '50,32,22'},${0.1 + r() * 0.2})`
        g.fillRect(x0, i * rh, W / 2, rh)
        // 결
        for (let s = 0; s < 4; s++) {
          g.strokeStyle = `rgba(40,22,12,${0.12 + r() * 0.15})`
          g.lineWidth = 1
          const y = i * rh + r() * rh
          g.beginPath(); g.moveTo(x0, y); g.bezierCurveTo(x0 + W / 6, y + (r() - 0.5) * 4, x0 + W / 3, y + (r() - 0.5) * 4, x0 + W / 2, y); g.stroke()
        }
        g.fillStyle = 'rgba(30,16,8,.7)'
        g.fillRect(x0, i * rh, 2, rh) // 판 끝 이음새
      }
      g.fillStyle = 'rgba(30,16,8,.6)'
      g.fillRect(0, i * rh, W, 1.5)
    }
    // 위에 비친 따뜻한 윤기 띠
    const grd = g.createLinearGradient(0, 0, W, H)
    grd.addColorStop(0, 'rgba(255,220,170,0)'); grd.addColorStop(0.5, 'rgba(255,220,170,.07)'); grd.addColorStop(1, 'rgba(255,220,170,0)')
    g.fillStyle = grd
    g.fillRect(0, 0, W, H)
  })))

  // ---- 노출콘크리트 판넬: 이음새 + 판마다 폼타이 구멍 6개 + 얼룩 ----
  const concrete = keep(rep(tex(512, 256, (g, W, H) => {
    g.fillStyle = P.concrete
    g.fillRect(0, 0, W, H)
    const r = rng(47)
    const pw = W / 2, ph = H / 2
    for (let i = 0; i < 4; i++) {
      const x = (i % 2) * pw, y = Math.floor(i / 2) * ph
      g.fillStyle = r() < 0.5 ? `rgba(255,250,240,${0.05 + r() * 0.07})` : `rgba(120,110,96,${0.04 + r() * 0.07})`
      g.fillRect(x, y, pw, ph)
      // 판 안 구름 얼룩
      for (let k = 0; k < 5; k++) {
        const cx = x + r() * pw, cy = y + r() * ph, rr = 20 + r() * 50
        const grd = g.createRadialGradient(cx, cy, 0, cx, cy, rr)
        grd.addColorStop(0, `rgba(140,130,116,${0.05 + r() * 0.06})`); grd.addColorStop(1, 'rgba(140,130,116,0)')
        g.fillStyle = grd
        g.fillRect(cx - rr, cy - rr, rr * 2, rr * 2)
      }
      // 폼타이 구멍 (가로 3 × 세로 2)
      for (const fx of [0.17, 0.5, 0.83])
        for (const fy of [0.25, 0.75]) {
          const hx = x + fx * pw, hy = y + fy * ph
          g.fillStyle = 'rgba(95,86,74,.55)'
          g.beginPath(); g.arc(hx, hy, 3.2, 0, Math.PI * 2); g.fill()
          g.fillStyle = 'rgba(255,250,240,.35)'
          g.beginPath(); g.arc(hx + 0.8, hy + 1, 1.6, 0, Math.PI * 2); g.fill()
        }
    }
    speckle(g, W, H, 900, 5)
    g.fillStyle = P.concreteSeam
    g.fillRect(0, 0, W, 2); g.fillRect(0, ph - 1, W, 2)
    g.fillRect(0, 0, 2, H); g.fillRect(pw - 1, 0, 2, H)
  })))

  // ---- 베이지 석재 타일 (계단실 벽): 0.6×0.3 타일 2×2 ----
  const tile = keep(rep(tex(256, 128, (g, W, H) => {
    g.fillStyle = P.stone
    g.fillRect(0, 0, W, H)
    const r = rng(53)
    for (let i = 0; i < 4; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(255,250,240,.12)' : 'rgba(150,135,115,.08)'
      g.fillRect((i % 2) * (W / 2), Math.floor(i / 2) * (H / 2), W / 2, H / 2)
    }
    speckle(g, W, H, 1400, 9)
    g.fillStyle = 'rgba(150,138,120,.55)'
    g.fillRect(0, 0, W, 1.5); g.fillRect(0, H / 2, W, 1.5)
    g.fillRect(0, 0, 1.5, H); g.fillRect(W / 2, 0, 1.5, H)
  })))

  // ---- 화평홀 가로 나무 띠 (띠 0.06m, 사이 그늘) ----
  const slat = keep(rep(tex(256, 256, (g, W, H) => {
    g.fillStyle = P.slatWood
    g.fillRect(0, 0, W, H)
    const r = rng(61)
    const n = 20, sh = H / n
    for (let i = 0; i < n; i++) {
      g.fillStyle = r() < 0.5 ? `rgba(255,230,190,${0.06 + r() * 0.1})` : `rgba(110,70,35,${0.05 + r() * 0.1})`
      g.fillRect(0, i * sh, W, sh)
      for (let s = 0; s < 3; s++) {
        g.strokeStyle = `rgba(110,70,35,${0.1 + r() * 0.12})`
        g.lineWidth = 1
        const y = i * sh + 2 + r() * (sh - 4)
        g.beginPath(); g.moveTo(0, y); g.lineTo(W, y + (r() - 0.5) * 2); g.stroke()
      }
      g.fillStyle = P.slatShadow
      g.fillRect(0, i * sh + sh - 2.5, W, 2.5)
      g.fillStyle = 'rgba(255,236,200,.35)'
      g.fillRect(0, i * sh, W, 1)
    }
  })))

  // ---- 기쁨홀 크림 블록 벽 (칠한 블록, 가는 줄눈) ----
  const block = keep(rep(tex(256, 192, (g, W, H) => {
    g.fillStyle = P.cream
    g.fillRect(0, 0, W, H)
    const r = rng(71)
    const rows = 4, bh = H / rows
    for (let i = 0; i < rows; i++) {
      const off = i % 2 ? W / 4 : 0
      for (let k = -1; k < 2; k++) {
        g.fillStyle = `rgba(${r() < 0.5 ? '255,255,250' : '200,188,168'},${0.06 + r() * 0.08})`
        g.fillRect(off + k * (W / 2), i * bh, W / 2, bh)
        g.fillStyle = 'rgba(170,158,140,.45)'
        g.fillRect(off + k * (W / 2), i * bh, 1.5, bh)
      }
      g.fillStyle = 'rgba(170,158,140,.45)'
      g.fillRect(0, i * bh, W, 1.5)
    }
    speckle(g, W, H, 300, 13)
  })))

  // ---- 높은 창 띠: 밝은 낮 하늘 + 창틀 ----
  const clerestory = keep(rep(tex(256, 64, (g, W, H) => {
    const grd = g.createLinearGradient(0, 0, 0, H)
    grd.addColorStop(0, P.skyTop); grd.addColorStop(1, P.light)
    g.fillStyle = grd
    g.fillRect(0, 0, W, H)
    g.fillStyle = 'rgba(255,255,255,.4)'
    g.beginPath(); g.moveTo(40, 0); g.lineTo(90, 0); g.lineTo(60, H); g.lineTo(10, H); g.closePath(); g.fill()
    g.fillStyle = P.steel
    g.fillRect(0, 0, W, 4); g.fillRect(0, H - 4, W, 4); g.fillRect(0, 0, 4, H)
  })))

  // ---- 홀 나무 양문 (좁은 세로 유리창 + 긴 손잡이, 영상 f3·f5) ----
  const doorGrain = (g: CanvasRenderingContext2D, W: number, H: number, seed: number) => {
    g.fillStyle = P.door
    g.fillRect(0, 0, W, H)
    const r = rng(seed)
    for (let i = 0; i < 50; i++) {
      g.strokeStyle = `rgba(120,80,40,${0.06 + r() * 0.1})`
      g.lineWidth = 1 + r() * 2
      const x = r() * W
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 8, H); g.stroke()
    }
  }
  const hallDoor = keep(tex(256, 320, (g, W, H) => {
    doorGrain(g, W, H, 59)
    g.fillStyle = 'rgba(70,45,20,.8)'
    g.fillRect(W / 2 - 2, 0, 4, H)
    // 좁은 세로 유리창
    for (const x of [W / 2 - 40, W / 2 + 26]) {
      g.fillStyle = 'rgba(90,74,60,.75)'
      g.fillRect(x, H * 0.22, 14, H * 0.2)
      g.fillStyle = 'rgba(207,224,234,.5)'
      g.fillRect(x + 2, H * 0.22 + 2, 10, H * 0.2 - 4)
    }
    g.fillStyle = P.steel
    g.fillRect(W / 2 - 14, H * 0.42, 5, H * 0.2); g.fillRect(W / 2 + 9, H * 0.42, 5, H * 0.2)
    g.fillStyle = 'rgba(60,40,20,.5)'
    g.fillRect(0, H - 6, W, 6)
  }))
  const woodDoor = keep(tex(128, 320, (g, W, H) => {
    doorGrain(g, W, H, 67)
    g.fillStyle = 'rgba(90,74,60,.7)'
    g.fillRect(W * 0.3, H * 0.2, 12, H * 0.18)
    g.fillStyle = P.steel
    g.fillRect(W - 22, H * 0.48, 10, 5)
  }))

  // ---- 유리문: 바깥 낮빛 (양문 = 짙은 청동 틀, 가운데 손잡이는 3D) / 안쪽 유리문 = 원목 틀 + 반투명 띠 ----
  const outside = (g: CanvasRenderingContext2D, W: number, H: number) => {
    const grd = g.createLinearGradient(0, 0, 0, H)
    grd.addColorStop(0, P.skyTop); grd.addColorStop(0.55, P.light); grd.addColorStop(0.56, P.stone); grd.addColorStop(1, P.carpetGrey)
    g.fillStyle = grd
    g.fillRect(0, 0, W, H)
    // 바깥 지붕(캐노피) 그늘 + 기둥
    g.fillStyle = 'rgba(90,74,60,.35)'
    g.fillRect(0, H * 0.14, W, H * 0.06)
    g.fillRect(W * 0.18, H * 0.2, 10, H * 0.36); g.fillRect(W * 0.78, H * 0.2, 10, H * 0.36)
  }
  const glassDouble = keep(tex(384, 384, (g, W, H) => {
    outside(g, W, H)
    g.fillStyle = 'rgba(207,224,234,.25)'
    g.fillRect(0, 0, W, H)
    g.fillStyle = 'rgba(255,255,255,.22)'
    g.beginPath(); g.moveTo(40, 0); g.lineTo(90, 0); g.lineTo(30, H); g.lineTo(-20, H); g.closePath(); g.fill()
    g.fillStyle = P.bronze
    g.fillRect(0, 0, W, 12); g.fillRect(0, H * 0.2, W, 8); g.fillRect(0, H - 14, W, 14)
    g.fillRect(0, 0, 12, H); g.fillRect(W - 12, 0, 12, H); g.fillRect(W / 2 - 6, H * 0.2, 12, H)
    g.fillRect(W * 0.25, 0, 6, H * 0.2); g.fillRect(W * 0.75, 0, 6, H * 0.2)
  }))
  const glassSingle = keep(tex(256, 384, (g, W, H) => {
    const grd = g.createLinearGradient(0, 0, 0, H)
    grd.addColorStop(0, P.cream); grd.addColorStop(1, P.stone)
    g.fillStyle = grd
    g.fillRect(0, 0, W, H)
    g.fillStyle = 'rgba(90,74,60,.3)'
    g.fillRect(W * 0.3, H * 0.3, W * 0.4, H * 0.45)
    // 반투명 띠 (가운데 문짝)
    for (let y = H * 0.5; y < H * 0.8; y += 18) {
      g.fillStyle = 'rgba(255,255,255,.55)'
      g.fillRect(W * 0.2, y, W * 0.6, 10)
    }
    g.fillStyle = P.woodLight
    g.fillRect(0, 0, W, 14); g.fillRect(0, H * 0.18, W, 10); g.fillRect(0, H - 10, W, 10)
    g.fillRect(0, 0, 14, H); g.fillRect(W - 14, 0, 14, H)
    g.fillRect(W * 0.2 - 6, H * 0.18, 8, H); g.fillRect(W * 0.8 - 2, H * 0.18, 8, H)
    g.fillStyle = P.dark
    g.fillRect(W * 0.3, H * 0.45, 5, H * 0.2)
  }))

  // ---- 자판기: 위 화면 + 음료 줄 + 버튼 ----
  const vending = keep(tex(160, 296, (g, W, H) => {
    g.fillStyle = P.white
    g.fillRect(0, 0, W, H)
    const grd = g.createLinearGradient(0, 0, 0, H * 0.45)
    grd.addColorStop(0, P.flyerBlue); grd.addColorStop(1, P.glass)
    g.fillStyle = grd
    g.fillRect(12, 14, W - 24, H * 0.45)
    const cols = [P.flyerPink, P.flyerYellow, P.flyerGreen, P.flyerOrange, P.flyerPurple, P.flyerBlue]
    for (let row = 0; row < 4; row++)
      for (let k = 0; k < 6; k++) {
        g.fillStyle = cols[(row + k) % cols.length]
        g.fillRect(18 + k * 21, 26 + row * 31, 12, 22)
        g.fillStyle = 'rgba(255,255,255,.5)'
        g.fillRect(18 + k * 21, 26 + row * 31, 3, 22)
      }
    g.fillStyle = P.tvBezel
    g.fillRect(16, H * 0.55, W * 0.35, H * 0.12)
    g.fillStyle = P.steel
    g.fillRect(W * 0.6, H * 0.55, W * 0.28, H * 0.22)
    g.fillStyle = P.espresso
    g.fillRect(20, H * 0.84, W - 40, H * 0.1)
  }))

  // ---- 포스터 게시판 (세로로 긴 판에 행사 포스터) ----
  const posters = keep(tex(128, 300, (g, W, H) => {
    g.fillStyle = P.white
    g.fillRect(0, 0, W, H)
    const cols = [P.flyerBlue, P.flyerYellow, P.flyerPink, P.flyerGreen, P.flyerOrange, P.flyerPurple, P.maroon, P.tvTeal]
    let i = 0
    for (let y = 8; y < H - 40; y += 46)
      for (const x of [8, W / 2 + 2]) {
        g.fillStyle = cols[i++ % cols.length]
        g.fillRect(x, y, W / 2 - 10, 40)
        g.fillStyle = 'rgba(255,255,255,.7)'
        g.fillRect(x + 5, y + 6, W / 2 - 22, 4)
        g.fillRect(x + 5, y + 14, W / 2 - 30, 3)
      }
    g.strokeStyle = P.steel
    g.lineWidth = 4
    g.strokeRect(2, 2, W - 4, H - 4)
  }))
  const notice = keep(tex(128, 256, (g, W, H) => {
    g.fillStyle = P.woodLight
    g.fillRect(0, 0, W, H)
    g.fillStyle = P.white
    g.fillRect(8, 8, W - 16, H - 16)
    const cols = [P.flyerGreen, P.flyerBlue, P.flyerYellow, P.flyerPink]
    for (let k = 0; k < 4; k++) {
      g.fillStyle = cols[k]
      g.fillRect(16 + (k % 2) * 52, 20 + Math.floor(k / 2) * 80, 44, 64)
    }
    g.fillStyle = 'rgba(90,74,60,.5)'
    for (let y = 190; y < H - 20; y += 10) g.fillRect(18, y, W - 36, 3)
  }))

  // ---- 데스크 원목 (밝은 오크, 가로 결 + 가운데 홈 줄) ----
  const desk = keep(rep(tex(512, 128, (g, W, H) => {
    g.fillStyle = P.wood
    g.fillRect(0, 0, W, H)
    const r = rng(83)
    for (let i = 0; i < 70; i++) {
      g.strokeStyle = r() < 0.5 ? `rgba(120,80,40,${0.08 + r() * 0.12})` : `rgba(255,236,200,${0.08 + r() * 0.1})`
      g.lineWidth = 1 + r() * 1.5
      const y = r() * H
      g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(W / 3, y + (r() - 0.5) * 10, (2 * W) / 3, y + (r() - 0.5) * 10, W, y); g.stroke()
    }
    g.fillStyle = 'rgba(90,60,30,.45)'
    g.fillRect(0, H * 0.3, W, 2)
  })))

  // ---- 계단 위 (원형커피숍 복도): 밝은 크림 + 천장 등 ----
  const stairTop = keep(tex(256, 256, (g, W, H) => {
    const grd = g.createLinearGradient(0, 0, 0, H)
    grd.addColorStop(0, P.light); grd.addColorStop(0.6, P.cream); grd.addColorStop(1, P.stone)
    g.fillStyle = grd
    g.fillRect(0, 0, W, H)
    g.fillStyle = 'rgba(194,154,100,.55)'
    g.fillRect(0, H * 0.25, W * 0.18, H * 0.75) // 나무 벽 (f0 왼쪽)
    g.fillStyle = 'rgba(90,74,60,.18)'
    g.fillRect(W * 0.35, H * 0.35, W * 0.3, H * 0.4)
  }))

  const letters: FoyerTextures['letters'] = (text, o) =>
    keep(textTex(o.w, o.h, (g, W, H) => {
      g.clearRect(0, 0, W, H)
      g.fillStyle = o.color
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      fitText(g, text, W - 16, o.weight ?? 600, Math.floor(H * 0.7), SANS)
      // 살짝 뜬 금속 글자 그림자
      g.shadowColor = 'rgba(0,0,0,.25)'
      g.shadowOffsetX = 2
      g.shadowOffsetY = 3
      g.shadowBlur = 3
      g.fillText(text, W / 2, H / 2 + 2)
    }, `${o.weight ?? 600} 60px ${SANS}`))

  const sign: FoyerTextures['sign'] = (text, o = {}) => {
    const w = o.w ?? 512, h = o.h ?? 128
    return keep(textTex(w, h, (g, W, H) => {
      g.fillStyle = o.bg ?? P.dark
      g.fillRect(0, 0, W, H)
      g.fillStyle = o.fg ?? P.light
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      fitText(g, text, W - 40, 700, Math.floor(H * 0.55), SANS)
      g.fillText(text, W / 2, H / 2 + 3)
    }, `700 60px ${SANS}`))
  }

  return {
    carpet, mat, plank, concrete, tile, slat, block, clerestory, hallDoor, woodDoor, glassDouble, glassSingle, vending, posters, notice, desk, stairTop,
    letters, sign,
    dispose: () => {
      disposed = true
      made.forEach((t) => t.dispose())
    },
  }
}
