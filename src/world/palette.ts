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
  /** 반구광 하늘 쪽 · 환경광 · 유리벽 낮빛 */
  hemiSky: '#fff1dc',
  ambient: '#ffe9cf',
  sun: '#fff4e2',
  /** TV 검은 테두리 */
  tvBezel: '#1c1a18',
  /** 차단봉·스탠드 스테인리스 */
  steel: '#b8b2a6',
  /** 안내 테이블 다리 */
  tableLeg: '#8d8780',
  /** 주보 종이 */
  paper: '#e8eef6',
  /** 회전문 청동 */
  bronze: '#6d5638',
  /** 세로 홈 기둥 홈 그늘 / 밝은 쪽 */
  fluteDark: '#8c6634',
  fluteMid: '#a37a3e',
  /** 금색 판넬 그라데이션 */
  goldWarm: '#e2c37a',
  /** 유리벽 밖 하늘 위/아래 */
  skyTop: '#dfeaf0',
  skyLow: '#d9e4e2',
  /** 전단 표지 색 */
  flyerPink: '#e57a8a',
  flyerBlue: '#5d9bd1',
  flyerYellow: '#f3c95a',
  flyerGreen: '#7cbf8a',
  flyerPurple: '#c98fd8',
  flyerOrange: '#f19a5b',
  /** TV 안내 화면 그라데이션 */
  tvBlue: '#3b5b8f',
  tvPurple: '#6a4a8c',
  tvPurpleDeep: '#2f2a52',
  tvBrown: '#8a5a3a',
  tvBrownDeep: '#4a3020',
  tvTeal: '#2f6f6a',
  tvTealDeep: '#1f3a44',
  /** TV 글씨 */
  tvText: '#ffffff',
  // ---- B1 원형커피숍 ----
  /** 화강암 원기둥·도서관 둥근 벽 (회색에 베이지를 섞은 톤) */
  graniteLight: '#bdb4a7',
  /** 노란 원목 의자 */
  honey: '#d7a957',
  /** 양육 테이블 상판 (QT 하얀 테이블과 구분) */
  mentorTop: '#f3e3c2',
  /** 선교 포스터 띠 */
  maroon: '#7a2e3a',
  /** 카운터 위 검은 띠·TV 가림판 */
  soffit: '#2e2925',
  /** 커피 머신 */
  espresso: '#3a3632',
  /** 빛 천장 띠 턱(코브)·내려온 빛 고리 — 따뜻한 호박빛 */
  glow: '#ffcf8a',
  /** 빛 천장 유리 조명판 — 따뜻한 크림빛 */
  glowSoft: '#fff0d2',
  // ---- B1 가운데 원목 단 ----
  /** 짙게 윤나는 원목 마루 / 결·이음새 */
  darkWoodFloor: '#5b3622',
  darkWoodGrain: '#3d2416',
  /** 마루 결 위 따뜻한 윤기 */
  darkWoodSheen: '#8a5634',
  /** 짙은 철 난간 */
  railing: '#2f2925',
  /** 단 위 꿀빛 성형합판 의자 (honey 보다 짙게 — 조명 아래서 노랗게 읽히게) */
  chairHoney: '#a05e1c',
  /** 하얀 원기둥 */
  pillarWhite: '#f5f1e8',
} as const

/** three 재질용 숫자 색 */
export const hex = (c: string) => parseInt(c.slice(1), 16)
