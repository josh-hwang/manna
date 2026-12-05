/** 📊 관리자 대시보드 — 접속 통계, 기도제목 관리 */
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { isPreview } from '../state/previewData'
import { usePeers, type PeerState } from '../net/presence'
import { useModalClose } from './useModalClose'

interface Stats {
  totalProfiles: number
  todayPrayers: number
  totalLetters: number
}

let _setOpen: ((v: boolean) => void) | null = null
export const useAdminDashboard = {
  show: () => _setOpen?.(true),
}

export default function AdminDashboard() {
  const [open, setOpen] = useState(false)
  const [stats, setStats] = useState<Stats>({ totalProfiles: 0, todayPrayers: 0, totalLetters: 0 })
  const [loading, setLoading] = useState(false)
  const peers = usePeers((s) => s.peers)
  const onlineCount = (Object.values(peers) as PeerState[]).length + 1

  useEffect(() => { _setOpen = setOpen; return () => { _setOpen = null } }, [])
  useModalClose(() => setOpen(false), open)

  useEffect(() => {
    if (!open || isPreview(import.meta.env)) return
    setLoading(true)
    Promise.all([
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase.from('tree_letters').select('id', { count: 'exact', head: true }).eq('color', 99),
      supabase.from('tree_letters').select('id', { count: 'exact', head: true }),
    ]).then(([profiles, prayers, letters]) => {
      setStats({
        totalProfiles: profiles.count ?? 0,
        todayPrayers: prayers.count ?? 0,
        totalLetters: letters.count ?? 0,
      })
      setLoading(false)
    })
  }, [open])

  if (!open) return null

  return (
    <div className="modal" onPointerDown={(e) => e.target === e.currentTarget && setOpen(false)}>
      <div className="card qt">
        <h2>📊 관리자 대시보드</h2>
        <div className="sub">만나 메타버스 현황</div>

        {loading ? <div className="sub">불러오는 중...</div> : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, margin: '12px 0' }}>
            {[
              { label: '현재 접속', value: `${onlineCount}명`, icon: '🟢' },
              { label: '총 가입자', value: `${stats.totalProfiles}명`, icon: '👤' },
              { label: '기도제목', value: `${stats.todayPrayers}건`, icon: '🙏' },
              { label: '트리 편지', value: `${stats.totalLetters}통`, icon: '🎄' },
            ].map((s) => (
              <div key={s.label} style={{
                background: 'var(--paper)', border: '1px solid var(--wood-light)',
                borderRadius: 12, padding: '14px 12px', textAlign: 'center',
              }}>
                <div style={{ fontSize: 24 }}>{s.icon}</div>
                <div style={{ fontSize: 20, fontWeight: 700, margin: '4px 0' }}>{s.value}</div>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>{s.label}</div>
              </div>
            ))}
          </div>
        )}

        <div className="row">
          <button className="btn s" onClick={() => setOpen(false)}>닫기</button>
        </div>
      </div>
    </div>
  )
}
