import { BULLETIN_SECTIONS, useBulletin } from './bulletin'
import { useModalClose } from '../ui/useModalClose'

/** 사랑홀 로비 계단 옆 게시판 클릭/상호작용 시 열리는 안내 모달 (웹페이지 연결 지원) */
export default function BulletinPanel() {
  const openTab = useBulletin((s) => s.openTab)
  const close = useBulletin((s) => s.close)
  const setTab = useBulletin((s) => s.setTab)

  useModalClose(close, !!openTab)

  if (!openTab) return null
  const current = BULLETIN_SECTIONS.find((s) => s.id === openTab) ?? BULLETIN_SECTIONS[0]

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label="교회 안내 게시판" onClick={close}>
      <div className="card" onClick={(e) => e.stopPropagation()}>
        <h2>📋 교회 안내 게시판</h2>
        <div className="sub">사랑홀 로비 계단 옆 안내 보드</div>

        <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
          {BULLETIN_SECTIONS.map((s) => {
            const on = s.id === current.id
            return (
              <button
                key={s.id}
                onClick={() => setTab(s.id)}
                aria-pressed={on}
                style={{
                  flex: 1, border: 0, borderRadius: 10, padding: '8px 6px', fontSize: 13, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer',
                  background: on ? 'var(--ink)' : 'var(--sand)', color: on ? '#fff' : 'var(--ink)',
                }}
              >
                {s.emoji} {s.label}
              </button>
            )
          })}
        </div>

        <div style={{ background: 'var(--cream)', borderRadius: 12, padding: 14 }}>
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 4 }}>{current.title}</div>
          <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 10 }}>{current.subtitle}</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {current.items.map((item) => (
              <div key={item.heading} style={{ background: '#fffaf2', borderRadius: 10, padding: '10px 12px', border: '1px solid var(--sand)' }}>
                <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 2 }}>{item.heading}</div>
                <div style={{ fontSize: 12, color: 'var(--brown)', lineHeight: 1.5 }}>{item.detail}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="row">
          {current.url ? (
            <a
              className="btn p"
              href={current.url}
              target="_blank"
              rel="noopener noreferrer"
              style={{ textAlign: 'center', textDecoration: 'none' }}
            >
              🌐 안내 웹페이지 열기
            </a>
          ) : (
            <button className="btn s" disabled style={{ opacity: 0.7, cursor: 'default' }}>
              🌐 웹페이지 링크 연결 준비 중
            </button>
          )}
          <button className="btn s" onClick={close}>닫기</button>
        </div>
      </div>
    </div>
  )
}
