/**
 * Information 데스크 안내 직원에게 묻기 (소정 작업, 사용자 요청: '사랑홀이 어디에요?' 하면 길을 알려준다).
 * 교회 지도(CHURCH 방·문)로 바로 답한다 — 인터넷·AI 서버 없이. 순수 함수라 three·React 없이 테스트한다.
 */
import { CHURCH, type RoomId } from '../../../../../config/church'
import { GUIDE_DESTINATIONS, findRoomRoute } from '../../../../guide'

export interface DeskAnswer {
  text: string
  /** 길 안내를 시작할 수 있는 목적지 */
  go?: { room: RoomId; label: string }
}

interface Place { room: RoomId; label: string; floor: string; words: string[]; note?: string }

const floorOf = (room: RoomId) => CHURCH.rooms[room].floorLabel ?? ''
/** 길잡이 목적지 + 소정 작업 방 + 자주 묻는 말(화장실·커피·밥·주차·셔틀·기도·QT) */
export const PLACES: Place[] = [
  ...GUIDE_DESTINATIONS.map((d): Place => ({ room: d.room, label: d.label, floor: d.floor, words: [d.label.replace(/\s/g, '')] })),
  { room: 'onyu', label: '온유홀', floor: 'B1', words: ['온유홀', '온유'] },
  { room: 'mideum', label: '믿음홀', floor: 'B1', words: ['믿음홀', '믿음'] },
  { room: 'kumnuri', label: '꿈누리홀', floor: 'B1', words: ['꿈누리홀', '꿈누리'] },
  { room: 'hpstair', label: '화평홀 옆 계단', floor: 'B1', words: ['계단', '계단실'] },
  { room: 'sanctuary', label: '사랑홀', floor: '1F', words: ['본당', '예배당', '예배', '찬양', '설교'], note: '예배는 사랑홀에서 드려요. 장의자 줄 끝에서 "이 줄에 앉기"를 누르면 앉을 수 있어요.' },
  { room: 'sanctuary', label: '사랑홀', floor: '1F', words: ['기도'], note: '강단 앞에서 무릎 꿇고 기도할 수 있어요.' },
  { room: 'sanctuary', label: '꿈아이홀 · 사랑홀', floor: '1F', words: ['꿈아이홀', '꿈아이'] },
  { room: 'cafe', label: '원형커피숍', floor: 'B1', words: ['커피', '카페', '음료', '원형', 'qt', '큐티'], note: '커피숍에서 커피도 마시고 QT도 할 수 있어요.' },
  { room: 'trinity', label: '트리니티 학생식당', floor: 'B2', words: ['식당', '밥', '점심', '저녁', '학생식당'] },
  { room: 'duranno', label: '두란노 서점', floor: '1F', words: ['서점', '책', '두란노'] },
  { room: 'outside', label: '지상주차장 · 광장', floor: '1F', words: ['주차', '주차장', '셔틀', '버스', '광장', '트리', '밖', '바깥', '출구'], note: '노란 셔틀버스 두 대도 지상주차장에 있어요.' },
  { room: 'b2parking', label: 'B2주차장', floor: 'B2', words: ['지하주차장', 'b2주차장'] },
  { room: 'foyer', label: '화평홀·기쁨홀 로비 화장실', floor: 'B1', words: ['화장실', '자판기'], note: '화장실은 이 로비 북쪽 복도 서쪽 끝이에요. 자판기도 그 옆에 있어요.' },
  { room: 'jds', label: 'JDS홀', floor: 'B2', words: ['jds'] },
]

const norm = (s: string) => s.toLowerCase().replace(/\s/g, '')
/** 질문에서 가장 길게 맞는 말을 고른다 ('사랑홀 로비' 가 '사랑홀' 보다 먼저) */
export function findPlace(q: string): Place | null {
  const t = norm(q)
  let best: Place | null = null, len = 0
  for (const p of PLACES) for (const w of p.words) {
    const k = norm(w)
    if (k && t.includes(k) && k.length > len) { best = p; len = k.length }
  }
  return best
}

/** 지나가는 방 이름 줄 (같은 이름이 이어지면 한 번만) */
export function routeText(from: RoomId, to: RoomId, fromPos?: [number, number]): string[] {
  const steps = findRoomRoute(from, to, fromPos)
  const names: string[] = []
  for (const s of steps) {
    const n = `${floorOf(s.to)} ${CHURCH.rooms[s.to].name}`.trim()
    if (names[names.length - 1] !== n) names.push(n)
  }
  return names
}

export function answer(q: string, here: RoomId = 'foyer', pos?: [number, number]): DeskAnswer {
  const t = norm(q)
  if (!t) return { text: '궁금한 곳을 말씀해 주세요. 예: "사랑홀이 어디에요?"' }
  const p = findPlace(q)
  if (p) {
    const isHere = p.room === here
    const head = isHere ? `${p.label}은(는) 바로 이 층(${p.floor}) 여기예요.` : `${p.label}은(는) ${p.floor}에 있어요.`
    const names = isHere ? [] : routeText(here, p.room, pos)
    const way = names.length ? ` 여기서 ${names.join(' → ')} 순서로 가시면 돼요.` : ''
    const tail = isHere ? '' : ' 아래 "길 안내 시작"을 누르시면 바닥 화살표로 안내해 드릴게요.'
    return { text: `${head}${way}${p.note ? ` ${p.note}` : ''}${tail}`, go: isHere ? undefined : { room: p.room, label: p.label } }
  }
  if (/안녕|하이|hello|hi/.test(t)) return { text: '안녕하세요, 환영합니다~ 어디를 찾으세요?' }
  if (/고마|감사|thank/.test(t)) return { text: '천만에요! 좋은 시간 보내세요 😊' }
  if (/어디|가는길|길|위치|찾/.test(t)) return { text: '어느 곳을 찾으시는지 이름을 말씀해 주세요. 예: 사랑홀, 원형커피숍, 화장실, 식당, 주차장, 온유홀' }
  return { text: '죄송해요, 그건 아직 잘 몰라요. 교회 안 장소(예: 사랑홀, 커피숍, 화장실, 식당, 주차장, 서점)를 물어봐 주시면 길을 알려 드릴게요.' }
}
