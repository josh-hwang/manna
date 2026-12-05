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

/**
 * 글씨가 maxW 보다 넓으면 글꼴 크기를 그만큼 줄여 판 안에 들어가게 그린다 (사용자 요청: 안내판 글자가 판 밖으로 잘림).
 * 좁으면 그대로 그린다. 그린 뒤 글꼴은 원래대로 돌려 둔다.
 */
export function fillTextFit(g: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number) {
  const w = g.measureText(text).width
  if (w <= maxW || maxW <= 0) {
    g.fillText(text, x, y)
    return
  }
  const prev = g.font
  g.font = prev.replace(/(\d+(?:\.\d+)?)px/, (_, n: string) => `${((Number(n) * maxW) / w).toFixed(2)}px`)
  // 글꼴 크기를 바꿀 수 없는 형식이면 가로로 눌러서라도 맞춘다
  g.fillText(text, x, y, maxW)
  g.font = prev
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
    fillTextFit(g, text, W / 2, H / 2 + 4, W * 0.92)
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
