/** 🏠 개인 방 — 약도 미표시, 순간이동으로만 입장 */
import { useState } from 'react'
import { useProfile } from '../state/profile'
import { useModalClose } from './useModalClose'
import { toast } from './Toast'

export default function PersonalRoom() {
  const [open, setOpen] = useState(false)
  const nickname = useProfile((s) => s.profile?.nickname ?? '손님')
  useModalClose(() => setOpen(false), open)

  if (!open) return null

  return (
    <div className="modal" onPointerDown={(e) => e.target === e.currentTarget && setOpen(false)}>
      <div className="card">
        <h2>🏠 {nickname}의 개인 방</h2>
        <div className="sub">조용히 기도하거나 쉴 수 있는 공간이에요</div>
        <div style={{
          background: 'linear-gradient(135deg, #f6efe2, #e8dfd0)',
          borderRadius: 14, padding: 24, textAlign: 'center', margin: '12px 0',
        }}>
          <div style={{ fontSize: 48, marginBottom: 8 }}>🕯️</div>
          <div style={{ fontSize: 15, fontWeight: 700 }}>개인 기도실</div>
          <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 4 }}>이곳은 나만의 공간입니다</div>
        </div>
        <div style={{ fontSize: 13, lineHeight: 1.7, color: 'var(--muted)', padding: '0 4px' }}>
          • 다른 사람에게 보이지 않아요<br/>
          • 약도에 표시되지 않아요<br/>
          • ☰ 메뉴에서만 올 수 있어요
        </div>
        <div className="row">
          <button className="btn s" onClick={() => setOpen(false)}>닫기</button>
          <button className="btn p" onClick={() => { setOpen(false); toast('🕯️ 개인 방에서 조용히 기도합니다...') }}>여기서 기도하기</button>
        </div>
      </div>
    </div>
  )
}

export function usePersonalRoom() {
  return {
    show: () => {
      const el = document.getElementById('personal-room-trigger')
      if (el) el.click()
    },
  }
}
