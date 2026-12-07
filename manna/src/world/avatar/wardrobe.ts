/**
 * 아바타 꾸미기 통합 카탈로그 (옷 · 헤어 스타일/색상 · 손 소품 · 가방 · 머리 장식 · 오늘의 기분).
 * 각 카테고리마다 2~3개는 무료(0 달란트)로 바로 착용 가능하고, 고급·개성 아이템은 달란트로 구매한다.
 */
import type { Outfit } from '../../state/profile'
import { PALETTE as P } from '../palette'

export type WardrobeCategory = 'outfit' | 'hair' | 'hand' | 'bag' | 'head' | 'mood'
export type OutfitPattern = 'robe' | 'shirt' | 'hoodie' | 'denim' | 'vest' | 'knit' | 'hanbok'
export type HairStyleId = 'short' | 'bob' | 'long' | 'parted' | 'ponytail' | 'twintails' | 'bun'
export type HandItemId = 'none' | 'bible' | 'bulletin' | 'qtbook' | 'snack' | 'bouquet' | 'phone' | 'tambourine' | 'lantern' | 'guitar'
export type BagItemId = 'none' | 'ecobag' | 'pouch' | 'backpack' | 'crossbag' | 'angel_wings'
export type HeadItemId = 'none' | 'glasses' | 'sprout' | 'beret' | 'beanie' | 'flower_crown' | 'halo'
export type MoodId = 'none' | 'smile' | 'heart' | 'cloud' | 'star' | 'sun' | 'drop' | 'bang' | 'bolt' | 'cross' | 'note' | 'rainbow' | 'fire'

export interface OutfitSpec extends Outfit {
  pattern?: OutfitPattern
  /** DB outfits 테이블 기본 5종 여부 */
  fromDb?: boolean
}

export interface HairStyleItem {
  id: HairStyleId
  name: string
  price: number
  desc: string
}

export interface HairColorItem {
  id: string
  name: string
  color: string
  price: number
}

export interface AccessoryItem<Id extends string = string> {
  id: Id
  name: string
  price: number
  color: string
  accent: string
  desc: string
}

/** 기본 DB 5종 이외 추가 의복 (무료 2종 + 유료 4종) */
export const EXTRA_OUTFITS: OutfitSpec[] = [
  { id: 'casual_shirt', name: '주일 단정 셔츠', price: 0, body_color: '#f3f1ec', accent_color: '#2e4568', pattern: 'shirt' },
  { id: 'hoodie_mint', name: '민트 후드티', price: 0, body_color: '#8cc0ae', accent_color: '#eef3f0', pattern: 'hoodie' },
  { id: 'denim_jacket', name: '청재킷 캐주얼', price: 60, body_color: '#4c709c', accent_color: '#f6f3eb', pattern: 'denim' },
  { id: 'service_vest', name: '안내 봉사 조끼', price: 90, body_color: '#e9e5dc', accent_color: '#8f3045', pattern: 'vest' },
  { id: 'christmas_knit', name: '성탄 노르딕 니트', price: 220, body_color: '#b8373e', accent_color: '#2c6848', pattern: 'knit' },
  { id: 'hanbok_royal', name: '전통 한복 예복', price: 350, body_color: '#e8a8b8', accent_color: '#347d78', pattern: 'hanbok' },
]

export const OUTFIT_PATTERN_BY_ID: Record<string, OutfitPattern> = {
  ...Object.fromEntries(EXTRA_OUTFITS.map((o) => [o.id, o.pattern ?? 'robe'])),
}

export const HAIR_STYLES: HairStyleItem[] = [
  { id: 'short', name: '단정 숏컷', price: 0, desc: '깔끔한 기본 짧은 머리' },
  { id: 'bob', name: '단발머리', price: 0, desc: '턱선 기장의 단정한 단발' },
  { id: 'long', name: '긴 생머리', price: 0, desc: '등까지 내려오는 생머리' },
  { id: 'parted', name: '가르마 펌', price: 40, desc: '자연스럽게 나눈 앞머리 볼륨' },
  { id: 'ponytail', name: '포니테일', price: 70, desc: '뒤로 산뜻하게 묶은 머리' },
  { id: 'twintails', name: '양갈래 머리', price: 120, desc: '양옆으로 귀엽게 땋아 내린 머리' },
  { id: 'bun', name: '로우 번', price: 160, desc: '동글게 말아 올린 올림머리' },
]

export const HAIR_COLORS: HairColorItem[] = [
  { id: 'black', name: '흑발', color: '#1a1512', price: 0 },
  { id: 'dark_brown', name: '다크 브라운', color: '#33241b', price: 0 },
  { id: 'chestnut', name: '밤색', color: '#5c3c28', price: 0 },
  { id: 'ash', name: '애쉬 브라운', color: '#7a6a58', price: 30 },
  { id: 'blonde', name: '골드 블론드', color: '#d4b26a', price: 60 },
  { id: 'wine', name: '와인 버건디', color: '#6e2c35', price: 80 },
]

export const HAND_ITEMS: AccessoryItem<HandItemId>[] = [
  { id: 'none', name: '빈손', price: 0, color: '#ddd5c8', accent: '#9e9589', desc: '소품 없이 가볍게' },
  { id: 'bible', name: '가죽 성경책', price: 0, color: '#5b3924', accent: '#e3c76b', desc: '금박 십자가가 새겨진 성경책' },
  { id: 'bulletin', name: '만나 주보', price: 0, color: '#faf6ed', accent: '#c4476e', desc: '이번 주 예배 순서지' },
  { id: 'qtbook', name: '큐티책', price: 0, color: P.accQtCover, accent: P.accQtRibbon, desc: '매일 말씀을 묵상하는 책' },
  { id: 'snack', name: '바삭 과자', price: 30, color: P.accSnackBag, accent: P.accSnackLabel, desc: '함께 나눠 먹는 간식 한 봉지' },
  { id: 'bouquet', name: '파스텔 꽃다발', price: 80, color: '#f2a7b8', accent: '#75a468', desc: '축하·환영을 전하는 꽃다발' },
  { id: 'phone', name: '핸드폰', price: 120, color: P.accPhoneBody, accent: P.accPhoneScreen, desc: '화면이 환하게 켜진 핸드폰' },
  { id: 'tambourine', name: '찬양 탬버린', price: 140, color: '#c29a64', accent: '#f3d892', desc: '흥겹게 찬양하는 작은 탬버린' },
  { id: 'lantern', name: '은은한 등불', price: 260, color: '#c9a24a', accent: '#ffe79c', desc: '밤길과 기도를 비추는 황동 등불' },
  { id: 'guitar', name: '통기타', price: 320, color: P.accGuitarTop, accent: P.accGuitarSide, desc: '찬양을 연주하는 나무 통기타' },
]

export const BAG_ITEMS: AccessoryItem<BagItemId>[] = [
  { id: 'none', name: '없음', price: 0, color: '#ddd5c8', accent: '#9e9589', desc: '가방 없이 단정하게' },
  { id: 'ecobag', name: '만나 에코백', price: 0, color: '#f3ede0', accent: '#5a4a3c', desc: '어깨에 가볍게 걸치는 캔버스 백' },
  { id: 'pouch', name: '성경 파우치', price: 0, color: '#8f9e8b', accent: '#dfd4be', desc: '허리/옆에 매는 포근한 파우치' },
  { id: 'backpack', name: '클래식 백팩', price: 70, color: '#334866', accent: '#c29a64', desc: '수납력 좋은 캠퍼스 투톤 백팩' },
  { id: 'crossbag', name: '가죽 크로스백', price: 130, color: '#784e32', accent: '#d8b467', desc: '어깨끈이 몸을 가로지르는 사각 백' },
  { id: 'angel_wings', name: '순백 천사 날개', price: 400, color: '#ffffff', accent: '#f7e5b7', desc: '등 뒤에 달리는 특별한 하얀 날개' },
]

export const HEAD_ITEMS: AccessoryItem<HeadItemId>[] = [
  { id: 'none', name: '없음', price: 0, color: '#ddd5c8', accent: '#9e9589', desc: '머리 장식 없이 자연스럽게' },
  { id: 'glasses', name: '동그란 테 안경', price: 0, color: '#2b2623', accent: '#cfe0ea', desc: '지적인 느낌의 동그란 안경' },
  { id: 'sprout', name: '새싹 머리핀', price: 0, color: '#74b358', accent: '#a8dc7a', desc: '정수리에 피어난 귀여운 연두 새싹' },
  { id: 'beret', name: '울 베레모', price: 90, color: '#7a3b48', accent: '#52242e', desc: '클래식하게 기울여 쓰는 베레모' },
  { id: 'beanie', name: '겨울 니트 비니', price: 110, color: '#c4874b', accent: '#f5ede0', desc: '방울이 달린 포근한 니트 비니' },
  { id: 'flower_crown', name: '봄꽃 화관', price: 200, color: '#f2a7b8', accent: '#f4dc6e', desc: '파스텔 꽃잎으로 엮은 화관' },
  { id: 'halo', name: '황금 빛나는 링', price: 450, color: '#ffd966', accent: '#fff4c2', desc: '머리 위에 은은하게 떠오른 금빛 링' },
]

/** 오늘의 기분: 머리 위에 뜨는 도트 아이콘. 모두 무료 (사용자 결정) */
export const MOODS: { id: MoodId; name: string; desc: string }[] = [
  { id: 'none', name: '없음', desc: '기분을 띄우지 않아요' },
  { id: 'smile', name: '스마일', desc: '기뻐요' },
  { id: 'heart', name: '하트', desc: '사랑해요' },
  { id: 'cloud', name: '먹구름', desc: '기도해 주세요' },
  { id: 'star', name: '별', desc: '설레요' },
  { id: 'sun', name: '태양', desc: '맑음' },
  { id: 'drop', name: '물방울', desc: '은혜받았어요' },
  { id: 'bang', name: '느낌표', desc: '놀라워요' },
  { id: 'bolt', name: '번개', desc: '힘이 넘쳐요' },
  { id: 'cross', name: '십자가', desc: '예수님과 함께' },
  { id: 'note', name: '음표', desc: '찬양 중' },
  { id: 'rainbow', name: '무지개', desc: '소망' },
  { id: 'fire', name: '불꽃', desc: '성령 충만' },
]

export interface EquippedCustom {
  clothes?: string
  hair?: HairStyleId
  hairColor?: string
  hand?: HandItemId
  bag?: BagItemId
  head?: HeadItemId
  mood?: MoodId
}

const VALID_EXTRA_CLOTHES = new Set(EXTRA_OUTFITS.map((o) => o.id))
const VALID_HAIR = new Set(HAIR_STYLES.map((h) => h.id))
const VALID_HAIR_COLORS = new Set(HAIR_COLORS.map((c) => c.color))
const VALID_HAND = new Set(HAND_ITEMS.map((i) => i.id))
const VALID_BAG = new Set(BAG_ITEMS.map((i) => i.id))
const VALID_HEAD = new Set(HEAD_ITEMS.map((i) => i.id))
const VALID_MOOD = new Set(MOODS.map((m) => m.id))

/** 네트워크/저장소에서 읽은 커스터마이징 값을 카탈로그 범위로 정제 */
export function sanitizeCustom(raw: unknown): EquippedCustom | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const r = raw as Record<string, unknown>
  const out: EquippedCustom = {}
  if (typeof r.clothes === 'string' && VALID_EXTRA_CLOTHES.has(r.clothes)) out.clothes = r.clothes
  if (typeof r.hair === 'string' && VALID_HAIR.has(r.hair as HairStyleId)) out.hair = r.hair as HairStyleId
  if (typeof r.hairColor === 'string' && VALID_HAIR_COLORS.has(r.hairColor)) out.hairColor = r.hairColor
  if (typeof r.hand === 'string' && VALID_HAND.has(r.hand as HandItemId) && r.hand !== 'none') out.hand = r.hand as HandItemId
  if (typeof r.bag === 'string' && VALID_BAG.has(r.bag as BagItemId) && r.bag !== 'none') out.bag = r.bag as BagItemId
  if (typeof r.head === 'string' && VALID_HEAD.has(r.head as HeadItemId) && r.head !== 'none') out.head = r.head as HeadItemId
  if (typeof r.mood === 'string' && VALID_MOOD.has(r.mood as MoodId) && r.mood !== 'none') out.mood = r.mood as MoodId
  return Object.keys(out).length > 0 ? out : undefined
}
