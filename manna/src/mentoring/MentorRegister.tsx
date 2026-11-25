/** HUD 메뉴 '양육자 등록': 교회에서 받은 1회용 등록 코드 → redeem_mentor_code */
import { useState } from 'react'
import { useProfile } from '../state/profile'
import { useModalClose } from '../ui/useModalClose'
import { redeemMentorCode } from './mentoring'

export default function MentorRegister({ onClose }: { onClose(): void }) {
  const isMentor = useProfile((s) => s.isMentor)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  useModalClose(onClose)
  const ready = code.trim().length > 0

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!ready || busy) return
    setBusy(true)
    const ok = await redeemMentorCode(code)
    setBusy(false)
    if (ok) onClose()
  }
  return (
    <div className="modal sheet" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="card mt-form" onSubmit={submit}>
        <h2>🤝 양육자 등록</h2>
        <div className="sub">
          {isMentor
            ? '이미 양육자로 등록되어 있어요. 원형커피숍 양육 테이블에서 테이블을 열 수 있어요.'
            : '교회에서 받은 양육자 등록 코드를 넣어 주세요. 한 번만 쓸 수 있어요.'}
        </div>
        <input
          className="mt-codein reg"
          value={code}
          autoComplete="off"
          autoCapitalize="characters"
          aria-label="양육자 등록 코드"
          placeholder="등록 코드"
          maxLength={32}
          onChange={(e) => setCode(e.target.value.slice(0, 32))}
        />
        <div className="row">
          <button type="button" className="btn s" onClick={onClose}>닫기</button>
          <button type="submit" className="btn p" disabled={!ready || busy}>등록하기</button>
        </div>
      </form>
    </div>
  )
}
