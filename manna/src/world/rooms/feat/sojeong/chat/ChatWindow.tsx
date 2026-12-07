/** 1:1 대화창 + [📖 같이 QT하기] + 🎙️ 보이스 통화. 데이터는 dm.ts */
import { useEffect, useRef, useState } from 'react'
import { usePeers } from '../../../../../net/presence'
import { startMentoringVoice, stopMentoringVoice } from '../../../../../mentoring/voiceCall'
import { passageRef } from '../../../../../qt/QtPanel'
import { useQt } from '../../../../../qt/useQt'
import { isPreview } from '../../../../../state/previewData'
import { useProfile } from '../../../../../state/profile'
import { toast } from '../../../../../ui/Toast'
import { useModalClose } from '../../../../../ui/useModalClose'
import { listenInbox, sendDm, useDm, type DmMsg } from './dm'
import { PASTOR_ID, honorific, npcReply, pastorReply } from '../npc/npcs'

const PREVIEW = isPreview(import.meta.env)
const me = () => {
  const p = useProfile.getState().profile
  return { id: p?.id ?? '', nickname: p?.nickname ?? '나' }
}

const chip = (bg: string, fg: string) => ({
  border: 0, borderRadius: 999, padding: '6px 11px', fontSize: 12, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer', background: bg, color: fg,
})

/** 함께 읽는 오늘의 QT 본문 (대화창 안에 펼침) */
function QtTogether({ onShare }: { onShare(text: string): void }) {
  const view = useQt(PREVIEW)
  const [note, setNote] = useState('')
  if (view.status === 'loading') return <div className="sub">오늘 QT 본문을 불러오는 중…</div>
  if (view.status === 'error') return <div className="sub">본문을 불러오지 못했어요 {view.retry && <button style={chip('var(--sand)', 'var(--ink)')} onClick={view.retry}>다시</button>}</div>
  return (
    <div style={{ background: 'var(--cream)', borderRadius: 14, padding: 10, marginBottom: 8 }}>
      <div style={{ fontWeight: 700, marginBottom: 6 }}>📖 {passageRef(view.passage)}</div>
      <div style={{ maxHeight: '22vh', overflowY: 'auto', fontSize: 14, lineHeight: 1.55 }}>
        {view.verses.map((v) => <div key={v.n}><sup>{v.n}</sup> {v.text}</div>)}
      </div>
      <form style={{ display: 'flex', gap: 6, marginTop: 8 }} onSubmit={(e) => { e.preventDefault(); if (note.trim()) { onShare(`✍️ 묵상 나눔: ${note.trim()}`); setNote('') } }}>
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="오늘 말씀에서 받은 은혜를 나눠요" aria-label="묵상 나눔"
          style={{ flex: 1, border: '1px solid var(--sand)', borderRadius: 10, padding: '8px 10px', fontSize: 14, fontFamily: 'inherit' }} />
        <button type="submit" style={chip('var(--wood)', '#fff')}>나누기</button>
      </form>
    </div>
  )
}

function DmVoiceBtn({ partnerId, partnerNick }: { partnerId: string; partnerNick: string }) {
  const [on, setOn] = useState(false)
  const [incoming, setIncoming] = useState(false)
  const myId = useProfile((s) => s.profile?.id ?? '')
  const myNick = useProfile((s) => s.profile?.nickname ?? '나')
  const sessionId = [myId, partnerId].sort().join('-')

  // 상대방이 통화를 걸었는지 감지 (DM으로 '📞 통화 요청' 메시지)
  const msgs = useDm((s) => s.threads[partnerId]) ?? []
  useEffect(() => {
    const last = msgs[msgs.length - 1]
    if (last && !last.mine && last.text === '📞 통화를 요청했어요' && !on) {
      setIncoming(true)
    }
  }, [msgs.length])

  const startCall = async () => {
    await startMentoringVoice(`dm:${sessionId}`, true)
    setOn(true)
    setIncoming(false)
    // 상대방에게 통화 요청 메시지 보내기
    void sendDm(
      { id: myId, nickname: myNick },
      { id: partnerId, nickname: partnerNick },
      'text', '📞 통화를 요청했어요',
      PREVIEW
    ).catch(() => {})
    toast('📞 통화 연결 중...')
  }

  const acceptCall = async () => {
    await startMentoringVoice(`dm:${sessionId}`, false)
    setOn(true)
    setIncoming(false)
    toast('🎙️ 통화 연결됨')
  }

  const endCall = () => {
    stopMentoringVoice()
    setOn(false)
    setIncoming(false)
    toast('📞 통화 종료')
  }

  // 대화창 닫히면 보이스 끄기
  useEffect(() => () => { stopMentoringVoice(); setOn(false) }, [])

  if (on) {
    return (
      <button style={chip('#c44', '#fff')} onClick={endCall}>
        📞 통화 종료
      </button>
    )
  }

  if (incoming) {
    return (
      <button style={{ ...chip('#2a8c2a', '#fff'), animation: 'pulse 1s infinite' }} onClick={acceptCall}>
        📞 통화 수락
      </button>
    )
  }

  return (
    <button style={chip('var(--sand)', 'var(--ink)')} onClick={startCall}>
      🎙️ 음성 통화
    </button>
  )
}

export default function ChatWindow() {
  const partner = useDm((s) => s.partner)
  const close = useDm((s) => s.close)
  const msgs = useDm((s) => (partner ? s.threads[partner.id] : undefined)) ?? []
  const isNpc = !!partner?.id.startsWith('npc:')
  const here = usePeers((s) => (partner ? isNpc || !!s.peers[partner.id] : false))
  const [text, setText] = useState('')
  const [qtOpen, setQtOpen] = useState(false)
  const list = useRef<HTMLDivElement>(null)
  useModalClose(close, !!partner)
  useEffect(() => {
    const el = list.current
    if (el) el.scrollTop = el.scrollHeight
  }, [msgs.length, partner, qtOpen])

  // 내 받는 채널: 대화창이 닫혀 있어도 듣는다 (토스트로 알림)
  const myId = useProfile((s) => s.profile?.id ?? '')
  useEffect(() => listenInbox(myId, (m) => {
    useDm.getState().receive(m)
    if (useDm.getState().partner?.id !== m.from) toast(`💬 ${m.nickname}: ${m.kind === 'qt' ? '같이 QT해요!' : m.text.slice(0, 30)}`)
  }), [myId])

  if (!partner) return <UnreadButton />
  const send = (kind: DmMsg['kind'], body: string) => {
    if (!body.trim()) return
    // 서 있는 사람(npc)은 서버 없이 내 화면에서만 — 잠시 뒤 짧게 답한다
    void sendDm(me(), partner, kind, body, PREVIEW || isNpc).catch(() => toast('보내지 못했어요. 잠시 후 다시 해 주세요'))
    if (isNpc) {
      const p = partner, n = (useDm.getState().threads[p.id] ?? []).length
      setTimeout(() => useDm.getState().receive({ id: `${p.id}-r${Date.now()}`, from: p.id, nickname: p.nickname, kind: 'text', text: (p.id === PASTOR_ID ? pastorReply : npcReply)(body, kind, n), t: Date.now() }), 1100)
    }
  }
  const inviteQt = () => {
    setQtOpen(true)
    send('qt', '📖 같이 QT해요! 오늘 본문을 함께 읽고 묵상을 나눠요')
  }

  return (
    <div className="modal sheet" role="dialog" aria-modal="true" aria-label={`${honorific(partner.nickname)}과 대화`} onClick={close}>
      <div className="card" onClick={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}>
        <h2>💬 {honorific(partner.nickname)}과 대화</h2>
        <div className="sub">{here ? '가까이 있어요' : '지금은 다른 곳에 있어요 (메시지는 보낼 수 있어요)'}{PREVIEW && !isNpc ? ' · 미리보기에서는 내 화면에만 보여요' : ''}</div>
        {qtOpen && <QtTogether onShare={(t) => send('text', t)} />}
        <div ref={list} style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: qtOpen ? '18vh' : '40vh', overflowY: 'auto', marginBottom: 10 }}>
          {msgs.length === 0 && <div className="sub">먼저 인사해 보세요 👋</div>}
          {msgs.map((m) => (
            <div key={m.id} style={{ alignSelf: m.mine ? 'flex-end' : 'flex-start', maxWidth: '86%' }}>
              <div style={{
                background: m.mine ? 'var(--ink)' : 'var(--cream)', color: m.mine ? '#fff' : 'var(--ink)',
                borderRadius: 14, padding: '8px 11px', fontSize: 14, lineHeight: 1.45,
              }}>{m.text}</div>
              {m.kind === 'qt' && !m.mine && !qtOpen && (
                <button style={{ ...chip('var(--wood)', '#fff'), marginTop: 6 }} onClick={() => setQtOpen(true)}>📖 함께 QT 열기</button>
              )}
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
          {!isNpc && <DmVoiceBtn partnerId={partner.id} partnerNick={partner.nickname} />}
          <button style={chip('var(--wood)', '#fff')} onClick={inviteQt}>📖 같이 QT하기</button>
          {['안녕하세요 😊', '샬롬!', '기도할게요 🙏'].map((q) => <button key={q} style={chip('var(--sand)', 'var(--ink)')} onClick={() => send('text', q)}>{q}</button>)}
        </div>
        <form style={{ display: 'flex', gap: 8 }} onSubmit={(e) => { e.preventDefault(); send('text', text); setText('') }}>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="메시지 보내기" aria-label="메시지" maxLength={300}
            style={{ flex: 1, minWidth: 0, border: '1px solid var(--sand)', borderRadius: 12, padding: '10px 12px', fontSize: 15, fontFamily: 'inherit', boxSizing: 'border-box' }} />
          <button type="submit" style={{ ...chip('var(--ink)', '#fff'), flexShrink: 0, whiteSpace: 'nowrap', padding: '8px 16px' }}>보내기</button>
        </form>
      </div>
    </div>
  )
}

/** 대화창이 닫혀 있을 때 안 읽은 메시지가 있으면 화면 왼쪽 아래 '💬 n' (누르면 그 사람과 대화) */
function UnreadButton() {
  const unread = useDm((s) => s.unread)
  const names = useDm((s) => s.names)
  const who = Object.keys(unread).find((k) => unread[k] > 0)
  if (!who) return null
  const n = Object.values(unread).reduce((a, b) => a + b, 0)
  return (
    <button
      onPointerDown={(e) => e.stopPropagation()}
      onClick={() => useDm.getState().open({ id: who, nickname: names[who] ?? '만나 친구' })}
      style={{ position: 'fixed', left: 12, bottom: 150, zIndex: 4, ...chip('var(--ink)', '#fff'), padding: '8px 13px', fontSize: 14 }}
    >
      💬 {n}
    </button>
  )
}
