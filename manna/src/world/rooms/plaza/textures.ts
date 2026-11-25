/**
 * 1F 두란노 서점 앞 캔버스 텍스처 — 한 번만 만들고 Plaza 가 사라질 때 dispose.
 * 회색 카펫, 바랜 원목 데크, 부채꼴 석재 돌바닥, 세로 나무 띠, 짙은 유리 커튼월, 화강암 판석, 신간 포스터, 아이스크림 냉장고,
 * 서점 안 들여다보이는 모습, 로비 유리 양문, 낮 하늘, 벽돌 주택 벽, 관리소 창, 글자 간판.
 */
import * as THREE from 'three'
import { PALETTE as P } from '../../palette'
import { fitText, rng, speckle } from '../lobby/textures'
import { SANS } from '../sarang/textures'
import { canvasTex as tex } from '../tex'

/** 텍스처 한 장의 실제 크기 (m) */
export const CARPET_M = 2
export const DECK_M = 2
/** 부채꼴 한 개 폭 1.2m, 텍스처 한 장 = 가로 4개 */
export const FAN_M = 4.8
export const SLAT_M = 1.2
export const CURTAIN_M = 3
export const GRANITE_M = { w: 1.2, h: 0.6 }
export const BRICK_M = 4

export interface PlazaTextures {
  carpet: THREE.CanvasTexture
  deck: THREE.CanvasTexture
  fan: THREE.CanvasTexture
  slat: THREE.CanvasTexture
  curtain: THREE.CanvasTexture
  granite: THREE.CanvasTexture
  posters: THREE.CanvasTexture[]
  freezer: THREE.CanvasTexture
  peek: THREE.CanvasTexture
  glassDoor: THREE.CanvasTexture
  sky: THREE.CanvasTexture
  brick: THREE.CanvasTexture
  creamWall: THREE.CanvasTexture
  booth: THREE.CanvasTexture
  cardboard: THREE.CanvasTexture
  sign(text: string, opts?: { bg?: string; fg?: string; w?: number; h?: number; weight?: number }): THREE.CanvasTexture
  dispose(): void
}

const rep = <T extends THREE.Texture>(t: T) => {
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

export function makePlazaTextures(): PlazaTextures {
  const made: THREE.Texture[] = []
  const keep = <T extends THREE.Texture>(t: T) => (made.push(t), t)
  let disposed = false
  /** 글씨가 있는 텍스처: 웹폰트가 늦게 오면 한 번 다시 그린다 (그 사이 방이 사라졌으면 건드리지 않는다) */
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

  // ---- 회색 카펫 (f10·f11): 촘촘한 결 ----
  const carpet = keep(rep(tex(256, 256, (g, W, H) => {
    g.fillStyle = P.carpetGrey
    g.fillRect(0, 0, W, H)
    const r = rng(41)
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = r() < 0.55 ? `rgba(70,64,58,${0.05 + r() * 0.1})` : `rgba(235,228,214,${0.04 + r() * 0.08})`
      g.fillRect(r() * W, r() * H, 1 + r() * 1.5, 1 + r() * 1.5)
    }
  })))

  // ---- 바랜 원목 데크 (f12): 판이 z 를 따라 길게 (텍스처 세로 = 판 길이), 판 폭 0.14m ----
  const deck = keep(rep(tex(256, 256, (g, W, H) => {
    g.fillStyle = P.deckWood
    g.fillRect(0, 0, W, H)
    const r = rng(53)
    const n = 14, bw = W / n
    for (let i = 0; i < n; i++) {
      g.fillStyle = r() < 0.5 ? `rgba(40,30,22,${0.08 + r() * 0.14})` : `rgba(220,205,185,${0.05 + r() * 0.1})`
      g.fillRect(i * bw, 0, bw, H)
      for (let s = 0; s < 5; s++) {
        g.fillStyle = `rgba(40,28,20,${0.1 + r() * 0.12})`
        g.fillRect(i * bw + r() * bw, 0, 1, H)
      }
      g.fillStyle = 'rgba(28,20,14,.75)'
      g.fillRect(i * bw, 0, 2, H) // 판 사이 틈
      g.fillRect(i * bw, r() * H, bw, 2) // 판 끝 이음새
    }
  })))

  // ---- 부채꼴 석재 돌바닥 (f12): 원을 위에서 아래로 겹쳐 그리면 위쪽 부채만 보인다 ----
  const fan = keep(rep(tex(512, 512, (g, W, H) => {
    g.fillStyle = P.paverJoint
    g.fillRect(0, 0, W, H)
    const r = rng(67)
    const R = W / 8 // 부채 반지름 (가로 간격 2R)
    const rings = 5
    const stone = (cx: number, cy: number) => {
      for (let k = rings; k >= 1; k--) {
        const ro = (R * k) / rings, ri = (R * (k - 1)) / rings
        const n = Math.max(3, Math.round((Math.PI * ro) / (R / rings) / 1.15)) * 2
        for (let s = 0; s < n; s++) {
          const a0 = (s / n) * Math.PI * 2, a1 = ((s + 1) / n) * Math.PI * 2
          const v = r()
          g.fillStyle = v < 0.25 ? P.paverLight : v < 0.85 ? P.paver : P.granite
          g.beginPath()
          g.arc(cx, cy, ro - 0.8, a0 + 0.012, a1 - 0.012)
          if (ri > 0) g.arc(cx, cy, ri + 0.8, a1 - 0.012, a0 + 0.012, true)
          else g.lineTo(cx, cy)
          g.closePath()
          g.fill()
        }
      }
    }
    for (let j = -1; j <= 9; j++)
      for (let i = -1; i <= 4; i++) stone(i * 2 * R + (j % 2 ? R : 0), j * R)
    speckle(g, W, H, 5000, 71)
    // 바랜 얼룩
    for (let i = 0; i < 8; i++) {
      const x = r() * W, y = r() * H, rr = 60 + r() * 90
      const grd = g.createRadialGradient(x, y, 0, x, y, rr)
      grd.addColorStop(0, 'rgba(90,84,76,.08)'); grd.addColorStop(1, 'rgba(90,84,76,0)')
      g.fillStyle = grd
      g.fillRect(x - rr, y - rr, rr * 2, rr * 2)
    }
  })))

  // ---- 서점 외벽 세로 나무 띠 (f10·f11): 1.2m 에 띠 10개 ----
  const slat = keep(rep(tex(256, 256, (g, W, H) => {
    g.fillStyle = P.slatGap
    g.fillRect(0, 0, W, H)
    const r = rng(79)
    const n = 10, sw = W / n
    for (let i = 0; i < n; i++) {
      const x = i * sw + sw * 0.22
      const grd = g.createLinearGradient(x, 0, x + sw * 0.62, 0)
      grd.addColorStop(0, P.slatOak); grd.addColorStop(0.75, P.woodLight); grd.addColorStop(1, P.wood)
      g.fillStyle = grd
      g.fillRect(x, 0, sw * 0.62, H)
      for (let s = 0; s < 4; s++) {
        g.fillStyle = `rgba(120,80,44,${0.08 + r() * 0.14})`
        g.fillRect(x + r() * sw * 0.6, 0, 1, H)
      }
    }
  })))

  // ---- 짙은 유리 커튼월 (f10·f11): 1.5m 판 격자 + 비친 매입등·하늘 ----
  const curtain = keep(rep(tex(256, 256, (g, W, H) => {
    const grd = g.createLinearGradient(0, 0, W * 0.3, H)
    grd.addColorStop(0, P.curtainGlassLight); grd.addColorStop(0.45, P.curtainGlass); grd.addColorStop(1, P.curtainGlass)
    g.fillStyle = grd
    g.fillRect(0, 0, W, H)
    const r = rng(83)
    g.fillStyle = 'rgba(255,243,214,.85)'
    for (let i = 0; i < 6; i++) {
      g.beginPath()
      g.ellipse(r() * W, r() * H, 5, 2.5, 0, 0, Math.PI * 2)
      g.fill()
    }
    g.fillStyle = 'rgba(255,255,255,.06)'
    g.beginPath(); g.moveTo(W * 0.1, 0); g.lineTo(W * 0.35, 0); g.lineTo(W * 0.05, H); g.lineTo(0, H); g.closePath(); g.fill()
    g.fillStyle = P.dark
    for (const p of [0, W / 2]) { g.fillRect(p, 0, 4, H); g.fillRect(0, p, W, 4) }
  })))

  // ---- 화강암 판석 (f9): 베이지 회색 반점 + 줄눈 ----
  const granite = keep(rep(tex(256, 128, (g, W, H) => {
    g.fillStyle = P.graniteLight
    g.fillRect(0, 0, W, H)
    speckle(g, W, H, 4000, 89)
    g.fillStyle = 'rgba(90,80,70,.45)'
    g.fillRect(0, 0, W, 2)
    g.fillRect(0, 0, 2, H)
  })))

  // ---- 신간 포스터 4종 (f10·f11): 크림 바탕 + 색 띠 + 책 표지 + 글줄 ----
  const posterCols = [
    [P.flyerYellow, P.flyerBlue], [P.flyerPink, P.dark], [P.flyerGreen, P.flyerOrange], [P.cream, P.maroon],
  ]
  const posters = posterCols.map(([band, book], k) => keep(tex(128, 184, (g, W, H) => {
    g.fillStyle = P.white
    g.fillRect(0, 0, W, H)
    g.fillStyle = band
    g.fillRect(0, 0, W, H * 0.36)
    g.fillStyle = 'rgba(90,74,60,.7)'
    g.fillRect(12, 14, W * 0.6, 7)
    g.fillRect(12, 28, W * 0.42, 5)
    // 책 표지 (조금 기울여 세운 책)
    g.save()
    g.translate(W * 0.55, H * 0.6)
    g.rotate(k % 2 ? -0.08 : 0.06)
    g.fillStyle = 'rgba(0,0,0,.18)'
    g.fillRect(-W * 0.2 + 4, -H * 0.17 + 4, W * 0.4, H * 0.34)
    g.fillStyle = book
    g.fillRect(-W * 0.2, -H * 0.17, W * 0.4, H * 0.34)
    g.fillStyle = 'rgba(255,255,255,.75)'
    g.fillRect(-W * 0.14, -H * 0.1, W * 0.28, 4)
    g.fillRect(-W * 0.14, -H * 0.05, W * 0.2, 3)
    g.restore()
    g.fillStyle = 'rgba(90,74,60,.55)'
    for (let y = H * 0.84; y < H - 8; y += 8) g.fillRect(12, y, W - 24, 3)
  })))

  // ---- 흰 아이스크림 냉장고 앞면 (f11): 사진 스티커 + 작은 이름표 ----
  const freezer = keep(tex(256, 128, (g, W, H) => {
    g.fillStyle = P.white
    g.fillRect(0, 0, W, H)
    const cols = [P.mapleOrange, P.flyerPink, P.espresso, P.flyerYellow]
    for (let i = 0; i < 4; i++) {
      g.fillStyle = cols[i]
      g.fillRect(28 + i * 52, 22, 40, 34)
      g.fillStyle = 'rgba(255,255,255,.6)'
      g.fillRect(32 + i * 52, 48, 30, 4)
    }
    g.fillStyle = P.cream
    g.fillRect(W - 76, H - 34, 60, 18)
    g.fillStyle = 'rgba(0,0,0,.12)'
    g.fillRect(0, H - 8, W, 8)
  }))

  // ---- 서점 안 (입구 너머, f10·f11): 검은 천장 스포트, 밝은 서가, 계산대 ----
  const peek = keep(tex(256, 320, (g, W, H) => {
    g.fillStyle = P.soffit
    g.fillRect(0, 0, W, H * 0.28)
    g.fillStyle = P.light
    for (let i = 0; i < 9; i++) {
      g.beginPath()
      g.arc(20 + (i % 5) * 54 + (i > 4 ? 26 : 0), 22 + (i > 4 ? 34 : 0), 5, 0, Math.PI * 2)
      g.fill()
    }
    const wall = g.createLinearGradient(0, H * 0.28, 0, H * 0.7)
    wall.addColorStop(0, P.cream); wall.addColorStop(1, P.stone)
    g.fillStyle = wall
    g.fillRect(0, H * 0.28, W, H * 0.42)
    // 서가
    const books = [P.flyerBlue, P.maroon, P.flyerYellow, P.flyerGreen, P.dark, P.flyerPink, P.cream, P.tvTeal]
    const r = rng(97)
    for (const [x0, x1] of [[10, 110], [150, 246]]) {
      g.fillStyle = P.soffit
      g.fillRect(x0, H * 0.3, x1 - x0, H * 0.4)
      for (let sy = H * 0.32; sy < H * 0.66; sy += 22)
        for (let x = x0 + 4; x < x1 - 6; x += 5 + r() * 4) {
          g.fillStyle = books[Math.floor(r() * books.length)]
          g.fillRect(x, sy + r() * 3, 4, 17)
        }
    }
    // 바닥 + 가운데 짙은 진열대
    g.fillStyle = P.stone
    g.fillRect(0, H * 0.7, W, H * 0.3)
    g.fillStyle = P.dark
    g.fillRect(W * 0.34, H * 0.58, W * 0.34, H * 0.2)
    g.fillStyle = P.wood
    g.fillRect(W * 0.34, H * 0.56, W * 0.34, 8)
    g.fillStyle = 'rgba(255,243,214,.25)'
    g.fillRect(0, 0, W, H)
  }))

  // ---- B1 로비 유리 양문 (f9): 청동 테 유리 두 짝, 안쪽 따뜻한 빛과 내려가는 계단 ----
  const glassDoor = keep(tex(256, 288, (g, W, H) => {
    const grd = g.createLinearGradient(0, 0, 0, H)
    grd.addColorStop(0, P.curtainGlassLight); grd.addColorStop(0.5, P.light); grd.addColorStop(1, P.concrete)
    g.fillStyle = grd
    g.fillRect(0, 0, W, H)
    g.fillStyle = 'rgba(90,74,60,.35)'
    for (let k = 0; k < 6; k++) g.fillRect(W * 0.2, H * 0.62 + k * 16, W * 0.6, 3) // 계단 코
    g.fillStyle = 'rgba(255,255,255,.18)'
    g.beginPath(); g.moveTo(W * 0.1, 0); g.lineTo(W * 0.3, 0); g.lineTo(W * 0.12, H); g.lineTo(0, H); g.closePath(); g.fill()
    g.fillStyle = P.bronze
    g.fillRect(0, 0, W, 10); g.fillRect(0, H - 12, W, 12)
    g.fillRect(0, 0, 10, H); g.fillRect(W - 10, 0, 10, H); g.fillRect(W / 2 - 5, 0, 10, H)
  }))

  // ---- 낮 하늘 (하늘 돔): 위 파랑 → 지평선 옅은 빛 ----
  const sky = keep(tex(16, 256, (g, W, H) => {
    const grd = g.createLinearGradient(0, 0, 0, H)
    grd.addColorStop(0, P.daySky); grd.addColorStop(0.42, P.daySky); grd.addColorStop(0.5, P.daySkyLow); grd.addColorStop(1, P.daySkyLow)
    g.fillStyle = grd
    g.fillRect(0, 0, W, H)
  }))

  // ---- 주택 벽 (벽돌 / 크림): 4m 한 장에 창 2개 ----
  const houseWall = (base: string, seed: number, bricks: boolean) => keep(rep(tex(256, 256, (g, W, H) => {
    g.fillStyle = base
    g.fillRect(0, 0, W, H)
    if (bricks) {
      g.fillStyle = 'rgba(60,36,28,.35)'
      for (let y = 0; y < H; y += 8) {
        g.fillRect(0, y, W, 1)
        for (let x = (y / 8) % 2 ? 0 : 10; x < W; x += 20) g.fillRect(x, y, 1, 8)
      }
    }
    speckle(g, W, H, 1500, seed)
    for (const x of [40, 150]) {
      g.fillStyle = P.cream
      g.fillRect(x - 4, 72, 72, 92)
      g.fillStyle = P.curtainGlass
      g.fillRect(x, 76, 64, 84)
      g.fillStyle = 'rgba(255,255,255,.2)'
      g.fillRect(x, 76, 64, 30)
      g.fillStyle = P.cream
      g.fillRect(x + 30, 76, 4, 84)
    }
  })))
  const brick = houseWall(P.brick, 101, true)
  const creamWall = houseWall(P.stone, 103, false)

  // ---- 관리소 앞면 (f12): 노란 벽 + 큰 창 ----
  const booth = keep(tex(256, 256, (g, W, H) => {
    g.fillStyle = P.boothYellow
    g.fillRect(0, 0, W, H)
    g.fillStyle = P.white
    g.fillRect(20, 50, W - 40, 110)
    g.fillStyle = P.curtainGlass
    g.fillRect(28, 58, W - 56, 94)
    g.fillStyle = 'rgba(255,255,255,.22)'
    g.fillRect(28, 58, W - 56, 36)
    g.fillStyle = P.dark
    g.fillRect(0, 0, W, 18)
  }))

  // ---- 택배 상자: 골판지 + 테이프 ----
  const cardboard = keep(tex(128, 128, (g, W, H) => {
    g.fillStyle = P.cardboard
    g.fillRect(0, 0, W, H)
    speckle(g, W, H, 400, 107)
    g.fillStyle = 'rgba(255,243,214,.55)'
    g.fillRect(W / 2 - 9, 0, 18, H)
    g.fillStyle = 'rgba(90,74,60,.55)'
    g.fillRect(14, H - 34, 40, 6)
    g.fillRect(14, H - 24, 28, 5)
  }))

  const sign: PlazaTextures['sign'] = (text, o = {}) => {
    const w = o.w ?? 512, h = o.h ?? 128
    return keep(textTex(w, h, (g, W, H) => {
      g.fillStyle = o.bg ?? P.dark
      g.fillRect(0, 0, W, H)
      g.fillStyle = o.fg ?? P.light
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      fitText(g, text, W - 40, o.weight ?? 700, Math.floor(H * 0.55), SANS)
      g.fillText(text, W / 2, H / 2 + 3)
    }, `${o.weight ?? 700} 60px ${SANS}`))
  }

  return {
    carpet, deck, fan, slat, curtain, granite, posters, freezer, peek, glassDoor, sky, brick, creamWall, booth, cardboard, sign,
    dispose: () => {
      disposed = true
      made.forEach((t) => t.dispose())
    },
  }
}
