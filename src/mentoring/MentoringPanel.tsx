/**
 * 양육 테이블 패널 (시안 cafe-layout.html "3. 양육 테이블"): 대화 / 양육 노트 탭.
 * 대화는 화면(메모리)에만 있고, 하단 안내처럼 일어나면 사라진다. 노트만 서버에 남는다.
 * '닫기'·Esc 는 패널만 접고 계속 앉아 있다(하단 바 '🤝 양육'으로 다시 연다). '양육 마치기' = 일어나기.
 */
import { useEffect, useRef, useState } from 'react'
import { usePlayer } from '../state/player'
import { useModalClose } from '../ui/useModalClose'
import { MSG_MAX, NOTE_MAX, useMentoring, type NoteKey } from './mentoring'

const clip = (s: string, n: number) => Array.from(s).slice(0, n).join('')
const NOTICE = '💬 대화는 테이블에서 일어나면 사라져요. 📝 노트만 남아요.'

export default function MentoringPanel() {
  const session = useMentoring((s) => s.session)
  const open = useMentoring((s) => s.panelOpen)
  if (!session || !open) return null
  return <Sheet />
}

function Sheet() {
  const session = useMentoring((s) => s.session)!
  const peerAway = useMentoring((s) => s.peerAway)
  const hide = useMentoring((s) => s.hidePanel)
  const [tab, setTab] = useState<'chat' | 'note'>('chat')
  useModalClose(hide)

  return (
    <div className="modal sheet" onPointerDown={(e) => e.target === e.currentTarget && hide()}>
      <div className="card mentoring">
        <h2>🤝 양육 테이블 {session.table}</h2>
        {session.role === 'mentor' && session.code && (
          <div className="mt-code">코드 {session.code} 를 알려주세요</div>
        )}
        {peerAway && <div className="mt-away" role="status">상대가 자리를 떠났어요</div>}
        <div className="mt-tabs" role="tablist">
          <button role="tab" aria-selected={tab === 'chat'} className={tab === 'chat' ? 'on' : ''} onClick={() => setTab('chat')}>
            대화
          </button>
          <button role="tab" aria-selected={tab === 'note'} className={tab === 'note' ? 'on' : ''} onClick={() => setTab('note')}>
            양육 노트
          </button>
        </div>
        {tab === 'chat' ? <Chat /> : <Note />}
        <div className="mt-notice">{NOTICE}</div>
        <div className="row">
          <button className="btn s" onClick={hide}>닫기</button>
          <button className="btn s" onClick={() => usePlayer.getState().stand()}>양육 마치기</button>
        </div>
      </div>
    </div>
  )
}

function Chat() {
  const messages = useMentoring((s) => s.messages)
  const role = useMentoring((s) => s.session?.role)
  const send = useMentoring((s) => s.send)
  const connected = useMentoring((s) => s.connected)
  // 쓰다 만 메시지는 스토어(메모리)에 둔다 — 탭을 바꾸거나 패널을 닫아도 남는다
  const text = useMentoring((s) => s.chatDraft)
  const setText = useMentoring((s) => s.setChatDraft)
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = list.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages.length])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!text.trim() || !connected) return
    // 못 보냈으면(연결이 끊김) 입력을 그대로 둔다
    if (send(text)) setText('')
  }
  return (
    <>
      <div className="mt-msgs" ref={list} aria-live="polite">
        {messages.length === 0 && (
          <div className="mt-empty">{role === 'mentor' ? '동반자가 코드를 입력하면 여기서 대화할 수 있어요' : '인사를 건네 보세요'}</div>
        )}
        {messages.map((m, i) =>
          m.from === 'me' ? (
            <div key={i} className="bub me">{m.text}</div>
          ) : (
            <div key={i} className="bub you">
              <b>{m.nick}</b> {m.text}
            </div>
          ),
        )}
      </div>
      {!connected && <div className="mt-away" role="status">연결 중…</div>}
      <form className="mt-input" onSubmit={submit}>
        <input
          value={text}
          placeholder="메시지 입력…"
          aria-label="메시지"
          enterKeyHint="send"
          autoComplete="off"
          onChange={(e) => setText(clip(e.target.value, MSG_MAX))}
        />
        <button className="btn p" type="submit" disabled={!text.trim() || !connected}>보내기</button>
      </form>
    </>
  )
}

const FIELDS: { key: NoteKey; label: string; placeholder: string }[] = [
  { key: 'lesson', label: '오늘 배운 과', placeholder: '예: 3과 구원의 확신' },
  { key: 'next_meeting', label: '다음 약속', placeholder: '예: 다음 주 수요일 저녁 7시' },
  { key: 'prayer', label: '기도 제목', placeholder: '서로 기도할 제목을 적어 보세요' },
]

function Note() {
  // 노트 칸 값과 '고친 칸' 은 스토어(메모리)에 있다: 탭을 바꿔도 남고,
  // 상대가 저장하면 내가 고치지 않은 칸만 새 값으로 바뀐다
  const draft = useMentoring((s) => s.noteDraft)
  const editNote = useMentoring((s) => s.editNote)
  const saveNote = useMentoring((s) => s.saveNote)
  const [busy, setBusy] = useState(false)

  const save = async () => {
    setBusy(true)
    try {
      await saveNote()
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="mt-note">
      {FIELDS.map((f) => (
        <div key={f.key}>
          <label className="qt-label" htmlFor={`mt-${f.key}`}>{f.label}</label>
          <textarea
            id={`mt-${f.key}`}
            className="qt-note"
            rows={2}
            value={draft[f.key]}
            placeholder={f.placeholder}
            onChange={(e) => editNote(f.key, clip(e.target.value, NOTE_MAX))}
          />
        </div>
      ))}
      <button className="btn p qt-done" disabled={busy} onClick={save}>노트 저장</button>
    </div>
  )
}
