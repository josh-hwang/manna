/**
 * 광장 · 지상주차장 · B1 화평홀·기쁨홀 로비 복도에 서 있는 사람들 (소정 작업, 사용자 요청).
 * 혼자 서 있거나 둘이 마주 보고 이야기한다. 가까이 가면 '💬 OO님과 대화하기' — 대화창(chat/ChatWindow)에서 짧게 답한다.
 * 순수 데이터 (three 없음).
 */
import type { Box, RoomId } from '../../../../../config/church'
import { PALETTE as P } from '../../../../palette'
import { USHERS } from '../jubo/jubo'

export interface Npc { id: string; name: string; room: RoomId; x: number; z: number; facing: number; top: string; bottom: string; long: boolean; /** 머리 위 이름표 */ tag?: string }

/** 사랑홀 강단 가운데 목사님 (사용자 요청) — 회중석(+z)을 본다 */
export const PASTOR_ID = 'npc:pastor'
export const PASTOR = { x: 0, z: -1.4, name: '최성민 목사님' } // 넓힌 강단 앞쪽 — 성가대 앞줄과 2m 넘게 떨어진다
/** 목사님 앞 강대상 (사용자 요청: 성가대 사이에 묻히지 않고 강단 위 목사님이 눈에 띄게) — 가운데 x, z, 폭 w, 깊이 d, 높이 h */
export const PULPIT = { x: PASTOR.x, z: -0.75, w: 1.1, d: 0.5, h: 1.12 }

const E = Math.PI / 2, W = -Math.PI / 2, S = 0, N = Math.PI
const TOPS = [P.carNavy, P.carBeige, P.carGreen, P.carBurgundy, P.carMint, P.posterPurple, P.carSky, P.woodLight, P.white]
const BOTTOMS = [P.dark, P.carNavy, P.carGrey, P.carBeige]
const NAMES = ['은혜', '소망', '기쁨', '하늘', '다윗', '사랑', '요셉', '한나', '믿음', '빛나', '온유', '평화', '에스더', '여호수아']

/** [방, x, z, 보는 방향] — 둘씩 붙은 건 마주 보고 이야기하는 사람들 */
const SPOTS: [RoomId, number, number, number][] = [
  // 광장 (트리 둘레, 사랑홀 로비 유리문 쪽)
  ['outside', -30, -8, E], ['outside', -28.9, -8, W],
  ['outside', -48, 10, S],
  ['outside', -36, 15, N], ['outside', -36, 13.9, S],
  ['outside', -26, 6, W],
  // 지상주차장 (계단 아래 · 셔틀버스 앞 · 차 사이 통로)
  ['outside', -8, 60.5, E], ['outside', -6.9, 60.5, W],
  ['outside', -45, 60, N],
  ['outside', -70, 52, E],
  ['outside', 6, 62, S], ['outside', 6, 63.1, N],
  // B1 화평홀·기쁨홀 로비 복도
  ['foyer', 6.6, -16.4, E], ['foyer', 7.7, -16.4, W],
  ['foyer', -0.4, 4, S],
  ['foyer', 11.4, 16.8, E], ['foyer', 12.5, 16.8, W],
  ['foyer', 12, -17.4, N],
]

export const NPCS: Npc[] = [
  ...SPOTS.map(([room, x, z, facing], i): Npc => ({
    id: `npc:${room}:${i}`, name: NAMES[i % NAMES.length], room, x, z, facing,
    top: TOPS[(i * 4 + 1) % TOPS.length], bottom: BOTTOMS[(i * 3) % BOTTOMS.length], long: i % 3 === 1,
  })),
  // 1F 사랑홀 로비 정문 앞 주보 테이블 뒤 안내위원 (로비 쪽 서를 본다, feat/sojeong/jubo)
  ...USHERS.map(([x, z], i): Npc => ({ id: `npc:usher:${i}`, name: '안내위원', room: 'lobby', x, z, facing: W, top: P.carNavy, bottom: P.dark, long: i === 1 })),
  { id: PASTOR_ID, name: PASTOR.name, tag: PASTOR.name, room: 'sanctuary', x: PASTOR.x, z: PASTOR.z, facing: S, top: P.dark, bottom: P.dark, long: false },
]
export const npcsIn = (room: RoomId) => NPCS.filter((n) => n.room === room)
/** 서 있는 사람 자리는 걸을 수 없다 (몸 폭 0.6) */
export const npcBoxes = (room: RoomId): Box[] => [
  ...npcsIn(room).map((n) => ({ x0: n.x - 0.3, x1: n.x + 0.3, z0: n.z - 0.3, z1: n.z + 0.3 })),
  // 강대상도 걸어 지나갈 수 없다 (몸 폭만큼 여유)
  ...(room === 'sanctuary' ? [{ x0: PULPIT.x - PULPIT.w / 2 - 0.3, x1: PULPIT.x + PULPIT.w / 2 + 0.3, z0: PULPIT.z - PULPIT.d / 2 - 0.3, z1: PULPIT.z + PULPIT.d / 2 + 0.3 }] : []),
]

/** '님' 이 이미 붙은 이름(OO 목사님)에는 또 붙이지 않는다 */
export const honorific = (name: string) => (name.endsWith('님') ? name : `${name}님`)

/** 목사님의 답 (축복 · 기도 · 말씀) */
export function pastorReply(text: string, kind: 'text' | 'qt', seed = 0): string {
  const t = text.replace(/\s/g, '')
  if (kind === 'qt' || /qt|큐티|말씀/i.test(t)) return pick(['좋습니다. 오늘 말씀을 붙들고 한 주를 사시길 바랍니다 📖', '말씀 묵상을 나눠 주셔서 감사합니다. 하나님이 깨닫게 하실 거예요'], seed)
  if (/기도/.test(t)) return pick(['함께 기도하겠습니다. 주님의 평강이 함께하시길 🙏', '기도 제목 나눠 주셔서 감사해요. 꼭 기억하고 기도할게요 🙏'], seed)
  if (/안녕|샬롬|반가|하이|목사님/.test(t)) return pick(['샬롬! 오늘 예배에 오신 것을 환영합니다 😊', '반갑습니다. 오늘도 주님의 은혜가 가득하시길 축복합니다'], seed)
  return pick(['주님께서 오늘도 함께하시길 축복합니다 🙏', '귀한 이야기 나눠 주셔서 감사합니다', '하나님이 당신을 사랑하십니다 💛'], seed)
}

/** 서 있는 사람의 짧은 답 (인사 · QT · 기도 · 고마움 · 그 밖) */
export function npcReply(text: string, kind: 'text' | 'qt', seed = 0): string {
  const t = text.replace(/\s/g, '')
  if (kind === 'qt' || /qt|큐티|말씀/i.test(t)) return pick(['좋아요! 같이 말씀 읽어요 📖', '오늘 본문 정말 은혜로워요. 같이 묵상해요 🙏', '저도 QT 하려던 참이었어요! 나눠 주세요 😊'], seed)
  if (/기도/.test(t)) return pick(['감사해요, 저도 기도할게요 🙏', '함께 기도해요. 하나님이 함께하실 거예요 🙏'], seed)
  if (/고마|감사/.test(t)) return pick(['저도 고마워요 😊', '천만에요! 좋은 하루 보내세요'], seed)
  if (/안녕|샬롬|반가|하이/.test(t)) return pick(['안녕하세요! 반가워요 😊', '샬롬! 오늘 예배 오셨어요?', '반가워요~ 처음 뵙는 것 같아요!'], seed)
  if (/주보/.test(t)) return '주보는 이 테이블에서 받아 가세요! 화면 위 📄 주보로 언제든 다시 볼 수 있어요'
  if (/어디|길/.test(t)) return '길은 안내데스크(B1 로비)나 위 🧭 길잡이 버튼으로 찾아보세요!'
  return pick(['그렇군요! 😊', '맞아요, 정말 그래요', '나눠 주셔서 고마워요 🙏', '좋은 말씀이네요!'], seed)
}
const pick = (a: string[], seed: number) => a[Math.abs(seed) % a.length]
