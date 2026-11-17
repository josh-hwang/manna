/**
 * 2차 톤 팔레트 — "따뜻한 원목 & 크림" (spec Global Constraints).
 * 새 공간(로비·원형커피숍)의 색은 여기서만 가져온다. 앞의 여섯 값은 spec 고정.
 */
export const PALETTE = {
  cream: '#f6efe2',
  stone: '#ddd5c8',
  woodLight: '#d9bd92',
  wood: '#c29a64',
  dark: '#5a4a3c',
  light: '#fff3d6',
  // ---- 보조 (spec 톤 안에서 고른 값) ----
  /** 나무 판넬 짙은 결·문틀 */
  woodDeep: '#9a7246',
  /** 나무 양문 */
  door: '#b98b4e',
  /** 금색 장식·손잡이·차단봉 */
  gold: '#c9a24a',
  goldLight: '#f3d892',
  /** 바닥 둥근 무늬 띠 */
  ring: '#7a4e34',
  /** 기둥 받침 화강암 */
  granite: '#6e665e',
  /** 안내 테이블 */
  white: '#fbf8f2',
  /** 크림 라운지 의자 */
  chair: '#efe1b8',
  /** 커튼월 유리·창틀 */
  glass: '#cfe0ea',
  sky: '#e9f1f4',
  mullion: '#8a6f4e',
  /** 차단봉 빨간 줄 */
  rope: '#b3262d',
  /** TV 화면 바탕 */
  screen: '#2c3b5e',
  /** 따뜻한 아이보리 조명 */
  lamp: '#ffe2b0',
  /** 반구광 땅 쪽 */
  ground: '#6b5a48',
} as const

/** three 재질용 숫자 색 */
export const hex = (c: string) => parseInt(c.slice(1), 16)
