import { EMOTES, usePlayer, type Emote } from '../state/player'
import { toast } from './Toast'

/** 아바타 표현 모션 버튼 바 (아멘 · 기도 · 찬양 · 샬롬) */
export default function EmoteBar() {
  const emote = usePlayer((s) => s.emote)
  const viewMode = usePlayer((s) => s.viewMode)
  const onPick = (id: Emote, label: string, emoji: string) => {
    const next = emote === id ? null : id
    usePlayer.getState().triggerEmote(id)
    if (next) {
      toast(viewMode === 'first' ? `${emoji} ${label} 모션 중 (3인칭 보기: V)` : `${emoji} ${label} 모션 중`)
    }
  }
  return (
    <div className="emotebar" role="group" aria-label="아바타 모션">
      {EMOTES.map((m) => {
        const active = emote === m.id
        return (
          <button
            key={m.id}
            className={active ? 'on' : undefined}
            aria-pressed={active}
            onClick={() => onPick(m.id, m.label, m.emoji)}
          >
            {m.emoji} {m.label}
          </button>
        )
      })}
    </div>
  )
}
