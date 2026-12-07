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
  daySky: '#93c0e6',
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
  // ---- 두란노 서점 1F · 2F 카페 (docs/reference/duranno.html 시안 색 그대로) ----
  /** 1F 연회색 폴리싱 바닥 / 줄눈 · 2F 밝은 바닥 / 줄눈 */
  drFloor: '#d6c8b3',
  drFloorJoint: '#c4b39b',
  drCafeFloor: '#eee3d1',
  drCafeFloorJoint: '#ddcdb6',
  /** 흰 벽 · 검정 천장/프레임 · 유리 · 틸 벽 */
  drWhite: '#eee1c8',
  drBlack: '#2a221d',
  drGlass: '#d8e8ee',
  drTeal: '#2f5b5c',
  /** 흰 슬랫월 / 홈 */
  drSlat: '#e2cda8',
  drSlatLine: '#cdb58e',
  /** 앞벽 우드 슬랫 3색 + 틈 */
  drWoodA: '#c99a63',
  drWoodB: '#d4a56c',
  drWoodC: '#bf8f58',
  drWoodGap: '#5a3e22',
  /** duranno 원목 프레임 사인 · 뒤 서가 틀 · 계산대 · 계산대 상판 · 앤틱 콘솔 */
  drFascia: '#e6c79a',
  drShelfLight: '#e9dcc5',
  drCounter: '#d2ab73',
  drCounterTop: '#e6dccb',
  drConsole: '#6b4a2f',
  /** TV · 신간 소개 화면 · 신간 사인(민트/글씨) · 신간 테이블 상판 */
  drTv: '#111111',
  drNavy: '#20384a',
  drMint: '#7fc9c4',
  drMintInk: '#13383a',
  drNewTop: '#d8b07a',
  /** 서가: 짙은 틀 · 짙은 선반 턱 · 밝은 서가 바탕 · 밝은 선반 턱 · 옷걸이 랙 */
  drShelfDark: '#2a2623',
  drShelfLip: '#4a3f37',
  drShelfPaper: '#efe9de',
  drShelfLipLight: '#c9b18c',
  drRack: '#2a2a2a',
  /** 진열 테이블 천: 청색 깅엄 / 꽃무늬 바탕 / 회색 천 / 회색 천 띠 · 흰 받침 */
  drGingham: '#e9eef8',
  drGinghamBlue: '#284696',
  drFloral: '#eef0f3',
  drClothGrey: '#9aa4b2',
  drClothGreyLine: '#b8c0cb',
  drBaseWhite: '#f4f4f2',
  /** 흰 천 · 카드 진열대 바탕 */
  drCloth: '#fbfbfa',
  drBaseDark: '#1f1f22',
  /** 꽃무늬 점 */
  drFloralBlue: '#9fb0cf',
  drFloralRose: '#c7a3b2',
  drFloralSage: '#a8c2a3',
  drFloralSlate: '#6f7f9f',
  /** 굿즈벽 바탕 / 홈 / 액자 / 노란 프레임 / 모자(남색) */
  drGoods: '#f4f3ef',
  drGoodsLine: '#e0dfda',
  drFrame: '#cbb894',
  drYellow: '#d9b13b',
  drCap: '#2b3a7a',
  /** 굿즈벽 액자 그림 5색 */
  artSage: '#c8d6c0',
  artSand: '#e8d8c8',
  artSky: '#d3dbe8',
  artCream: '#f0e6d0',
  artMoss: '#9bb38a',
  /** 계산대 앞 상품 그림: 보라 / 레몬 / 잎 */
  drPurple: '#4b3fa8',
  drLemon: '#f5e36b',
  drLeaf: '#8bbf6d',
  /** 책·상품 색 (시안 책등 12색) */
  bookCream: '#f1ede4',
  bookSand: '#d8c7a5',
  bookSlate: '#8fa3b8',
  bookBrick: '#c76d5e',
  bookWheat: '#e8d9b5',
  bookSage: '#6e8b74',
  bookWhite: '#ffffff',
  bookLilac: '#b9a7cf',
  bookMustard: '#e2b65a',
  bookInk: '#30343d',
  bookTaupe: '#9c8466',
  bookBlue: '#5d7fa3',
  /** 말씀 카드 진열대 카드 바탕 / 그림 */
  cardPink: '#f6e7e7',
  cardBlue: '#e7eef6',
  cardYellow: '#f6f1df',
  cardGreen: '#e8f3e6',
  cardLilac: '#efe7f6',
  cardRed: '#d96b6b',
  cardCobalt: '#6b8fd9',
  cardGold: '#e0b14a',
  cardLeaf: '#6fae6a',
  cardViolet: '#a07ad0',
  /** WHY JESUS 계단: 디딤판 / 논슬립 / 챌판 / 영문 글씨 / 한글 글씨 / 스티커 / 액자 / 액자 글씨 / 난간 */
  drTread: '#c9954f',
  drNose: '#bfc3c6',
  drRiser: '#1b1b1d',
  drRiserEn: '#d6d54a',
  drRiserKo: '#f2efe6',
  drSticker: '#2f3a55',
  drFrameCream: '#f0e8d6',
  drVerseRed: '#c0404a',
  drHandrail: '#8a8a8a',
  /** Americano COFFEE & TEA & BREAD 포스터 바탕 / 장미색 / 코코아 */
  drPoster: '#f5f2ea',
  drRose: '#c46b7d',
  drCocoa: '#6a5a4a',
  /** 2F: 천장 · 라인 조명 몸체 · 다운라이트 테 · 에어컨 / 그릴 · 로비 벽 */
  drCeiling: '#eee0c6',
  drDownRing: '#888888',
  drAc: '#f2f2f0',
  drAcGrille: '#dcdcd8',
  drLobbyWall: '#dfc8a0',
  /** 창 블라인드 / 줄 · 창밖 하늘 위 / 아래 / 먼 나무 */
  drBlind: '#efe2cb',
  drBlindLine: '#dcc9a8',
  drViewSky: '#dfe6ea',
  drViewLow: '#b9c3c4',
  drViewTree: '#9aa39a',
  /** 시계 아트갤러리: 보드 / 나무 테 / 시계판 / 글씨 / 빨간 점 */
  drGallery: '#ecdec3',
  drClockWood: '#d8b88a',
  drClockFace: '#fdfcf8',
  drInk: '#222222',
  drGalleryRed: '#c0303a',
  /** 시계 그림 띠 (5쌍) */
  clockRose: '#f2d9d0',
  clockTeal: '#7fae9a',
  clockCream: '#f6ecc4',
  clockGold: '#e8c45a',
  clockSky: '#e7eef5',
  clockBlue: '#9bb4cf',
  clockSand: '#efe6dc',
  clockPink: '#d9a6a0',
  clockMint: '#eef3e6',
  clockGreen: '#a9c79a',
  /** 41 세미나실: 노란 번호판 / 남색 글씨 / 파란 사인 / 검정 문틀 / 문 유리 / 바른도어 레일 */
  drSign41: '#f3c623',
  drSign41Ink: '#1f2a55',
  drSeminarBlue: '#2b5fb8',
  drDoorFrame: '#1a1a1a',
  drDoorGlass: '#e6f0f2',
  drBarnRail: '#bfbfbf',
  /** 문 포스터: 살구 띠 / 분홍 바탕 / 분홍 진하게 / 노란 바탕 / 파란 띠 */
  drPeach: '#f3d6c9',
  drPink: '#fde3e6',
  drPinkDeep: '#e58a96',
  drPromoYellow: '#f7d84a',
  drPromoBlue: '#2b6fd1',
  /** 전도왕 포스터 책 표지 */
  promoGreen: '#7fbf7a',
  promoCoral: '#e98a6d',
  promoPaper: '#f4f0e6',
  promoBlue: '#5e8fd6',
  promoGold: '#d9b54a',
  /** 세미나실 벽 · 선풍기 테 / 날개 · 의자 원목 · 기타 케이스 */
  drSeminarWall: '#dfc8a0',
  drFan: '#333333',
  drFanBlade: '#dddddd',
  drChairWood: '#c9a473',
  drGuitar: '#b38a52',
  /** 반납하는 곳: 갈색 칸 / 파란 칸 / 갈색 사인 · 소화기 · 프로스트 유리 / 글씨 */
  drReturnBrown: '#5a4334',
  drReturnBlue: '#3f6fb5',
  drReturnSign: '#5a3e2b',
  drExtinguisher: '#c0262c',
  drFrost: '#f2f5f6',
  drFrostInk: '#b4bec3',
  /** 카페 카운터 몸체 · 쇼케이스 유리 · 에스프레소 머신 · 메뉴보드 라벤더 / 글씨 · 뒤 벽 */
  drCafeCounter: '#2a2523',
  drShowcase: '#e9f1f2',
  drMachine: '#c8c8c8',
  drMenu: '#d8d4ee',
  drMenuInk: '#2f2a4a',
  drBackWall: '#dcc59c',
  /** 페이스트리 4색 */
  pastryGold: '#e2b56a',
  pastryBrown: '#c98b4a',
  pastryCream: '#f1d8a4',
  pastryBerry: '#e8a1a1',
  /** 머그 선반 원목 · 라벤더 머그 (진하게 / 연하게 / 중간) */
  drMugWood: '#d9b88a',
  drLavender: '#d9d0f0',
  drLavenderPale: '#efeaf9',
  drLavenderMid: '#e7e1f5',
  /** 아이비 커튼 바탕 / 잎 3색 */
  drCurtain: '#f6f6f2',
  ivyA: '#7fae6c',
  ivyB: '#5d8f50',
  ivyC: '#a2c88f',
  /** 왼쪽 벽 나무문 · 서빙 로봇 얼굴 / 빛 */
  drDoorWood: '#c9a06b',
  drRobotFace: '#1b2a3a',
  drRobotGlow: '#0a1a2a',
  /** 기도 벽: 코르크 / 점 / 제목 사인 · 메모지 5색 · 초 */
  drCork: '#c9a77a',
  drCorkDot: '#b8946a',
  drPrayerSign: '#1f2a33',
  noteYellow: '#fff6b8',
  notePink: '#ffd9d0',
  noteBlue: '#d6ecff',
  noteGreen: '#e0f5d6',
  notePurple: '#f3e0ff',
  drWax: '#fff7e6',
  /** 카페 테이블 상판 · 노란 의자 · 컵 · 난간 경고 스티커 */
  drTableTop: '#e7c67a',
  drChairYellow: '#d9b45a',
  drCup: '#f3ead8',
  drWarn: '#f5d73a',
  /** 시안 사람(앉은·선 손님): 피부 / 머리 / 바지 */
  drSkin: '#ebcaa8',
  drHair: '#1d1814',
  drPants: '#2a2a2e',
  /** 시안 사람들 윗옷 색 */
  wearCharcoal: '#2b2f38',
  wearDenim: '#8fa3c4',
  wearNavy: '#24304a',
  wearOat: '#e8e1d4',
  wearBeige: '#e9dcc4',
  wearInk: '#22262f',
  wearGraphite: '#3a3a40',
  wearIvory: '#f2efe8',
  wearIndigo: '#2c3550',
  wearSand: '#d9c9b0',
  wearBlack: '#2b2b2b',
  wearMocha: '#4a3c33',
  wearWhite: '#f2f0ea',
  wearSlate: '#2f3542',
  wearSage: '#6aa07a',
  wearLinen: '#e9e4d8',
  wearWine: '#8b2a2a',
  wearCamel: '#7a5a3a',
  wearSoot: '#22262c',
  wearSteel: '#5a6a8a',
  wearKhaki: '#d9cdb5',
  wearDusk: '#3d4a5c',
  /** 시안 조명: 반구광 하늘 / 땅 · 해 · 1F 점광원 · 트랙 조명 알 · 2F 다운라이트 알 */
  drHemi: '#fffaf0',
  drHemiGround: '#9c8466',
  drSun: '#fff4e0',
  /** 두란노 크리스마스 장식: 깃발 4색 · 리스 잎 · 리본 */
  drFlagRed: '#c8473d',
  drFlagCream: '#f4e9d2',
  drFlagGreen: '#4f7d4f',
  drFlagMustard: '#d9a441',
  drWreath: '#2f5a34',
  drBow: '#b8312c',
  /** 두란노 벽지: 따뜻한 아이보리 (사용자: 너무 하얘서) */
  drWall: '#dcc49b',
  drLamp: '#ffe6c4',
  drTrack: '#fff6dc',
  drSpot: '#fff8e8',
  // B1 화평홀 내부 (영상): 베이지 천 벽판넬 · 카펫 타일 · 빛 천장 · 비상구 표시
  fabricBeige: '#d9c7a4',
  /** B1 로비 1인 소파: 짙은 모카 천 · 원목 다리 */
  sofaFabric: '#4a2c1c',
  sofaCushion: '#603a24',
  fabricSeam: '#b9a684',
  carpetBeige: '#b8ab95',
  carpetBeigeDark: '#a3967f',
  skylight: '#d6ebf6',
  screenWhite: '#f1efe9',
  exitGreen: '#3f9a62',
  // 교회 바깥 (영상): 돌 외벽 · 갈색 띠 · 벽화 · 파란 유리 · 주차장 돌 · 차
  facadeStone: '#c7ae96',
  facadeBand: '#6a3a36',
  muralSky: '#9cc0dc',
  muralHill: '#7c9a5e',
  muralRobe: '#2f4f8f',
  muralWool: '#efece4',
  glassBlue: '#2f66c4',
  cobble: '#8f877d',
  cobbleLine: '#5e5248',
  carSilver: '#c9ccd0',
  carRed: '#b8333a',
  carNavy: '#2f4268',
  carSky: '#7ea9cf',
  carGrey: '#6f7378',
  carBeige: '#d8c9a8',
  carGreen: '#5e7a5a',
  carBurgundy: '#6e2c35',
  carOrange: '#d9783a',
  carMint: '#9fc9b8',
  busYellow: '#e7c43a',
  // 바깥 배경: 하늘 그라데이션 · 겹겹 산 · 가을 나무 · 구름
  skyZenith: '#5fa4e6',
  skyHorizon: '#dcecf8',
  hillFar: '#93bcc4',
  hillMid: '#73a861',
  hillNear: '#4b8a3c',
  treeGreen: '#478a3a',
  treeAutumn: '#dc7f30',
  treeGold: '#eab43e',
  treeRed: '#cc4f2c',
  cloud: '#ffffff',
  // 기쁨홀 진한 색감 (영상): 검은 천장 · 따뜻한 베이지 벽 · 짙은 극장 의자 · 갈색 무대
  joyCeiling: '#141210',
  joyWall: '#d8c29a',
  joyWallShade: '#b39c74',
  joySeat: '#2f3034',
  joySeatSheen: '#8a8d96', // 기쁨홀 벨벳 좌석의 은은한 결 빛 (소정 작업)
  joyCarpet: '#55524c',
  joyStage: '#8a5a32',
  /** 벽화 사진을 둘레 돌벽·햇빛 톤에 맞추는 옅은 따뜻한 틴트 */
  muralTint: '#f2e2cc',
  /** 처마 아래 작은 조명 */
  canopyLight: '#fff1cf',
  /** 광장 베이지 큰 돌판 · 짙은 붉은 화강석 띠 */
  plazaPaving: '#e0cdb4',
  plazaPavingAlt: '#d4bea2',
  plazaPavingLine: '#c4b7a5',
  redGranite: '#3c1214',
  bronzeDark: '#2c2116',
  /** 크리스마스트리: 잎(짙은·밝은) · 줄기 · 별 · 작은 전구 · 편지 봉투 5색 (빨강·금·초록·파랑·흰) */
  treeFir: '#163a22',
  treeFirLight: '#1f4a2b',
  /** 광장 큰 트리: 짙은 잎 · 금빛 전구 · 빨간 방울 · 분홍 별 */
  bigTreeFir: '#06160d',
  bigTreeGold: '#ffbf4a',
  bigTreeBall: '#c21f2f',
  bigTreePink: '#ff4f9a',
  treeSkirt: '#7a1f1c',
  treeTrunk: '#6b4a2e',
  treeStar: '#f4cf5a',
  treeBulb: '#ffe6a6',
  letterRed: '#c8463f',
  letterGold: '#e3b450',
  letterGreen: '#5f9a5c',
  letterBlue: '#5a83c4',
  letterWhite: '#f4efe4',
  sarangPink: '#9c1462',
  // ---- 사랑홀 2층·3층 발코니 (영상 IMG_7576) ----
  /** 단 디딤판 카펫 결 / 챌판 짙은 원목 / 단 끝 금속 띠 */
  balRiser: '#6b4a2e',
  balNose: '#9a9590',
  /** 장의자 (짙은 갈색 광택) / 끝판 */
  balPew: '#4e2f1d',
  balPewEnd: '#3f2516',
  /** 3층 주황 쿠션 의자 · 크롬 다리 · 나무 단 */
  balChair: '#cf8a4e',
  balChrome: '#c9ccd0',
  balPlatform: '#8a5a36',
  /** 큰 베이지 돌기둥 */
  balStone: '#cdbb9c',
  /** 맨 뒤 회색 벽 · 접이식 의자 검정 시트 */
  balGrayWall: '#a3a09b',
  balFoldSeat: '#2a2a2c',
  /** 물결 천장판 / 매입등 */
  balWave: '#efe4d0',
  balLamp: '#fff4d6',
  /** 계단실 나무 벽 / 손잡이 */
  balWoodWall: '#c99a62',
  balHandrail: '#8a5a2e',
  /** 매단 TV 화면 */
  balTv: '#2f5fa8',
  // ---- 원형커피숍 가는 길 (영상 IMG_7579) ----
  /** 입구 위 초록 원형 엠블럼 / 그 안 글자·선 */
  emblemGreen: '#2f6f5e',
  emblemLine: '#cfe3d6',
  /** 노란 점자블록 */
  tactileYellow: '#d9ac2c',
  /** 유리문 너머 따뜻한 실내 빛 */
  doorGlow: '#f1d6a2',
  /** '추락주의' 주황 표지 */
  fallWarn: '#e39a2a',
  // ---- 2F 사랑홀 로비 (영상) ----
  /** 회녹색 카펫 / 결 */
  carpetSage: '#a9ab9a',
  carpetSageFleck: '#8e9180',
  /** 흰 접이식 칸막이 벽 / 이음 그늘 */
  partition: '#eeebe3',
  partitionSeam: '#c9c4b8',
  /** 접이식 의자 은빛 다리 / 검은 시트 */
  foldSteel: '#b9bcbf',
  foldSeat: '#26272a',
  /** 나무 팔걸이 의자 중간 갈색 틀 / 베이지 쿠션 */
  armchairWood: '#8a5a36',
  cushionBeige: '#c9b48f',
  /** 세족 청동 조각상 / 받침 */
  statueBronze: '#3a2f25',
  plinthDark: '#2b2a29',
  // B1 원형커피숍 앞 통로 (영상 IMG_7580): 금빛 베이지 화강암 벽 · 반질한 밝은 돌 바닥 · 노란 점자 블록 · 유리 지붕 너머 하늘
  passGranite: '#c8a982',
  passGraniteDark: '#8f7355',
  passFloor: '#ddd2c2',
  passFloorLine: '#c3b6a3',
  tactile: '#e7b51f',
  passSky: '#cfe3f2',
  passEmblem: '#3f7f78',
  passSignBlue: '#2c4fa0',
  passCafeRing: '#5a6fd6',
  passFrost: '#e8ebee',
  passFrostLine: '#c9ccd0',
  passTreeGreen: '#2f6a3c',
  passBrick: '#8a4a3a',
  passBrickDark: '#6f3a2e',
  passBush: '#4c6a3c',
  passAsphalt: '#b9b4ad',
  passTire: '#3c3a38',
  passRedBase: '#7b2f2c',

  // B2 (평강)
  b2CorridorFloor: '#5b4e44',
  b2ParkingFloor: '#4e5256',
  b2ParkingLine: '#e8e5dc',
  b2PlaqueBlue: '#274b8c',
  b2SignBurgundy: '#7d4652',
  cafeteriaFloor: '#c6c2bb',
  cafeteriaFloorDark: '#aba69e',
  dreamCurtain: '#f3efe6',
  dreamSkylightFrame: '#4a433d',
  pianoBlack: '#1d1b19',
  sharonFloor: '#d4d8d6',
  swivelGrey: '#59585c',
  visionBannerBlue: '#4d8bc9',
  // 사랑홀 찬양팀 밴드 (사용자 사진 IMG_7591): 전자피아노 빨간 윗판 · 검은 악기 · 심벌 금빛 · 흰 드럼 · 기타 · 찬양팀 옷
  bandRed: '#b8262c',
  bandBlack: '#1c1b1d',
  bandCymbal: '#c9a648',
  bandDrum: '#ecebe6',
  bandGuitar: '#a8542a',
  bandSteel: '#8d9096',
  teamShirt: '#cfdbe6',
  teamPants: '#4a5260',
  // 화평홀 옆 계단실 (사용자 영상 '화평홀에서 사랑홀 가는길'): 흰 벽 · 검은 걸레받이 · 베이지 돌 바닥 · 초록 단 끝 · 노란 신발장 · 게시판
  hpWall: '#f2efe8',
  hpFloor: '#d9d2c4',
  hpTread: '#cfc6b5',
  hpNose: '#2f5e4e',
  hpBase: '#1f1d1b',
  lockerYellow: '#e8b32a',
  posterGreen: '#2f5a45',
  posterPurple: '#6d3d6b',
  // B1 온유홀 · 믿음홀 · 꿈누리홀 (사용자 영상 '온유홀, 믿음홀, 꿈누리홀 내부')
  hallWood: '#7a4a2a',
  hallWoodLight: '#b07a48',
  hallPanel: '#c99a68',
  hallCream: '#f4efe6',
  hallGrid: '#e9e6e0',
  hallGlass: '#9fb4ba',
  hallFrame: '#2b2724',
  hallLamp: '#ffd9a0',
  clothRed: '#b8363a',
  kidsBlue: '#dde9ee',
  kidsDot: '#ffffff',
  kidsOrange: '#f08a2a',
  kidsYellow: '#f2cf2e',
  kidsTile: '#eceeed',
  kidsGreen: '#7cc08a',
  kidsSky: '#9fcbe3', // 꿈누리홀 아이 그림 하늘 (소정 작업)
  kidsCoral: '#f29b8f', // 꿈누리홀 아이 그림 하트·꽃
  actsTeal: '#2e8f8f',
  // 지상주차장 귀여운 자동차 · 주차선 (feat/sojeong/parking, 사용자 요청)
  carPink: '#f2a7b8',
  carLemon: '#f4dc6e',
  carLilac: '#b9a6dc',
  carPeach: '#f5b48a',
  carBaby: '#9ccbe8',
  carTire: '#2b2a2e',
  carGlass: '#3d5470',
  parkLine: '#f4f2ea',
  // ---- 1F 선교동 · 두란노홀 (영상) ----
  /** 노란 벽 / 짙은 노랑 */
  snYellow: '#ecd66c',
  snYellowDeep: '#d4bb4c',
  /** 안뜰 돌바닥 / 밝은 돌 */
  snCobble: '#8c8986',
  snCobbleLight: '#aaa6a0',
  /** 나무 잎 */
  snLeaf: '#4f7a43',
  /** 베이지 건물 외벽 / 창 */
  snBeige: '#d8d1c3',
  snWindow: '#4a4f55',
  /** 방 간판 보라 · 비상구 초록 */
  snPurple: '#5a3e7a',
  snExit: '#1c8a3a',
  /** 연결 통로 어두운 천장 · 어두운 유리 */
  snDarkCeil: '#2d2f33',
  snDarkGlass: '#1b1e22',
  /** 회색 카펫 */
  snCarpet: '#55524f',
  // ---- 오늘의 기분 아이콘 (avatar/MoodIcon.tsx) ----
  moodInk: '#4a352c',
  moodWhite: '#ffffff',
  moodMist: '#dfe9f3',
  moodRose: '#ff8f9c',
  moodRed: '#e83f58',
  moodPink: '#ff9a8a',
  moodYellow: '#ffe47a',
  moodAmber: '#ffb93d',
  moodOrange: '#ff9238',
  moodGold: '#f3cf86',
  moodWood: '#bd7d3c',
  moodGreyLight: '#b7c1ce',
  moodGreyDark: '#6d798a',
  moodSky: '#8ad6ff',
  moodBlue: '#4aaef0',
  moodBlueDark: '#2f86dc',
  moodGreen: '#86d48a',
  moodLilac: '#b79cf2',
  moodViolet: '#7a55cf',
  // ---- 손 소품: 큐티책 · 과자 · 핸드폰 · 기타 (avatar/accessories.ts) ----
  accQtCover: '#6fae8f',
  accQtPage: '#fbf6ea',
  accQtRibbon: '#e2687c',
  accSnackBag: '#ee7f35',
  accSnackLabel: '#ffe07a',
  accSnackChip: '#e9b45c',
  accPhoneBody: '#2b2d33',
  accPhoneScreen: '#a9dcf5',
  accPhoneLens: '#8b919c',
  accGuitarTop: '#d9964f',
  accGuitarSide: '#8c4f27',
  accGuitarDark: '#3b241a',
  accGuitarString: '#efe6d2',
} as const

/** three 재질용 숫자 색 */
export const hex = (c: string) => parseInt(c.slice(1), 16)
