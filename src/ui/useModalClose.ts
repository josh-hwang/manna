import { useEffect } from 'react'
import { useUi } from '../state/ui'

/**
 * 모달 공통: Esc로 닫기(일어나기보다 먼저 가로챔) + 열려 있는 동안 useUi 모달 플래그 켜기.
 * active=false면 아무것도 하지 않는다 (항상 마운트돼 있는 모달용).
 */
export function useModalClose(onClose: () => void, active = true) {
  useEffect(() => {
    if (!active) return
    const { openModal, closeModal } = useUi.getState()
    openModal()
    return closeModal
  }, [active])

  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Escape') return
      e.stopImmediatePropagation()
      onClose()
    }
    addEventListener('keydown', onKey, true)
    return () => removeEventListener('keydown', onKey, true)
  }, [onClose, active])
}
