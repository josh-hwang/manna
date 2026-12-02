/** 주보 (이번 주일 예배 순서 · 말씀 · 교회 소식 · 내 메모) + 받은 뒤 화면 위 [📄 주보] 버튼 */
import { BULLETIN_SECTIONS } from '../../../../../bulletin/bulletin'
import { useModalClose } from '../../../../../ui/useModalClose'
import { VERSES } from '../../../sarang/textures'
import { sundayLabel, useJubo } from './jubo'

const ORDER: [string, string][] = [
  ['예배로의 부름', '다 같이'],
  ['찬양', '찬양팀'],
  ['대표 기도', '맡은 이'],
  ['성경 봉독', VERSES[0][1]],
  ['말씀', '“나를 따르라”'],
  ['봉헌 · 광고', ''],
  ['축도', ''],
]

export default function JuboPanel() {
  const has = useJubo((s) => s.has)
  const open = useJubo((s) => s.open)
  const hide = useJubo((s) => s.hide)
  const note = useJubo((s) => s.note)
  const setNote = useJubo((s) => s.setNote)
  useModalClose(hide, open)
  const news = BULLETIN_SECTIONS.flatMap((s) => s.items.slice(0, 1).map((i) => `${s.emoji} ${i.heading} — ${i.detail}`))

  return (
    <>
      {has && !open && (
        <button
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => useJubo.getState().show()}
          style={{
            position: 'fixed', top: 62, left: 262, zIndex: 3, border: 0, borderRadius: 999, padding: '8px 13px', fontSize: 14, fontWeight: 700,
            fontFamily: 'inherit', cursor: 'pointer', background: 'rgba(255,250,242,.95)', color: 'var(--ink)', boxShadow: '0 4px 16px rgba(0,0,0,.2)',
          }}
        >
          📄 주보
        </button>
      )}
      {open && (
        <div className="modal" role="dialog" aria-modal="true" aria-label="주보" onClick={hide}>
          <div className="card" onClick={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}>
            <h2>📄 주보</h2>
            <div className="sub">양재 온누리교회 · {sundayLabel()} 주일</div>
            <div style={{ fontWeight: 700, margin: '4px 0 6px' }}>예배 순서</div>
            <div style={{ background: 'var(--cream)', borderRadius: 12, padding: '8px 12px', marginBottom: 10 }}>
              {ORDER.map(([a, b]) => (
                <div key={a} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, padding: '3px 0' }}>
                  <span>{a}</span><span style={{ color: 'var(--muted)' }}>{b}</span>
                </div>
              ))}
            </div>
            <div style={{ fontWeight: 700, margin: '4px 0 6px' }}>오늘의 말씀</div>
            <div style={{ fontSize: 15, lineHeight: 1.55, marginBottom: 2 }}>{VERSES[0][0]}</div>
            <div className="sub" style={{ marginBottom: 10 }}>{VERSES[0][1]}</div>
            <div style={{ fontWeight: 700, margin: '4px 0 6px' }}>교회 소식</div>
            <ul style={{ margin: '0 0 10px', paddingLeft: 18, fontSize: 13.5, lineHeight: 1.5 }}>
              {news.map((n) => <li key={n}>{n}</li>)}
            </ul>
            <div style={{ fontWeight: 700, margin: '4px 0 6px' }}>설교 메모</div>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="말씀을 들으며 메모해 보세요"
              aria-label="설교 메모"
              rows={3}
              style={{ width: '100%', boxSizing: 'border-box', border: '1px solid var(--sand)', borderRadius: 10, padding: '8px 10px', fontSize: 14, fontFamily: 'inherit', resize: 'none' }}
            />
            <button
              onClick={hide}
              style={{ marginTop: 10, width: '100%', border: 0, borderRadius: 12, padding: '10px', fontSize: 15, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer', background: 'var(--ink)', color: '#fff' }}
            >
              접기
            </button>
          </div>
        </div>
      )}
    </>
  )
}
