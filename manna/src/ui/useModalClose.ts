import { useEffect, useRef } from 'react'
import { useUi } from '../state/ui'

/**
 * 모달 공통: Esc로 닫기(일어나기보다 먼저 가로챔) + 열려 있는 동안 useUi 모달 플래그 켜기.
 * active=false면 아무것도 하지 않는다 (항상 마운트돼 있는 모달용).
 *
 * 모달이 겹쳐 열리면 Esc는 맨 위(가장 나중에 열린) 모달 하나만 닫는다.
 * 그래서 모달마다 리스너를 달지 않고, 열린 순서대로 쌓은 스택의 맨 위만 부르는
 * 리스너 하나를 window 캡처 단계에 둔다.
 */
type Closer = { current: () => void }
const stack: Closer[] = []

function onKey(e: KeyboardEvent) {
  if (e.code !== 'Escape') return
  const top = stack[stack.length - 1]
  if (!top) return
  e.stopImmediatePropagation()
  top.current()
}

export function useModalClose(onClose: () => void, active = true) {
  const closer = useRef(onClose)
  closer.current = onClose

  useEffect(() => {
    if (!active) return
    const { openModal, closeModal } = useUi.getState()
    openModal()
    return closeModal
  }, [active])

  useEffect(() => {
    if (!active) return
    const entry: Closer = { current: () => closer.current() }
    if (stack.length === 0) addEventListener('keydown', onKey, true)
    stack.push(entry)
    return () => {
      const i = stack.indexOf(entry)
      if (i >= 0) stack.splice(i, 1)
      if (stack.length === 0) removeEventListener('keydown', onKey, true)
    }
  }, [active])
}
