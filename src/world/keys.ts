/** 키보드 매핑 — e.key 대신 e.code 를 써서 한글 IME가 켜져 있어도 WASD가 동작한다 (R10) */
export type KeyAction = 'up' | 'down' | 'left' | 'right' | 'act' | 'escape'

const MAP: Record<string, KeyAction> = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  KeyE: 'act',
  Escape: 'escape',
}

export function keyOf(code: string): KeyAction | null {
  return MAP[code] ?? null
}

/** 입력창·textarea·contentEditable 에서 친 키는 조작으로 쓰지 않는다 */
export function isTypingTarget(t: { tagName?: string; isContentEditable?: boolean } | null | undefined): boolean {
  if (!t) return false
  return t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || !!t.isContentEditable
}
