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
  // ---- B1 화평홀·기쁨홀 로비 ----
  /** 회색 카펫 (따뜻한 회색) / 결 */
  carpetGrey: '#9a958c',
  carpetFleck: '#7f7a72',
  /** 유리문 앞 짙은 회색 매트 */
  carpetDark: '#5e5a55',
  /** 노출콘크리트 판넬 (베이지 회색) / 이음새·폼타이 구멍 */
  concrete: '#cbc4b7',
  concreteSeam: '#a39b8e',
  /** 원기둥 아래 짙은 갈색 / 위 금빛 */
  columnBrown: '#3e291c',
  columnGold: '#c48a36',
  /** 화평홀 가로 나무 띠 / 띠 사이 그늘 */
  slatWood: '#c28d4f',
  slatShadow: '#7d5532',
  /** 검은 철제 계단 */
  steelDark: '#2a2622',
  /** 대기 의자 회색 천 */
  chairGrey: '#7c776e',
  /** 계단 발치 테이블 초록 덮개 */
  greenCloth: '#55784a',
  /** 금속 글자 (화평홀 / Hwapyeong Hall) */
  letterMetal: '#3b3631',
  // ---- 1F 두란노 서점 앞 (바깥 지붕길 · 주차 광장) ----
  /** 맑은 낮 하늘 (위 / 지평선) */
  daySky: '#a9c8de',
  daySkyLow: '#e4ecef',
  /** 부채꼴 석재 돌바닥 / 밝은 돌 / 줄눈 */
  paver: '#a8a29a',
  paverLight: '#c6c0b6',
  paverJoint: '#7c766e',
  /** 지붕 끝 데크 (비바람에 바랜 짙은 원목) */
  deckWood: '#7a6656',
  /** 데크 끝·차단기·관리소 노란색 */
  safetyYellow: '#e3b23c',
  boothYellow: '#dc9c3e',
  /** 라바콘 검은 몸통 */
  coneBlack: '#2b2724',
  /** 짙은 유리 커튼월 / 비친 하늘 */
  curtainGlass: '#3e4c57',
  curtainGlassLight: '#7d909c',
  /** 서점 외벽 세로 나무 띠 / 띠 사이 그늘 */
  slatOak: '#c9a273',
  slatGap: '#5e4632',
  /** 아이스크림 냉장고 유리 뚜껑 */
  freezerLid: '#dfe7e8',
  /** 택배 상자 */
  cardboard: '#c49a68',
  /** 배경 주택: 벽돌 벽 / 짙은 슬레이트 지붕 */
  brick: '#8c5f4a',
  roofSlate: '#4b4541',
  /** 단풍 (빨강 / 주황) · 상록 잎 · 줄기 */
  mapleRed: '#b9492f',
  mapleOrange: '#d98d3c',
  leafGreen: '#6f8650',
  trunk: '#5a4434',
} as const

/** three 재질용 숫자 색 */
export const hex = (c: string) => parseInt(c.slice(1), 16)
