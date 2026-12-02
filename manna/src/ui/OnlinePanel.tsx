/** 오른쪽 접속자 목록 패널 */
import { useState } from 'react'
import { usePeers, type PeerState } from '../net/presence'
import { useProfile } from '../state/profile'

const toggle: React.CSSProperties = {
  position: 'fixed', right: 10, top: 50, zIndex: 90,
  background: 'rgba(42,31,26,.85)', color: '#fff', border: 'none',
  borderRadius: 10, padding: '6px 10px', fontSize: 13, fontWeight: 700,
  cursor: 'pointer', fontFamily: "'Noto Sans KR', sans-serif",
  backdropFilter: 'blur(6px)',
}
const panel: React.CSSProperties = {
  position: 'fixed', right: 10, top: 90, zIndex: 90, width: 180,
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
  const peers = usePeers((s) => s.peers)
  const myNick = useProfile((s) => s.profile?.nickname ?? '나')

  const allPeers = Object.values(peers) as PeerState[]
  const online = allPeers.filter((p) => p.nickname)
  const count = online.length + 1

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
          {online.map((p) => (
            <div key={p.id} style={row}>
              <span style={dot} />{p.nickname}
            </div>
          ))}
          {online.length === 0 && (
            <div style={{ color: '#a09080', fontSize: 12, padding: '8px 0' }}>
              아직 다른 사람이 없어요
            </div>
          )}
        </div>
      )}
    </>
  )
}
