// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { buildHpStair } from './build'

describe('화평홀 옆 계단 안내판 텍스트 영역 검증', () => {
  it('모든 안내판 글자가 캔버스 가로 영역(90% 이내) 안에 맞게 축소된다', () => {
    const overflows: string[] = []
    const origGetContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement) {
      let font = '700 20px sans-serif'
      const sizeOf = () => Number(font.match(/(\d+(?:\.\d+)?)px/)?.[1] ?? 20)
      const widthOf = (txt: string) => txt.length * sizeOf() * 0.85
      return new Proxy(
        {
          set font(v: string) {
            font = v
          },
          get font() {
            return font
          },
          measureText: (txt: string) => ({ width: widthOf(txt) }),
          fillText: (txt: string, _x: number, _y: number, maxW?: number) => {
            const w = widthOf(txt)
            const limit = Math.min(this.width * 0.9, maxW ?? this.width)
            if (w > limit + 1) overflows.push(`${txt} (${w.toFixed(1)} > ${limit.toFixed(1)})`)
          },
        } as Record<string, unknown>,
        {
          // 그 밖의 그리기 함수는 아무것도 안 한다 (그라디언트 · 패턴은 빈 물건을 돌려준다 — 로비 재질 텍스처가 쓴다)
          get: (t, k) => (k in t ? Reflect.get(t, k) : () => ({ addColorStop: () => {} })),
          set: (t, k, v) => Reflect.set(t, k, v),
        },
      ) as never
    }
    try {
      const s = buildHpStair()
      expect(overflows).toEqual([])
      s.dispose()
    } finally {
      HTMLCanvasElement.prototype.getContext = origGetContext
    }
  })
})
