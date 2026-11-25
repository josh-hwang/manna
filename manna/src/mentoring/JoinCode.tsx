/** HUD 메뉴 '양육 코드 입력': 양육자에게 받은 4자리 숫자 → join_mentoring → 커피숍 양육 테이블 맞은편에 앉는다 */
import { useState } from 'react'
import { useModalClose } from '../ui/useModalClose'
import { useMentoring } from './mentoring'

export default function JoinCode({ onClose }: { onClose(): void }) {
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  useModalClose(onClose)
  const ready = /^\d{4}$/.test(code)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!ready || busy) return
    setBusy(true)
    const ok = await useMentoring.getState().join(code)
    setBusy(false)
    if (ok) onClose()
  }
  return (
    <div className="modal sheet" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="card mt-form" onSubmit={submit}>
        <h2>🤝 양육 코드 입력</h2>
        <div className="sub">양육자에게 받은 4자리 숫자를 넣어 주세요. 그 테이블 맞은편 자리로 가서 앉아요.</div>
        <input
          className="mt-codein"
          value={code}
          inputMode="numeric"
          autoComplete="off"
          aria-label="양육 코드 4자리"
          placeholder="0000"
          maxLength={4}
          autoFocus
          onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
        />
        <div className="row">
          <button type="button" className="btn s" onClick={onClose}>닫기</button>
          <button type="submit" className="btn p" disabled={!ready || busy}>입장하기</button>
        </div>
      </form>
    </div>
  )
}
