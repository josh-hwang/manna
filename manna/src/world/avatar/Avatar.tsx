import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import type { DrinkId } from '../../cafe/drinks'
import { EMOTES, type Emote } from '../../state/player'
import { SpeechBubble } from '../SpeechBubble'
import { useProfile } from '../../state/profile'
import { blockyCharacter, bodyPose, disposeCharacter, emotePose, walkPose, type AvatarLook } from './blocky'
import { adjustGuitar, equipBagAccessory, equipHandAccessory, equipHeadAccessory, holdAccessoryArm } from './accessories'
import { holdArm, holdCup } from './cup'
import { MoodIcon } from './MoodIcon'
import { EXTRA_OUTFITS, OUTFIT_PATTERN_BY_ID, type EquippedCustom, type HeadItemId } from './wardrobe'

export type { AvatarLook } from './blocky'
export { defaultLook } from './blocky'

const FALLBACK = { body: '#8fa3b8', accent: '#5b6f84' } // 'basic'

const bubble: React.CSSProperties = {
  background: 'rgba(255,253,249,.9)', borderRadius: 999, padding: '3px 9px', fontSize: 12,
  fontWeight: 700, color: '#2d2620', whiteSpace: 'nowrap', boxShadow: '0 2px 8px rgba(0,0,0,.25)',
  fontFamily: "'Noto Sans KR', sans-serif", pointerEvents: 'none', userSelect: 'none',
}
const meBadge: React.CSSProperties = {
  display: 'inline-block', background: '#2a1f1a', color: '#ffd27a', borderRadius: 999,
  padding: '0 6px', marginRight: 5, fontSize: 11,
}

/** 자세별 머리 꼭대기 높이 · 그 위로 더 솟는 머리 장식 높이 · 머리와 이름표 사이 (사용자 요청으로 0.35 → 0.2) */
const HEAD_TOP = { stand: 1.85, sit: 1.76, kneel: 1.53 }
const HEAD_LIFT: Partial<Record<HeadItemId, number>> = { sprout: 0.12, beret: 0.08, beanie: 0.27, halo: 0.17 }
const LABEL_GAP = 0.2
export const labelY = (pose: keyof typeof HEAD_TOP, head?: HeadItemId) => HEAD_TOP[pose] + (head ? HEAD_LIFT[head] ?? 0 : 0) + LABEL_GAP

export interface AvatarProps {
  nickname: string
  outfitId: string
  look: AvatarLook
  position: [number, number]
  facing: number
  walking: boolean
  /** 닉네임 앞에 붙는 이모지 (Task 9: 👑/🙏) */
  badges?: string
  isMe?: boolean
  /** 기도실 방석 위 무릎 꿇기 자세 */
  kneeling?: boolean
  /** 의자·소파에 앉은 자세 (무릎 굽혀 앉기, 손은 무릎 위) */
  sitting?: boolean
  /** 원형커피숍에서 받은 음료 → 오른손에 컵 */
  drink?: DrinkId | null
  /** 아바타 모션(아멘·기도·찬양·샬롬) */
  emote?: Emote | null
  /** 근접 1인칭 시점에서 닉네임 말풍선이 정면 시야를 가리지 않도록 숨김 */
  hideLabel?: boolean
  /** 머리 위 말풍선 글 */
  say?: string
  /** 추가 커스터마이징 (헤어·손 소품·가방·머리 장식·추가 의복·오늘의 기분) */
  custom?: EquippedCustom
}

/** 블록 캐릭터 하나 (레퍼런스 player 그룹: 캐릭터 + 내 것은 발밑 금색 링) */
export function Avatar({ nickname, outfitId, look, position, facing, walking, badges, isMe, kneeling, sitting, drink, emote, hideLabel, say, custom }: AvatarProps) {
  const effectiveOutfitId = custom?.clothes ?? outfitId
  const outfit = useProfile((s) => s.outfits.find((o) => o.id === effectiveOutfitId))
    ?? EXTRA_OUTFITS.find((o) => o.id === effectiveOutfitId)
  const body = outfit?.body_color ?? FALLBACK.body
  const accent = outfit?.accent_color ?? FALLBACK.accent
  const pattern = OUTFIT_PATTERN_BY_ID[effectiveOutfitId] ?? 'robe'
  const hair = custom?.hairColor ?? look.hair
  const hairStyle = custom?.hair ?? look.hairStyle
  const handAcc = custom?.hand
  const bagAcc = custom?.bag
  const headAcc = custom?.head
  const pose = kneeling ? 'kneel' : sitting ? 'sit' : 'stand'
  const mood = custom?.mood && custom.mood !== 'none' ? custom.mood : null
  const ch = useMemo(
    () => blockyCharacter({ ...look, hair, hairStyle }, { body, accent, pattern }),
    // look 객체가 매 렌더 새로 와도 값이 같으면 다시 만들지 않는다
    [look.face, look.skin, hair, look.long, look.fringe, look.pants, hairStyle, body, accent, pattern],
  )
  useEffect(() => () => disposeCharacter(ch), [ch])

  const anim = useRef({ walkT: 0, emoteT: 0, amt: 0 })
  useEffect(() => {
    bodyPose(ch, pose)
    if (emote) emotePose(ch, emote, anim.current.emoteT, !!kneeling, !!sitting)
    else {
      if (drink && !kneeling) holdArm(ch)
      if (handAcc && handAcc !== 'none' && !kneeling) holdAccessoryArm(ch)
    }
  }, [ch, pose, kneeling, sitting, drink, emote, handAcc])
  useEffect(() => {
    holdCup(ch, drink ?? null)
  }, [ch, drink])
  useEffect(() => {
    equipHandAccessory(ch, handAcc)
    equipBagAccessory(ch, bagAcc)
    equipHeadAccessory(ch, headAcc)
    adjustGuitar(ch, !!sitting && !kneeling, !!emote)
  }, [ch, handAcc, bagAcc, headAcc, sitting, kneeling, emote])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const a = anim.current
    if (emote) {
      a.emoteT += dt
      emotePose(ch, emote, a.emoteT, !!kneeling, !!sitting)
      return
    }
    if (kneeling || sitting) return
    if (walking) a.walkT += dt * 11
    a.amt = walking ? 1 : 0
    ch.userData.body.position.y = walking ? Math.abs(Math.sin(a.walkT)) * 0.03 : 0
    walkPose(ch, a.walkT * 0.55, a.amt)
    if (drink) holdArm(ch) // 컵 든 팔은 흔들지 않는다
    if (handAcc && handAcc !== 'none') holdAccessoryArm(ch)
  })
  const emoteMeta = emote ? EMOTES.find((m) => m.id === emote) : null

  return (
    <group position={[position[0], 0, position[1]]} rotation-y={facing}>
      <primitive object={ch} />
      {isMe && (
        <mesh rotation-x={-Math.PI / 2} position-y={0.02}>
          <ringGeometry args={[0.36, 0.44, 32]} />
          <meshBasicMaterial color={0xffd27a} transparent opacity={0.85} />
        </mesh>
      )}
      {(!hideLabel || say) && (
        <Html position={[0, labelY(pose, headAcc), 0]} center zIndexRange={[1, 0]} style={{ pointerEvents: 'none' }}>
          {/* 말풍선·표현이 같이 뜨면 이름표는 그대로 두고 위로 쌓는다 (얼굴을 가리지 않게) */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, transform: hideLabel ? undefined : 'translateY(calc(-50% + 12px))' }}>
            {say && <SpeechBubble text={say} />}
            {!hideLabel && emoteMeta && (
              <div style={{ ...bubble, background: '#2a1f1a', color: '#ffd27a', fontSize: 11, padding: '2px 8px' }}>
                {emoteMeta.emoji} {emoteMeta.label}
              </div>
            )}
            {!hideLabel && <div className="nametag" style={bubble}>
              {mood && <div className="mood-float"><MoodIcon id={mood} size={30} /></div>}
              {isMe && <span style={meBadge}>나</span>}
              {badges ? `${badges} ` : ''}
              {nickname}
            </div>}
          </div>
        </Html>
      )}
    </group>
  )
}
