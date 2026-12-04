/**
 * 🙌 표현하기 (사용자 요청: 말하기 + 아멘·기도·찬양·샬롬 몸짓을 한 버튼에): 몸짓 · 인사 한 번에 누르기 · 직접 쓰기 → 머리 위 말풍선
 * (같은 공간 사람 모두에게 보인다)
 */
import { useEffect, useState } from 'react'
import { EMOTES, usePlayer } from '../state/player'
import { toast } from './Toast'
import { npcReply, npcsIn } from '../world/rooms/feat/sojeong/npc/npcs'
import { SAY_MAX, nearest, useSpeech } from '../world/speech'

export const GREETINGS = ['안녕하세요 😊', '샬롬! 👋', '반가워요!', '축복합니다 💛', '기도할게요 🙏']

export function speak(text: string): boolean {
  if (!useSpeech.getState().say(text)) return false
  const { room, pos, emote, pose, triggerEmote } = usePlayer.getState()
  // 인사말이면 손도 흔든다
  if (/안녕|샬롬|반가/.test(text) && emote !== 'shalom' && pose === 'stand') triggerEmote('shalom')
  const n = nearest(npcsIn(room), pos)
  if (n) {
    setTimeout(() => {
      if (usePlayer.getState().room === room) useSpeech.getState().npcSay(n.id, npcReply(text, 'text', Math.floor(Date.now() / 1000)))
    }, 1100)
  }
  return true
}

export default function SpeechBar() {
  const room = usePlayer((s) => s.room)
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const emote = usePlayer((s) => s.emote)
  const viewMode = usePlayer((s) => s.viewMode)
  // 방을 옮기면 하던 말은 지운다
  useEffect(() => useSpeech.getState().clear(), [room])
  return (
    <div className="speechbar" onPointerDown={(e) => e.stopPropagation()}>
      {open && (
        <div className="speechpanel" role="group" aria-label="표현하기: 몸짓 · 인사 · 말풍선">
          <div className="emotes" role="group" aria-label="아바타 몸짓">
            {EMOTES.map((m) => {
              const on = emote === m.id
              return (
                <button key={m.id} type="button" className={on ? 'on' : undefined} aria-pressed={on} onClick={() => {
                  usePlayer.getState().triggerEmote(m.id)
                  if (!on) toast(viewMode === 'first' ? `${m.emoji} ${m.label} 모션 중 (3인칭 보기: V)` : `${m.emoji} ${m.label} 모션 중`)
                }}>
                  {m.emoji} {m.label}
                </button>
              )
            })}
          </div>
          <div className="greets">
            {GREETINGS.map((g) => <button key={g} type="button" onClick={() => speak(g)}>{g}</button>)}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); if (speak(text)) setText('') }}>
            <input
              value={text} maxLength={SAY_MAX} placeholder="이 공간 모두에게 말하기" aria-label="말풍선 내용"
              onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false) }}
            />
            <button type="submit">보내기</button>
          </form>
        </div>
      )}
      <button type="button" className="speechtoggle" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? '✕ 닫기' : '🙌 표현하기'}</button>
    </div>
  )
}
