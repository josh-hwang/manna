/** 💬 말하기: 인사 한 번에 누르기 + 직접 쓰기 → 머리 위 말풍선 (같은 공간 사람 모두에게 보인다) */
import { useEffect, useState } from 'react'
import { usePlayer } from '../state/player'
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
  // 방을 옮기면 하던 말은 지운다
  useEffect(() => useSpeech.getState().clear(), [room])
  return (
    <div className="speechbar" onPointerDown={(e) => e.stopPropagation()}>
      {open && (
        <div className="speechpanel" role="group" aria-label="말풍선으로 말하기">
          <div className="greets">
            {GREETINGS.map((g) => <button key={g} type="button" onClick={() => speak(g)}>{g}</button>)}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); if (speak(text)) setText('') }}>
            <input
              value={text} maxLength={SAY_MAX} placeholder="이 공간 모두에게 말하기" aria-label="말풍선 내용"
              onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false) }}
            />
            <button type="submit">말하기</button>
          </form>
        </div>
      )}
      <button type="button" className="speechtoggle" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? '✕ 닫기' : '💬 말하기'}</button>
    </div>
  )
}
