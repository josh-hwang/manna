import * as THREE from 'three'

/** 레퍼런스 tex(): 캔버스에 그려서 sRGB CanvasTexture로 (반복 옵션) */
export function canvasTex(
  w: number,
  h: number,
  draw: (g: CanvasRenderingContext2D, W: number, H: number) => void,
  rep?: [number, number],
): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d')!, w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  if (rep) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(rep[0], rep[1])
  }
  return t
}

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]

/** 레퍼런스 T.lightWood 계열 마루 */
export function woodFloor(colors: string[], rep: [number, number]) {
  return canvasTex(256, 256, (g, W, H) => {
    for (let x = 0; x < W; x += 32) {
      g.fillStyle = pick(colors)
      g.fillRect(x, 0, 31, H)
      g.fillStyle = 'rgba(90,60,30,.2)'
      g.fillRect(x + 31, 0, 1, H)
      for (let y = Math.random() * 120; y < H; y += 90 + Math.random() * 120) g.fillRect(x, y, 31, 1)
    }
  }, rep)
}

/** 문 위 표지판 */
export function signTex(text: string, bg = '#2a1f1a', fg = '#ffd27a') {
  const draw = (g: CanvasRenderingContext2D, W: number, H: number) => {
    g.fillStyle = bg
    g.fillRect(0, 0, W, H)
    g.fillStyle = fg
    g.font = `700 60px 'Gowun Batang', serif`
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(text, W / 2, H / 2 + 4)
  }
  const t = canvasTex(512, 128, draw)
  // 웹폰트가 늦게 오면 한 번 다시 그린다
  document.fonts?.load(`700 60px 'Gowun Batang'`).then(() => {
    const c = t.image as HTMLCanvasElement
    draw(c.getContext('2d')!, c.width, c.height)
    t.needsUpdate = true
  }).catch(() => {})
  return t
}
