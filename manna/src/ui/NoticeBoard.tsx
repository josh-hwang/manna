/** 📢 공지사항 — 교회 소식/행사 안내 */
import { useState } from 'react'
import { useModalClose } from './useModalClose'

const NOTICES = [
  { id: 1, title: '🎄 성탄절 특별예배 안내', body: '12월 25일(수) 오전 11시, 사랑홀에서 성탄절 특별예배가 진행됩니다. 모든 성도님을 초대합니다.', date: '2026-12-20' },
  { id: 2, title: '🙏 송년 감사예배', body: '12월 31일(화) 오후 10시, 사랑홀에서 송년 감사예배를 드립니다. 함께 한 해를 돌아보며 감사드립시다.', date: '2026-12-20' },
  { id: 3, title: '📖 2027 성경통독 모집', body: '새해 성경통독 모임을 모집합니다. 원형커피숍 QT 테이블에서 매일 함께 말씀을 나눠요.', date: '2026-12-15' },
  { id: 4, title: '☕ 카페 봉사자 모집', body: '원형커피숍에서 주일 카페 봉사해 주실 분을 찾습니다. 관심 있으신 분은 안내데스크로 문의해 주세요.', date: '2026-12-10' },
]

export default function NoticeBoard() {
  const [open, setOpen] = useState(false)
  useModalClose(() => setOpen(false), open)

  return (
    <>
      {open && (
        <div className="modal" onPointerDown={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div className="card qt">
            <h2>📢 공지사항</h2>
            <div className="sub">양재 온누리교회 소식</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {NOTICES.map((n) => (
                <div key={n.id} style={{
                  background: 'var(--paper)', border: '1px solid var(--wood-light)',
                  borderRadius: 10, padding: '10px 12px',
                }}>
                  <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{n.title}</div>
                  <div style={{ fontSize: 13, lineHeight: 1.6, color: 'var(--ink)' }}>{n.body}</div>
                  <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>{n.date}</div>
                </div>
              ))}
            </div>
            <div className="row">
              <button className="btn s" onClick={() => setOpen(false)}>닫기</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export function useNoticeBoard() {
  return { show: () => document.dispatchEvent(new Event('notice-open')) }
}
