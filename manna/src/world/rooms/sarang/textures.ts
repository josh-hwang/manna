/**
 * 사랑홀 캔버스 텍스처 — 레퍼런스 makeTextures · makeScreen/drawScreens · 시계 이식.
 * 크기·반복 수치는 레퍼런스 그대로. 2차 Task 7: 벽·바닥 색만 "따뜻한 원목 & 크림"(palette.ts) 쪽으로 살짝 데움.
 */
import * as THREE from 'three'
import { canvasTex as tex } from '../tex'

export const SANS = "'Noto Sans KR',sans-serif"
export const SERIF = "'Gowun Batang',serif"
const rnd = (a: number, b: number) => a + Math.random() * (b - a)
const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)]

export const VERSES: [string, string][] = [
  ['말씀하시되 나를 따라오너라 내가 너희로 사람을 낚는 어부가 되게 하리라', '마태복음 4:19'],
  ['이에 예수께서 제자들에게 이르시되 누구든지 나를 따라 오려거든 자기를 부인하고 자기 십자가를 지고 나를 좇을 것이니라', '마태복음 16:24'],
  ['내 양은 내 음성을 들으며 나는 저희를 알며 저희는 나를 따르느니라', '요한복음 10:27'],
  ['여호와는 나의 목자시니 내가 부족함이 없으리로다', '시편 23:1'],
  ['호흡이 있는 자마다 여호와를 찬양할지어다 할렐루야', '시편 150:6'],
  ['하나님은 영이시니 예배하는 자가 신령과 진정으로 예배할지니라', '요한복음 4:24'],
  ['항상 기뻐하라 쉬지 말고 기도하라 범사에 감사하라', '데살로니가전서 5:16-18'],
  ['예수께서 가라사대 내가 곧 길이요 진리요 생명이니', '요한복음 14:6'],
]
/** 스크린용 2줄 문구 */
export const SCREEN: [string, string][] = [
  ['나를 따라오너라', '마태복음 4:19'], ['호흡이 있는 자마다', '여호와를 찬양할지어다'], ['신령과 진정으로', '예배할지니라'],
  ['내 양은 내 음성을 들으며', '저희는 나를 따르느니라'], ['여호와는 나의 목자시니', '내가 부족함이 없으리로다'], ['내가 곧 길이요', '진리요 생명이니'],
]

export interface SarangTextures {
  facet(cols: number, warm: boolean): THREE.CanvasTexture
  stone: THREE.CanvasTexture
  lavender: THREE.CanvasTexture
  carpet: THREE.CanvasTexture
  stageWood: THREE.CanvasTexture
  lightWood: THREE.CanvasTexture
  lattice: THREE.CanvasTexture
  panels: THREE.CanvasTexture
  banner: THREE.CanvasTexture
  ceil: THREE.CanvasTexture
}

function drawBanner(g: CanvasRenderingContext2D, W: number, H: number) {
  g.fillStyle = '#f3eceb'; g.fillRect(0, 0, W, H)
  g.fillStyle = '#c44b6d'; g.font = `700 118px ${SANS}`; g.textBaseline = 'middle'; g.fillText('나를 따르라', 150, H / 2 - 8)
  g.fillStyle = '#75686d'; g.font = `500 22px ${SANS}`
  g.fillText('FOLLOW ME · 마태복음 4:19', 156, H - 38); g.fillText('사랑홀 예배', 980, H / 2 - 30); g.fillText('함께 걷는 믿음의 길', 980, H / 2 + 4)
  g.strokeStyle = '#d47490'; g.lineWidth = 2.5; g.beginPath()
  g.moveTo(1300, 20); g.lineTo(1560, 240); g.moveTo(1420, 10); g.lineTo(1290, 250); g.moveTo(1250, 130); g.lineTo(1590, 90); g.stroke()
}

/** 레퍼런스 makeTextures() */
export function makeTextures(): SarangTextures {
  // 주름진(파셋) 베이지 벽
  const facet = (cols: number, warm: boolean) => tex(1024, 512, (g, W, H) => {
    const cw = W / cols
    for (let i = 0; i < cols; i++) {
      const x = i * cw
      const a = ['#e9dcc4', '#dccbb0', '#efe4cf', '#d2bfa2'][i % 3], b = ['#cdb896', '#e4d5bb', '#c7b08c'][i % 3]
      g.fillStyle = a; g.fillRect(x, 0, cw, H)
      g.fillStyle = b; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + cw, H * 0.35); g.lineTo(x + cw, H); g.lineTo(x + cw * 0.55, H); g.closePath(); g.fill()
      g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.moveTo(x, H * 0.1); g.lineTo(x + cw * 0.5, 0); g.lineTo(x + cw * 0.15, H * 0.6); g.closePath(); g.fill()
      g.fillStyle = 'rgba(90,70,40,.25)'; g.fillRect(x + cw - 2, 0, 2, H)
    }
    if (warm) {
      const gr = g.createLinearGradient(0, H, 0, H * 0.45)
      gr.addColorStop(0, 'rgba(255,190,90,.45)'); gr.addColorStop(1, 'rgba(255,190,90,0)')
      g.fillStyle = gr; g.fillRect(0, 0, W, H)
    }
  })
  const stone = tex(512, 256, (g, W, H) => {
    g.fillStyle = '#dccdb2'; g.fillRect(0, 0, W, H)
    for (let i = 0; i < 600; i++) { g.fillStyle = `rgba(${pick(['120,100,70', '255,250,240', '160,140,110'])},.12)`; g.fillRect(rnd(0, W), rnd(0, H), rnd(2, 8), rnd(1, 3)) }
    g.strokeStyle = 'rgba(120,100,70,.35)'; g.lineWidth = 2
    for (let x = 0; x <= W; x += 128) { g.strokeRect(x, 0, 128, H / 2); g.strokeRect(x, H / 2, 128, H / 2) }
  }, [6, 2])
  const lavender = tex(512, 256, (g, W, H) => {
    g.fillStyle = '#c3ae98'; g.fillRect(0, 0, W, H)
    for (let x = 0; x < W; x += 64) {
      const gr = g.createLinearGradient(x, 0, x + 64, 0); gr.addColorStop(0, '#cbb7a0'); gr.addColorStop(1, '#b39d86')
      g.fillStyle = gr; g.fillRect(x, 0, 62, H); g.fillStyle = '#8f7a64'; g.fillRect(x + 62, 0, 2, H)
    }
  }, [8, 1])
  const carpet = tex(256, 256, (g, W, H) => {
    g.fillStyle = '#604837'; g.fillRect(0, 0, W, H)
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${pick(['84,62,46', '116,94,72', '72,56,42'])},.5)`; g.fillRect(rnd(0, W), rnd(0, H), 2, 2) }
  }, [24, 24])
  const stageWood = tex(512, 256, (g, W, H) => {
    for (let y = 0; y < H; y += 32) {
      g.fillStyle = pick(['#cfae80', '#d8b98c', '#c9a676', '#ddc095']); g.fillRect(0, y, W, 31)
      g.fillStyle = 'rgba(90,60,30,.25)'; g.fillRect(0, y + 31, W, 1)
      for (let x = rnd(0, 200); x < W; x += rnd(150, 300)) g.fillRect(x, y, 1, 31)
    }
  }, [10, 4])
  const lightWood = tex(256, 256, (g, W, H) => {
    for (let x = 0; x < W; x += 32) { g.fillStyle = pick(['#d6b88d', '#dcc099', '#cfae80']); g.fillRect(x, 0, 31, H); g.fillStyle = 'rgba(90,60,30,.2)'; g.fillRect(x + 31, 0, 1, H) }
  }, [8, 1])
  const lattice = tex(256, 512, (g, W, H) => {
    g.fillStyle = '#4a3520'; g.fillRect(0, 0, W, H); g.strokeStyle = '#c9a65a'; g.lineWidth = 3
    for (let i = -H; i < W + H; i += 26) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i + H * 0.5, H); g.stroke()
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i - H * 0.5, H); g.stroke()
    }
    g.strokeStyle = '#d8b86a'; g.lineWidth = 8; g.strokeRect(4, 4, W - 8, H - 8)
  }, [1, 1])
  const panels = tex(1024, 256, (g, _W, H) => {
    for (let i = 0; i < 8; i++) {
      const x = i * 128
      g.fillStyle = '#ebe4d8'; g.fillRect(x, 0, 126, H)
      for (let k = 0; k < 40; k++) {
        g.fillStyle = `rgba(${pick(['200,170,190', '170,190,215', '220,200,160', '190,175,210', '160,190,170'])},.35)`
        g.beginPath(); g.arc(x + rnd(0, 126), rnd(H * 0.15, H), rnd(6, 22), 0, 7); g.fill()
      }
      g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(x + 126, 0, 2, H)
    }
  })
  const banner = tex(1600, 260, drawBanner)
  // 웹폰트가 늦게 오면 배너를 한 번 다시 그린다 (레퍼런스는 폰트 로드 후 build)
  document.fonts?.load(`700 118px ${SANS}`).then(() => {
    const c = banner.image as HTMLCanvasElement
    drawBanner(c.getContext('2d')!, c.width, c.height)
    banner.needsUpdate = true
  }).catch(() => {})
  const ceil = tex(256, 256, (g, W, H) => { g.fillStyle = '#f3e9d8'; g.fillRect(0, 0, W, H) }, [1, 1])
  return { facet, stone, lavender, carpet, stageWood, lightWood, lattice, panels, banner, ceil }
}

// ---------- LED 스크린 ----------
export interface Screen { c: HTMLCanvasElement; t: THREE.CanvasTexture; w: number; h: number }

/** 레퍼런스 makeScreen()의 캔버스 부분: 폭 640, 높이는 비율대로 */
export function screenCanvas(w: number, h: number): Screen {
  const c = document.createElement('canvas')
  c.width = 640
  c.height = Math.round((640 * h) / w)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return { c, t, w, h }
}

/** 반짝이는 네모 9개 (레퍼런스 SQ) */
export function makeSquares() {
  const SQ: { x: number; y: number; s: number; c: string; p: number }[] = []
  for (let i = 0; i < 9; i++)
    SQ.push({ x: Math.random(), y: Math.random(), s: rnd(0.06, 0.13), c: pick(['#3ad1ff', '#ff4fa3', '#f6e27a', '#ffffff', '#4a7dff']), p: rnd(0, 6) })
  return SQ
}

/** 레퍼런스 drawScreens(t): 6초마다 다음 구절 */
/** LED 스크린 다시 그리는 간격(초) — 최대 2Hz */
export const SCREEN_REDRAW_S = 0.5

/** 예배 영상 iframe이 스크린 0(SCREEN_ANCHOR)을 덮고 있으면 0번은 그리지 않는다 */
export function screensToDraw<T>(screens: T[], videoCoversFirst: boolean): T[] {
  return videoCoversFirst ? screens.slice(1) : screens
}

export function drawScreens(screens: Screen[], SQ: ReturnType<typeof makeSquares>, t: number) {
  const line = SCREEN[Math.floor(t / 6) % SCREEN.length]
  for (const s of screens) {
    const g = s.c.getContext('2d')!, W = s.c.width, H = s.c.height
    g.fillStyle = '#050608'; g.fillRect(0, 0, W, H)
    g.lineWidth = 5
    for (const q of SQ) {
      g.strokeStyle = q.c; g.globalAlpha = 0.55 + 0.45 * Math.sin(t * 1.2 + q.p)
      const sz = q.s * W
      g.strokeRect(q.x * (W - sz), q.y * (H - sz), sz, sz)
    }
    g.globalAlpha = 1; g.fillStyle = '#fff'; g.font = `700 ${Math.round(H * 0.12)}px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.shadowColor = '#000'; g.shadowBlur = 10
    g.fillText(line[0], W / 2, H * 0.43); g.fillText(line[1], W / 2, H * 0.6)
    g.shadowBlur = 0
    s.t.needsUpdate = true
  }
}

// ---------- 빨간 디지털 시계 ----------
export function clockCanvas() {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 64
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return { c, t }
}

/** 한국 시간 12시간제 h:mm:ss (레퍼런스 loop()의 clkT 부분) */
export function clockText(now: number): string {
  const n = new Date(now + 9 * 36e5)
  const h = n.getUTCHours() % 12 || 12
  return `${h}:${String(n.getUTCMinutes()).padStart(2, '0')}:${String(n.getUTCSeconds()).padStart(2, '0')}`
}

export function drawClock(clock: { c: HTMLCanvasElement; t: THREE.CanvasTexture }, now: number) {
  const g = clock.c.getContext('2d')!
  g.fillStyle = '#120404'; g.fillRect(0, 0, 256, 64)
  g.fillStyle = '#ff2a1f'; g.shadowColor = '#ff2a1f'; g.shadowBlur = 8
  g.font = `700 44px 'Courier New',monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.fillText(clockText(now), 128, 34)
  g.shadowBlur = 0
  clock.t.needsUpdate = true
}
