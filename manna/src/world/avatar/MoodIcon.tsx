/** 오늘의 기분 아이콘 (머리 위에 뜬다): 48×48 벡터 그림이라 어느 화면에서도 또렷하다. 흰 테두리로 어떤 배경에서도 보인다 */
import { useId, type ReactNode } from 'react'
import { PALETTE as P } from '../palette'
import type { MoodId } from './wardrobe'

type Mood = Exclude<MoodId, 'none'>
interface Art {
  /** 위 → 아래 색 변화 */
  tone: [string, string]
  /** 몸통 모양들: 흰 테두리를 먼저 두르고 tone 으로 채운다. round = 모서리를 둥글게 부풀리는 폭 */
  body: string[]
  round?: number
  /** 몸통 뒤 (빗줄기 · 햇살): 선 색과 모양 */
  lines?: { color: string; width: number; d: string }
  /** 몸통 위 얼굴 · 하이라이트 */
  over?: ReactNode
}

const oval = (cx: number, cy: number, rx: number, ry = rx) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0z`
const shine = (cx: number, cy: number, rx: number, ry: number, deg: number) => (
  <ellipse cx={cx} cy={cy} rx={rx} ry={ry} transform={`rotate(${deg} ${cx} ${cy})`} fill={P.moodWhite} opacity={0.6} />
)
const star = Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 ? 8.8 : 17.5, a = (i * Math.PI) / 5
  return `${(24 + r * Math.sin(a)).toFixed(1)} ${(25 - r * Math.cos(a)).toFixed(1)}`
}).join('L')
const rays = Array.from({ length: 8 }, (_, i) => {
  const a = (i * Math.PI) / 4
  return `M${(24 + 15.5 * Math.cos(a)).toFixed(1)} ${(24 + 15.5 * Math.sin(a)).toFixed(1)}L${(24 + 19 * Math.cos(a)).toFixed(1)} ${(24 + 19 * Math.sin(a)).toFixed(1)}`
}).join('')
const arc = (r: number) => `M${24 - r} 33a${r} ${r} 0 0 1 ${r * 2} 0`

const ART: Record<Mood, Art> = {
  smile: {
    tone: [P.moodYellow, P.moodAmber],
    body: [oval(24, 24, 18)],
    over: (
      <>
        <path d={oval(12.8, 28, 3, 2) + oval(35.2, 28, 3, 2)} fill={P.moodPink} opacity={0.85} />
        <path d={oval(17.5, 21, 2.2, 3.1) + oval(30.5, 21, 2.2, 3.1)} fill={P.moodInk} />
        <path d="M17 28.5Q24 36 31 28.5" fill="none" stroke={P.moodInk} strokeWidth={2.6} strokeLinecap="round" />
        {shine(16, 12.5, 5, 2.4, -32)}
      </>
    ),
  },
  heart: {
    tone: [P.moodRose, P.moodRed],
    body: ['M24 42C9 31 5 23.5 5 17C5 10.8 9.5 6.8 14.7 6.8C18.8 6.8 22.2 9 24 12.5C25.8 9 29.2 6.8 33.3 6.8C38.5 6.8 43 10.8 43 17C43 23.5 39 31 24 42Z'],
    over: shine(13.5, 14, 4.6, 2.8, -38),
  },
  cloud: {
    tone: [P.moodGreyLight, P.moodGreyDark],
    body: ['M13 29.5A8 8 0 0 1 12.6 13.5A11.8 11.8 0 0 1 34.6 12.6A8.6 8.6 0 0 1 35 29.5Z'],
    lines: { color: P.moodBlue, width: 3.2, d: 'M15.5 34.5L13.5 40M25 34.5L23 40M34.5 34.5L32.5 40' },
    over: shine(18.5, 11, 4.6, 2.2, -30),
  },
  star: { tone: [P.moodYellow, P.moodAmber], body: [`M${star}Z`], round: 4, over: shine(19.5, 19.5, 3.4, 1.8, -50) },
  sun: {
    tone: [P.moodYellow, P.moodOrange],
    body: [oval(24, 24, 11)],
    lines: { color: P.moodOrange, width: 4, d: rays },
    over: shine(19.8, 18.8, 3.6, 2, -38),
  },
  drop: {
    tone: [P.moodSky, P.moodBlueDark],
    body: ['M24 5C24 5 10 19.5 10 29A14 14 0 0 0 38 29C38 19.5 24 5 24 5Z'],
    round: 1.5,
    over: shine(17, 28, 2.4, 5.2, 14),
  },
  bang: {
    tone: [P.moodRose, P.moodRed],
    body: ['M24 5C28.8 5 31 8 30.5 12L28.2 26.5C27.6 30 20.4 30 19.8 26.5L17.5 12C17 8 19.2 5 24 5Z', oval(24, 38, 4.8)],
    over: shine(21.5, 13, 1.6, 4.6, -4),
  },
  bolt: { tone: [P.moodYellow, P.moodOrange], body: ['M28.5 5.5L12 26H22L18.5 42.5L36 20.5H26Z'], round: 3, over: shine(22, 16.5, 1.4, 5, 39) },
  cross: {
    tone: [P.moodGold, P.moodWood],
    body: ['M20 7.5H28V15.5H36.5V23.5H28V41H20V23.5H11.5V15.5H20Z'],
    round: 3,
    over: <path d="M21.2 9V14.8M13 17.2H21.2M21.2 25V38" fill="none" stroke={P.moodWhite} strokeWidth={1.8} strokeLinecap="round" opacity={0.6} />,
  },
  note: {
    tone: [P.moodLilac, P.moodViolet],
    body: [
      'M7.3 38.2A6.5 5 -20 1 1 19.5 33.8A6.5 5 -20 1 1 7.3 38.2Z',
      'M28.3 34.2A6.5 5 -20 1 1 40.5 29.8A6.5 5 -20 1 1 28.3 34.2Z',
      'M16.5 11.5L40.5 6.5V31H37V15.5L20 19V35H16.5Z',
    ],
    round: 1,
    over: shine(11.5, 34.5, 2.4, 1.3, -25),
  },
  rainbow: {
    tone: [P.moodWhite, P.moodMist],
    body: [oval(8.5, 34.5, 4.5) + oval(14, 33, 5) + oval(18, 35.5, 3.5), oval(39.5, 34.5, 4.5) + oval(34, 33, 5) + oval(30, 35.5, 3.5)],
  },
  fire: {
    tone: [P.moodOrange, P.moodRed],
    body: ['M25 4.5C27 12.5 38 17 38 29C38 38 31.5 43 24 43C16.5 43 10 38 10 29.5C10 23 13.5 19.5 15.5 15.5C17 18 18 19.5 19.8 20.5C19.5 14 21 8.5 25 4.5Z'],
    round: 1.5,
    over: <path d="M24.5 23C26 28 31 29.5 31 34.5C31 38.6 28 40.8 24 40.8C20 40.8 17 38.6 17 34.5C17 30 22.5 28.5 24.5 23Z" fill={P.moodYellow} />,
  },
}
const RAINBOW: [number, string][] = [[17.5, P.moodRose], [14.5, P.moodAmber], [11.5, P.moodGreen], [8.5, P.moodSky]]

export function MoodIcon({ id, size }: { id: Mood; size: number }) {
  const g = `mood${useId().replace(/:/g, '')}`
  const { tone, body, round = 0, lines, over } = ART[id]
  return (
    <svg data-mood={id} aria-hidden="true" width={size} height={size} viewBox="0 0 48 48" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block', overflow: 'visible' }}>
      <linearGradient id={g} gradientUnits="userSpaceOnUse" x1={0} y1={6} x2={0} y2={42}>
        <stop offset={0} stopColor={tone[0]} />
        <stop offset={1} stopColor={tone[1]} />
      </linearGradient>
      {/* 흰 테두리 */}
      <g fill={P.moodWhite} stroke={P.moodWhite} strokeWidth={round + 5}>
        {id === 'rainbow' && <path d={arc(13)} fill="none" strokeWidth={17} strokeLinecap="butt" />}
        {lines && <path d={lines.d} fill="none" strokeWidth={lines.width + 4.5} />}
        {body.map((d) => <path key={d} d={d} />)}
      </g>
      {id === 'rainbow' && RAINBOW.map(([r, c]) => <path key={r} d={arc(r)} fill="none" stroke={c} strokeWidth={3.3} strokeLinecap="butt" />)}
      {lines && <path d={lines.d} fill="none" stroke={lines.color} strokeWidth={lines.width} />}
      <g fill={`url(#${g})`} stroke={round ? `url(#${g})` : 'none'} strokeWidth={round}>
        {body.map((d) => <path key={d} d={d} />)}
      </g>
      {over}
    </svg>
  )
}
