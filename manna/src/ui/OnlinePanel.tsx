/** 오른쪽 접속자 목록 패널 — 전체 접속자 (방 무관) + 메시지/통화 */
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useProfile } from '../state/profile'
import { isPreview } from '../state/previewData'
import { useDm } from '../world/rooms/feat/sojeong/chat/dm'

export interface OnlineUser { id: string; nickname: string }

/** 전체 접속자 목록 — 다른 컴포넌트에서도 사용 */
let _globalUsers: OnlineUser[] = []
export function getGlobalOnlineUsers(): OnlineUser[] { return _globalUsers }

const toggle: React.CSSProperties = {
  position: 'fixed', right: 10, top: 56, zIndex: 90,
  background: 'rgba(42,31,26,.85)', color: '#fff', border: 'none',
  borderRadius: 10, padding: '5px 10px', fontSize: 12, fontWeight: 700,
  cursor: 'pointer', fontFamily: "'Noto Sans KR', sans-serif",
  backdropFilter: 'blur(6px)',
}
const panel: React.CSSProperties = {
  position: 'fixed', right: 10, top: 88, zIndex: 90, width: 170,
  background: 'rgba(42,31,26,.9)', borderRadius: 14, padding: '12px 14px',
  color: '#fff', fontSize: 13, fontFamily: "'Noto Sans KR', sans-serif",
  backdropFilter: 'blur(10px)', maxHeight: '50vh', overflowY: 'auto',
}
const dot: React.CSSProperties = {
  display: 'inline-block', width: 7, height: 7, borderRadius: '50%',
  background: '#5cd85c', marginRight: 6, verticalAlign: 'middle',
}
const row: React.CSSProperties = {
  padding: '4px 0', borderBottom: '1px solid rgba(255,255,255,.1)',
  whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
}

export default function OnlinePanel() {
  const [open, setOpen] = useState(false)
  const [others, setOthers] = useState<OnlineUser[]>([])
  const myNick = useProfile((s) => s.profile?.nickname ?? '나')
  const myId = useProfile((s) => s.profile?.id ?? '')
  const preview = isPreview(import.meta.env)

  useEffect(() => {
    if (preview) return

    const channel = supabase.channel('global-presence', {
      config: { presence: { key: myId || 'anon' } },
    })

    channel.on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState<{ nickname: string }>()
      const users: OnlineUser[] = []
      for (const [key, entries] of Object.entries(state)) {
        if (key === myId) continue
        for (const e of entries) {
          if (e.nickname) users.push({ id: key, nickname: e.nickname })
        }
      }
      _globalUsers = users
      setOthers(users)
    })

    channel.subscribe((status: string) => {
      if (status === 'SUBSCRIBED') {
        channel.track({ nickname: myNick })
      }
    })

    return () => {
      void channel.unsubscribe()
      void supabase.removeChannel(channel)
    }
  }, [myId, myNick, preview])

  // 닉네임이 바뀌면 다시 track
  useEffect(() => {
    if (preview || !myId) return
    const ch = supabase.getChannels().find((c) => c.topic === 'realtime:global-presence')
    if (ch) void (ch as any).track({ nickname: myNick })
  }, [myNick, myId, preview])

  const count = others.length + 1

  return (
    <>
      <button style={toggle} onClick={() => setOpen(!open)}>
        <span style={dot} />{count}명 접속 중
      </button>
      {open && (
        <div style={panel}>
          <div style={{ fontWeight: 700, marginBottom: 8, fontSize: 12, color: '#c8a96e' }}>
            접속자 ({count}명)
          </div>
          <div style={row}>
            <span style={dot} />{myNick} (나)
          </div>
          {others.map((p) => (
            <div key={p.id} style={{ ...row, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span><span style={dot} />{p.nickname}</span>
              <button
                onClick={() => { setOpen(false); useDm.getState().open({ id: p.id, nickname: p.nickname }) }}
                style={{
                  background: 'rgba(255,255,255,.15)', border: 'none', borderRadius: 6,
                  padding: '2px 8px', fontSize: 11, color: '#c8a96e', cursor: 'pointer',
                  fontFamily: 'inherit', fontWeight: 700,
                }}
              >💬</button>
            </div>
          ))}
          {others.length === 0 && (
            <div style={{ color: '#a09080', fontSize: 12, padding: '8px 0' }}>
              아직 다른 사람이 없어요
            </div>
          )}
        </div>
      )}
    </>
  )
}
