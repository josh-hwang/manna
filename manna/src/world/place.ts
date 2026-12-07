import { CHURCH, type RoomId } from '../config/church'
import type { Pose } from '../state/player'
import { inSeminar } from './rooms/duranno/layout'
import { outsideArea } from './rooms/outside/layout'
import { sarang2FArea } from './rooms/sarang2f/layout'
import { passArea } from './rooms/cafepass/layout'
import { hpArea } from './rooms/feat/sojeong/hpstair/layout'
import { ssArea } from './rooms/feat/sojeong/sarangstair/layout'
import { b2Area } from './rooms/b2/layout'
import { seongyoArea } from './rooms/seongyo/layout'

/** 영역이 다른 층이면 그 층 표시 (사랑홀 2층 방 안의 3층 단) */
const AREA_FLOOR: Record<string, string> = { '사랑홀 3층': '3F', 계단참: 'B1', 'B1 출입문': 'B1', '두란노홀 · 큐티나눔방 앞': 'B1', '두란노홀 문': 'B1', '큐티나눔방 문': 'B1', 두란노홀: 'B1', 큐티나눔방: 'B1' }

/** 방 안의 영역 이름 (HUD 라벨을 바꾼다): 2F 카페 안의 41 세미나실, 바깥 영역, 사랑홀 3층 단, B2 영역 */
export function areaOf(room: RoomId, pos: [number, number]): string | undefined {
  if (room === 'duranno2f' && inSeminar(pos[0], pos[1])) return '41 세미나실'
  if (room === 'outside') return outsideArea(pos[0], pos[1])
  if (room === 'sanctuary2f') return sarang2FArea(pos[0], pos[1])
  if (room === 'cafepass') return passArea(pos[0], pos[1])
  if (room === 'hpstair') return hpArea(pos[0], pos[1])
  if (room === 'sarangstair') return ssArea(pos[0], pos[1])
  if (room === 'b2') return b2Area(pos[0], pos[1])
  if (room === 'seongyo') return seongyoArea(pos[0], pos[1])
  return undefined
}

/**
 * 왼쪽 위 장소 표시 (<b>tag</b>name).
 * 사랑홀 앉음 '예배 중·사랑홀 회중석', 강단 앞 무릎 '기도 중·사랑홀 강단 앞',
 * 커피숍 QT '<b>QT 중</b>원형커피숍' / 양육 '<b>양육 중</b>테이블 n', 영역(areaOf)이 있으면 '<b>층</b>영역', 그 밖에는 '<b>층</b>방 이름'.
 */
export function placeLabel(
  room: RoomId,
  pose: Pose,
  extra?: { table?: number; qt?: boolean; area?: string },
): { tag: string; name: string } {
  const r = CHURCH.rooms[room]
  if (room === 'sanctuary' && pose === 'sit') return { tag: '예배 중', name: '사랑홀 회중석' }
  if (room === 'sanctuary2f' && pose === 'sit') return { tag: '예배 중', name: '사랑홀 2층 회중석' }
  if (room === 'sanctuary' && pose === 'kneel') return { tag: '기도 중', name: '사랑홀 강단 앞' }
  if (room === 'cafe' && extra?.table) return { tag: '양육 중', name: `테이블 ${extra.table}` }
  if (room === 'cafe' && extra?.qt) return { tag: 'QT 중', name: r.name }
  return { tag: (extra?.area && AREA_FLOOR[extra.area]) || r.floorLabel, name: extra?.area ?? r.name }
}
