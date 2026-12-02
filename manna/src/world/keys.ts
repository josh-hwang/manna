/** 키보드 매핑 — e.key 대신 e.code 를 써서 한글 IME가 켜져 있어도 WASD가 동작한다 (R10) */
export type KeyAction = 'up' | 'down' | 'left' | 'right' | 'act' | 'escape' | 'view' | 'jump'

const MAP: Record<string, KeyAction> = {
  Space: 'jump',
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  KeyE: 'act',
  KeyV: 'view',
  Escape: 'escape',
}

/**
 * e.code 가 비어 오는 브라우저·앱 안 브라우저 화면(웹뷰)도 있다 → 그때는 e.key 로: 방향키 이름, 영문 wasd/e, 한글 자판 ㅈㅁㄴㅇㄷ,
 * 옛 브라우저의 'Up'·'Down'… 이름까지.
 */
const BY_KEY: Record<string, KeyAction> = {
  ArrowUp: 'up', Up: 'up', w: 'up', W: 'up', ㅈ: 'up', ㅉ: 'up',
  ArrowDown: 'down', Down: 'down', s: 'down', S: 'down', ㄴ: 'down',
  ArrowLeft: 'left', Left: 'left', a: 'left', A: 'left', ㅁ: 'left',
  ArrowRight: 'right', Right: 'right', d: 'right', D: 'right', ㅇ: 'right',
  e: 'act', E: 'act', ㄷ: 'act', ㄸ: 'act',
  v: 'view', V: 'view', ㅍ: 'view',
  Escape: 'escape', Esc: 'escape',
  ' ': 'jump', Spacebar: 'jump',
}

/** 키 조작: e.code 를 먼저 (한글 IME 에서도 자리 그대로), 없거나 모르는 값이면 e.key 로 */
export function keyOf(code: string, key?: string): KeyAction | null {
  return MAP[code] ?? (key !== undefined ? BY_KEY[key] ?? null : null)
}

/** 입력창·textarea·contentEditable 에서 친 키는 조작으로 쓰지 않는다 */
export function isTypingTarget(t: { tagName?: string; isContentEditable?: boolean } | null | undefined): boolean {
  if (!t) return false
  return t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || !!t.isContentEditable
}
