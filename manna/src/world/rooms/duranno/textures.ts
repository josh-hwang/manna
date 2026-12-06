/**
 * 두란노 서점 캔버스 텍스처 — 시안 makeTextures()·label()·계단 챌판·포스터 그대로 (색은 PALETTE).
 * 방마다 필요한 것만 처음 쓸 때 한 번 만들고, 방이 사라지면 dispose. 글씨는 웹폰트가 늦게 오면 한 번 다시 그린다(disposed 가드).
 * 시안의 Math.random 무늬는 시드 고정 난수로 (매번 같은 모양).
 */
import * as THREE from 'three'
import { PALETTE as P } from '../../palette'
import { rng } from '../lobby/textures'
import { SANS, SERIF } from '../sarang/textures'
import { fillTextFit, canvasTex as tex } from '../tex'

type Draw = (g: CanvasRenderingContext2D, W: number, H: number) => void

/** 시안 책등 색 (shelf spines) */
export const SPINE_COLORS = [P.bookCream, P.bookSand, P.bookSlate, P.bookBrick, P.bookWheat, P.bookSage, P.bookWhite, P.bookLilac,
  P.bookMustard, P.bookInk, P.bookTaupe, P.bookBlue]

export function makeDurannoTextures() {
  const made: THREE.Texture[] = []
  let disposed = false
  const keep = <T extends THREE.Texture>(t: T) => (made.push(t), t)
  const once = <T,>(f: () => T) => {
    let v: T | undefined
    return () => (v ??= f())
  }
  const rep = (t: THREE.CanvasTexture, r: [number, number]) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(r[0], r[1])
    return t
  }
  /** 글씨 텍스처: 폰트가 늦게 오면 다시 그린다 */
  const textTex = (w: number, h: number, draw: Draw, fonts: string[]) => {
    const t = keep(tex(w, h, draw))
    if (document.fonts) Promise.all(fonts.map((f) => document.fonts.load(f))).then(() => {
      if (disposed) return
      const c = t.image as HTMLCanvasElement
      const g = c.getContext('2d')
      if (!g) return
      g.clearRect(0, 0, c.width, c.height)
      draw(g, c.width, c.height)
      t.needsUpdate = true
    }).catch(() => {})
    return t
  }
  const pickOf = (r: () => number) => <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)]

  // ---------- 바닥 · 벽 무늬 ----------
  const floor1 = once(() => keep(rep(tex(256, 256, (g, w, h) => {
    g.fillStyle = P.drFloor
    g.fillRect(0, 0, w, h)
    const r = rng(11)
    for (let i = 0; i < 300; i++) {
      g.fillStyle = `rgba(${r() < 0.5 ? 255 : 120},${r() < 0.5 ? 255 : 120},120,.05)`
      g.fillRect(r() * w, r() * h, 3, 3)
    }
    g.strokeStyle = P.drFloorJoint
    g.lineWidth = 2
    g.strokeRect(0, 0, w, h)
  }), [11, 8])))
  const floor2 = once(() => keep(rep(tex(256, 256, (g, w, h) => {
    g.fillStyle = P.drCafeFloor
    g.fillRect(0, 0, w, h)
    g.strokeStyle = P.drCafeFloorJoint
    g.lineWidth = 2
    g.strokeRect(0, 0, w, h)
  }), [11, 9])))
  /** 2F 세미나실 바닥 (시안은 floor2 를 같이 쓴다 — 크기가 달라 반복만 따로) */
  const floor2Seminar = once(() => {
    const t = keep(floor2().clone())
    t.repeat.set(3.8, 2.5)
    t.needsUpdate = true
    return t
  })
  const slatDraw: Draw = (g, w, h) => {
    g.fillStyle = P.drSlat
    g.fillRect(0, 0, w, h)
    g.fillStyle = P.drSlatLine
    for (let y = 0; y < h; y += 21) g.fillRect(0, y, w, 3)
  }
  const slatLong = once(() => keep(rep(tex(256, 256, slatDraw), [8, 3])))
  const wood = once(() => keep(rep(tex(256, 256, (g, w, h) => {
    const c = [P.drWoodA, P.drWoodB, P.drWoodC]
    for (let x = 0; x < w; x += 16) {
      g.fillStyle = c[(x / 16) % 3]
      g.fillRect(x, 0, 12, h)
      g.fillStyle = P.drWoodGap
      g.fillRect(x + 12, 0, 4, h)
    }
  }), [2, 1])))

  // ---------- 진열 테이블 천 ----------
  const gingham = once(() => keep(rep(tex(128, 128, (g, w, h) => {
    g.fillStyle = P.drGingham
    g.fillRect(0, 0, w, h)
    g.fillStyle = 'rgba(40,70,150,.55)' // drGinghamBlue
    for (let i = 0; i < w; i += 16) {
      g.fillRect(i, 0, 8, h)
      g.fillRect(0, i, w, 8)
    }
  }), [4, 3])))
  const floral = once(() => keep(rep(tex(128, 128, (g, w, h) => {
    g.fillStyle = P.drFloral
    g.fillRect(0, 0, w, h)
    const r = rng(23), pick = pickOf(r)
    for (let i = 0; i < 40; i++) {
      g.fillStyle = pick([P.drFloralBlue, P.drFloralRose, P.drFloralSage, P.drFloralSlate])
      g.beginPath()
      g.arc(r() * w, r() * h, 3 + r() * 4, 0, 7)
      g.fill()
    }
  }), [3, 2])))
  const plainWhite = once(() => keep(tex(64, 64, (g) => {
    g.fillStyle = P.bookWhite
    g.fillRect(0, 0, 64, 64)
  })))
  const plainCloth = once(() => keep(tex(64, 64, (g) => {
    g.fillStyle = P.drCloth
    g.fillRect(0, 0, 64, 64)
  })))
  const greyCloth = once(() => keep(rep(tex(64, 64, (g) => {
    g.fillStyle = P.drClothGrey
    g.fillRect(0, 0, 64, 64)
    g.fillStyle = P.drClothGreyLine
    g.fillRect(0, 0, 64, 4)
  }), [4, 2])))

  // ---------- 카드 · 책등 · 굿즈벽 ----------
  const cards = once(() => keep(tex(512, 512, (g, w, h) => {
    g.fillStyle = P.drCloth
    g.fillRect(0, 0, w, h)
    const r = rng(37), pick = pickOf(r)
    for (let row = 0; row < 8; row++) for (let c = 0; c < 6; c++) {
      const x = 10 + c * 84, y = 8 + row * 63
      g.fillStyle = pick([P.bookWhite, P.cardPink, P.cardBlue, P.cardYellow, P.cardGreen, P.cardLilac])
      g.fillRect(x, y, 70, 52)
      g.fillStyle = pick([P.cardRed, P.cardCobalt, P.cardGold, P.cardLeaf, P.cardViolet])
      g.fillRect(x + 10, y + 12, 15 + r() * 30, 8 + r() * 18)
      g.fillStyle = P.drSlatLine
      g.fillRect(x, y + 50, 70, 2)
    }
  })))
  const spineCache = new Map<string, THREE.CanvasTexture>()
  const spines = (rows: number, dark: boolean) => {
    const k = `${rows}${dark}`
    let t = spineCache.get(k)
    if (!t) spineCache.set(k, (t = keep(tex(512, 512, (g, w, h) => {
      g.fillStyle = dark ? P.drShelfDark : P.drShelfPaper
      g.fillRect(0, 0, w, h)
      const rh = h / rows
      const r = rng(rows * 7 + (dark ? 1 : 2)), pick = pickOf(r)
      for (let row = 0; row < rows; row++) {
        let x = 6
        while (x < w - 8) {
          const bw = 7 + r() * 13, bh = rh * (0.6 + r() * 0.3)
          g.fillStyle = pick(SPINE_COLORS)
          g.fillRect(x, row * rh + rh - bh - 7, bw, bh)
          g.fillStyle = 'rgba(0,0,0,.15)'
          g.fillRect(x + bw - 1, row * rh + rh - bh - 7, 1, bh)
          x += bw + 1
        }
        g.fillStyle = dark ? P.drShelfLip : P.drShelfLipLight
        g.fillRect(0, row * rh + rh - 7, w, 7)
      }
    }))))
    return t
  }
  const goodsWall = once(() => keep(tex(1024, 512, (g, w, h) => {
    g.fillStyle = P.drGoods
    g.fillRect(0, 0, w, h)
    g.fillStyle = P.drGoodsLine
    for (let y = 0; y < h; y += 14) g.fillRect(0, y, w, 2)
    const r = rng(53), pick = pickOf(r)
    // 액자들
    for (let i = 0; i < 14; i++) {
      const x = 20 + (i % 7) * 140, y = 20 + Math.floor(i / 7) * 120, fw = 70 + r() * 40, fh = 80 + r() * 25
      g.fillStyle = P.bookWhite
      g.fillRect(x, y, fw, fh)
      g.strokeStyle = P.drFrame
      g.lineWidth = 5
      g.strokeRect(x, y, fw, fh)
      g.fillStyle = pick([P.artSage, P.artSand, P.artSky, P.artCream, P.artMoss])
      g.fillRect(x + 12, y + 12, fw - 24, fh * 0.5)
      g.fillStyle = P.drDownRing
      for (let k = 0; k < 3; k++) g.fillRect(x + 14, y + fh * 0.68 + k * 8, fw - 28, 2)
    }
    // 키링
    for (let i = 0; i < 60; i++) {
      const x = 30 + (i % 20) * 48, y = 300 + Math.floor(i / 20) * 50
      g.fillStyle = P.drBarnRail
      g.fillRect(x + 10, y - 12, 2, 14)
      g.fillStyle = pick([P.flyerYellow, P.cardRed, P.flyerGreen, P.flyerBlue, P.flyerPurple, P.bookWhite, P.flyerOrange, P.drFan])
      g.beginPath()
      g.arc(x + 11, y + 8, 10, 0, 7)
      g.fill()
    }
    g.fillStyle = P.drGoodsLine
    g.fillRect(0, 455, w, 57)
    for (let i = 0; i < 40; i++) {
      g.fillStyle = pick([P.bookWhite, P.drPeach, P.clockMint])
      g.fillRect(10 + i * 25, 462, 20, 40)
    }
  })))
  const counterFront = once(() => keep(tex(512, 128, (g, w, h) => {
    g.fillStyle = P.drCounter
    g.fillRect(0, 0, w, h)
    g.fillStyle = 'rgba(90,60,30,.15)'
    for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 2, h)
    g.fillStyle = P.drPurple
    g.fillRect(40, 14, 70, 100)
    g.fillStyle = P.bookWhite
    g.fillRect(48, 24, 54, 6)
    g.fillRect(48, 36, 40, 4)
    g.fillStyle = P.drLemon
    g.fillRect(150, 18, 60, 86)
    g.fillStyle = P.drLeaf
    g.beginPath()
    g.arc(180, 60, 18, 0, 7)
    g.fill()
    g.fillStyle = P.drPurple
    g.fillRect(260, 14, 70, 100)
    g.fillStyle = P.drLemon
    g.fillRect(360, 20, 58, 80)
    g.fillStyle = P.bookWhite
    g.fillRect(440, 16, 52, 90)
  })))

  // ---------- 글씨 ----------
  /** 시안 label(): 바탕색 판에 가운데 글씨 (고해상도 + 박스 안에 맞게 크기 자동 축소) */
  const label = (txt: string, w: number, h: number, bg: string, fg: string, px: number, weight = 700, font = SANS) =>
    textTex(Math.round(w * 240), Math.round(h * 240), (g, W, H) => {
      g.fillStyle = bg
      g.fillRect(0, 0, W, H)
      g.fillStyle = fg
      let size = Math.round(Math.min(px * 3, H * 0.72))
      g.font = `${weight} ${size}px ${font}`
      if (txt) {
        while (size > 16 && g.measureText(txt).width > W * 0.88) {
          size -= 2
          g.font = `${weight} ${size}px ${font}`
        }
      }
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      fillTextFit(g, txt, W / 2, H / 2 + 2, W * 0.9)
    }, [`${weight} ${px * 3}px ${font}`])
  const fascia = once(() => textTex(1024, 140, (g, w, h) => {
    g.fillStyle = P.drFascia
    g.fillRect(0, 0, w, h)
    g.fillStyle = P.bookWhite
    g.font = `900 86px ${SANS}`
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText('duranno', w / 2, h / 2 + 4)
  }, [`900 86px ${SANS}`]))
  /** 계단 챌판 (검정 바탕에 문구 / '#' 은 "계단에서 뛰지마세요" 스티커) */
  const riser = (txt: string) => textTex(680, 100, (g, W, H) => {
    g.fillStyle = P.drRiser
    g.fillRect(0, 0, W, H)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    if (txt === '#') {
      g.fillStyle = P.drSticker
      g.fillRect(W / 2 - 110, H / 2 - 17, 220, 34)
      g.fillStyle = P.bookWhite
      g.font = `700 18px ${SANS}`
      g.fillText('⊘ 계단에서 뛰지마세요', W / 2, H / 2 + 1)
      return
    }
    const en = /^[A-Z ]+$/.test(txt)
    g.fillStyle = en ? P.drRiserEn : P.drRiserKo
    g.font = `${en ? 900 : 700} ${en ? 50 : 38}px ${SANS}`
    g.fillText(txt, W / 2, H / 2 + 3)
  }, [`900 50px ${SANS}`, `700 38px ${SANS}`])
  const cafePoster = once(() => textTex(1024, 256, (g, w, h) => {
    g.fillStyle = P.drPoster
    g.fillRect(0, 0, w, h)
    g.fillStyle = P.drRose
    g.font = 'italic 700 60px Georgia,serif'
    g.fillText('Americano', 60, 110)
    g.fillStyle = P.drCocoa
    g.font = '400 38px Georgia,serif'
    g.fillText('COFFEE & TEA & BREAD', 60, 175)
    g.fillStyle = 'rgba(180,140,100,.35)'
    for (let i = 0; i < 6; i++) {
      g.beginPath()
      g.arc(700 + i * 55, 90 + (i % 2) * 70, 40, 0, 7)
      g.fill()
    }
  }, []))

  // ---------- 2F ----------
  const MENU_ITEMS: [string, string[]][] = [
    ['Coffee', ['아메리카노', '카페라떼', '바닐라라떼', '카푸치노', '콜드브루', '아인슈페너']],
    ['Beverage', ['레몬에이드', '자몽에이드', '청포도에이드', '딸기스무디', '요거트스무디', '아이스티']],
    ['Non Coffee', ['밀크티', '초코라떼', '녹차라떼', '고구마라떼', '캐모마일', '페퍼민트']],
    ['Bakery', ['스콘', '휘낭시에', '마들렌', '크로플', '샌드위치', '쿠키']],
  ]
  const menu = once(() => MENU_ITEMS.map(([title, items], k) => textTex(256, 320, (g) => {
    g.fillStyle = P.drMenu
    g.fillRect(0, 0, 256, 320)
    g.fillStyle = P.drMenuInk
    g.font = `700 26px ${SERIF}`
    g.fillText(title, 16, 40)
    g.font = `400 17px ${SANS}`
    items.forEach((it, i) => {
      g.fillText(it, 16, 84 + i * 36)
      g.fillText((4 + ((i * 7 + k * 3) % 5) * 0.5).toFixed(1), 205, 84 + i * 36)
    })
  }, [`700 26px ${SERIF}`, `400 17px ${SANS}`])))
  const blinds = once(() => keep(tex(32, 64, (g) => {
    g.fillStyle = P.drBlind
    g.fillRect(0, 0, 32, 64)
    g.fillStyle = P.drBlindLine
    for (let y = 0; y < 64; y += 8) g.fillRect(0, y, 32, 3)
  })))
  const view = once(() => keep(tex(256, 64, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h)
    gr.addColorStop(0, P.drViewSky)
    gr.addColorStop(1, P.drViewLow)
    g.fillStyle = gr
    g.fillRect(0, 0, w, h)
    g.fillStyle = P.drViewTree
    for (let i = 0; i < 12; i++) g.fillRect(i * 22, h * 0.55, 18, h)
  })))
  const galleryTitle = once(() => textTex(480, 84, (g, W, H) => {
    g.fillStyle = P.drGallery
    g.fillRect(0, 0, W, H)
    g.fillStyle = P.drGalleryRed
    g.fillRect(14, 14, 10, 10)
    g.fillStyle = P.drInk
    g.font = `700 30px ${SERIF}`
    g.fillText('아트갤러리', 34, 34)
    g.font = `400 17px ${SANS}`
    g.fillText('말씀과 아트가 만나 명품으로 완성되다', 34, 66)
  }, [`700 30px ${SERIF}`, `400 17px ${SANS}`]))
  const CLOCK_WORDS = ['평안', '감사', '사랑', '소망', '기쁨', '은혜', '믿음', '온유', '인내', '축복']
  const CLOCK_BANDS = [[P.clockRose, P.clockTeal], [P.clockCream, P.clockGold], [P.clockSky, P.clockBlue], [P.clockSand, P.clockPink],
    [P.clockMint, P.clockGreen]]
  const clockFace = (k: number) => textTex(160, 160, (g, w) => {
    g.clearRect(0, 0, 160, 160)
    g.fillStyle = P.drClockFace
    g.beginPath()
    g.arc(80, 80, 78, 0, 7)
    g.fill()
    g.save()
    g.beginPath()
    g.arc(80, 80, 74, 0, 7)
    g.clip()
    const b = CLOCK_BANDS[k % 5]
    g.fillStyle = b[0]
    g.fillRect(0, k % 2 ? 96 : 0, w, 64)
    g.fillStyle = b[1]
    if (k % 3 === 0) {
      g.beginPath()
      g.moveTo(0, 130)
      g.quadraticCurveTo(80, 95, 160, 125)
      g.lineTo(160, 160)
      g.lineTo(0, 160)
      g.fill()
    }
    g.restore()
    g.fillStyle = P.drFan
    g.font = `400 13px ${SANS}`
    g.textAlign = 'center'
    for (let i = 1; i <= 12; i++) {
      const a = (i / 12) * Math.PI * 2
      g.fillText(String(i), 80 + Math.sin(a) * 62, 85 - Math.cos(a) * 62)
    }
    g.fillStyle = P.drRack
    g.font = `700 ${k % 4 === 1 ? 26 : 16}px ${SERIF}`
    g.fillText(CLOCK_WORDS[k], 80, k % 2 ? 62 : 112)
    g.strokeStyle = P.drInk
    g.lineWidth = 3
    g.beginPath()
    g.moveTo(80, 80)
    g.lineTo(80 + Math.sin(k) * 30, 80 - Math.cos(k) * 30)
    g.moveTo(80, 80)
    g.lineTo(80 + Math.sin(k * 2.3) * 48, 80 - Math.cos(k * 2.3) * 48)
    g.stroke()
  }, [`700 26px ${SERIF}`, `400 13px ${SANS}`])
  /** 세미나실 문 포스터 (1m = 200px) */
  const poster = (w: number, h: number, draw: Draw, fonts: string[]) => textTex(Math.round(w * 200), Math.round(h * 200), draw, fonts)
  const seminarPosters = once(() => {
    const r = rng(71), pick = pickOf(r)
    return {
      guide: poster(0.48, 0.46, (g, W, H) => {
        g.fillStyle = P.bookWhite
        g.fillRect(0, 0, W, H)
        g.fillStyle = P.drPeach
        g.fillRect(0, 0, W, 22)
        g.fillStyle = P.drFan
        g.font = `700 13px ${SANS}`
        fillTextFit(g, '세미나실 이용안내', 8, 40, W - 16)
        g.font = `400 8px ${SANS}`
        for (let i = 0; i < 4; i++) fillTextFit(g, '· 이용 시 안내데스크에 문의해 주세요', 8, 58 + i * 12, W - 16)
      }, [`700 13px ${SANS}`]),
      near: poster(0.36, 0.5, (g, W, H) => {
        g.fillStyle = P.bookWhite
        g.fillRect(0, 0, W, H)
        g.fillStyle = P.drInk
        g.font = `700 15px ${SANS}`
        ;['책을', '가까이', '예수님을', '가까이'].forEach((t, i) => g.fillText(t, 8, 22 + i * 18))
        g.font = `400 7px ${SANS}`
        g.fillText('두란노서원', 8, 94)
      }, [`700 15px ${SANS}`]),
      pay: poster(0.5, 0.42, (g, W, H) => {
        g.fillStyle = P.drPink
        g.fillRect(0, 0, W, H)
        g.fillStyle = P.drFan
        g.font = `400 8px ${SANS}`
        fillTextFit(g, '결제되지 않은 책은', 8, 18, W - 16)
        fillTextFit(g, '2층에서 읽으실 수 없습니다.', 8, 30, W - 16)
        g.font = `700 8px ${SANS}`
        fillTextFit(g, '결제 후 이용해 주시기 바랍니다.', 8, 42, W - 16)
        g.fillStyle = P.drPinkDeep
        g.fillRect(50, 52, 40, 26)
      }, [`700 8px ${SANS}`]),
      promo: poster(0.42, 0.62, (g, W, H) => {
        g.fillStyle = P.drPromoYellow
        g.fillRect(0, 0, W, H)
        g.fillStyle = P.drPromoBlue
        g.fillRect(6, 6, W - 12, 24)
        g.fillStyle = P.bookWhite
        g.font = `900 13px ${SANS}`
        fillTextFit(g, '전도왕 도전하기!', 10, 23, W - 20) // 파란 띠(6..W-6) 안
        g.fillStyle = P.drInk
        g.font = `700 11px ${SANS}`
        g.fillText('부모 전도 101', 16, 46)
        for (let i = 0; i < 8; i++) {
          g.fillStyle = pick([P.promoGreen, P.promoCoral, P.promoPaper, P.promoBlue, P.promoGold])
          g.fillRect(8 + (i % 4) * 19, 56 + Math.floor(i / 4) * 28, 15, 22)
        }
      }, [`900 13px ${SANS}`]),
    }
  })
  const leanSign = once(() => textTex(140, 64, (g, W, H) => {
    g.fillStyle = P.bookWhite
    g.fillRect(0, 0, W, H)
    g.strokeStyle = P.drFan
    g.strokeRect(2, 2, W - 4, H - 4)
    g.fillStyle = P.drInk
    g.font = `700 14px ${SANS}`
    g.textAlign = 'center'
    g.fillText('기대지 마세요', W / 2, 22)
    g.font = `400 9px ${SANS}`
    g.fillText("DON'T LEAN FORWARD", W / 2, 38)
    g.fillText('< 매립 주의 >', W / 2, 52)
  }, [`700 14px ${SANS}`]))
  const godIsLove = once(() => keep(tex(256, 160, (g, w, h) => {
    g.clearRect(0, 0, w, h)
    g.fillStyle = 'rgba(180,190,195,.9)' // drFrostInk
    g.font = 'italic 700 46px Georgia,serif'
    g.fillText('GOD', 20, 62)
    g.fillText('is LOVE', 40, 122)
  })))
  const mugShelf = once(() => keep(tex(512, 512, (g, w) => {
    g.fillStyle = P.drBlind
    g.fillRect(0, 0, w, 512)
    const r = rng(83), pick = pickOf(r)
    for (let row = 0; row < 5; row++) {
      g.fillStyle = P.drMugWood
      g.fillRect(0, row * 102 + 96, w, 6)
      for (let c = 0; c < 8; c++) {
        g.fillStyle = pick([P.bookWhite, P.drLavenderPale, P.drLavender, P.bookWhite, P.drLavenderMid])
        const bx = 8 + c * 63
        if (r() < 0.5) g.fillRect(bx, row * 102 + 40, 50, 56)
        else {
          g.beginPath()
          g.arc(bx + 25, row * 102 + 70, 22, 0, 7)
          g.fill()
        }
      }
    }
  })))
  const ivy = once(() => keep(tex(128, 256, (g, w, h) => {
    g.fillStyle = P.drCurtain
    g.fillRect(0, 0, w, h)
    const r = rng(97), pick = pickOf(r)
    for (let i = 0; i < 90; i++) {
      g.fillStyle = pick([P.ivyA, P.ivyB, P.ivyC])
      g.beginPath()
      g.ellipse(r() * w, r() * h * 0.8, 8, 4, r() * 3, 0, 7)
      g.fill()
    }
  })))
  /** 기도 벽 (시안: 기도 제목이 없을 때의 코르크 판 — 기능은 없으니 빈 메모지 몇 장만) */
  const prayerBoard = once(() => keep(tex(800, 400, (g, W, H) => {
    g.fillStyle = P.drCork
    g.fillRect(0, 0, W, H)
    const r = rng(101)
    g.fillStyle = P.drCorkDot
    for (let i = 0; i < 400; i++) g.fillRect(r() * W, r() * H, 3, 3)
    const cols = [P.noteYellow, P.notePink, P.noteBlue, P.noteGreen, P.notePurple]
    for (let i = 0; i < 7; i++) {
      const x = 24 + (i % 4) * 194, y = 22 + Math.floor(i / 4) * 124
      g.save()
      g.translate(x + 80, y + 55)
      g.rotate((((i * 37) % 11) - 5) / 80)
      g.fillStyle = cols[i % 5]
      g.shadowColor = 'rgba(0,0,0,.25)'
      g.shadowBlur = 8
      g.fillRect(-80, -52, 160, 108)
      g.restore()
    }
  })))

  return {
    floor1, floor2, floor2Seminar, slatLong, wood, gingham, floral, plainWhite, plainCloth, greyCloth, cards, spines, goodsWall,
    counterFront, label, fascia, riser, cafePoster, menu, blinds, view, galleryTitle, clockFace, seminarPosters, leanSign, godIsLove,
    mugShelf, ivy, prayerBoard,
    dispose() {
      disposed = true
      made.forEach((t) => t.dispose())
    },
  }
}

export type DurannoTextures = ReturnType<typeof makeDurannoTextures>
