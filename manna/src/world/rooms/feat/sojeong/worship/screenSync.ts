/**
 * 사랑홀 모든 스크린이 같은 예배 영상을 함께 재생 (소정 작업, 사용자 요청).
 * 소리는 '지금 보는 곳' 하나만 (서 있으면 큰 왼쪽 스크린, 앉으면 상단 패널, 전체화면이면 그 화면) — 나머지는 음소거.
 * 다시보기(설교)는 YouTube iframe postMessage 로 각 화면의 재생 시간을 받아, 소리 나는 화면 기준으로 1.5초 넘게 어긋난 화면을 맞춘다.
 * 라이브는 모두 실시간 방송을 따라가므로 맞추지 않는다.
 */
import { create } from 'zustand'

/** 전체화면 보기 (소리 나는 곳을 정하는 데 쓴다) */
export const useWorshipView = create<{ full: boolean; setFull(on: boolean): void }>((set) => ({
  full: false,
  setFull: (full) => set({ full }),
}))

/** 동기화용 embed 주소: enablejsapi · origin, 음소거 화면은 mute·조작 막대 없음 */
export function syncedEmbedUrl(base: string, muted: boolean): string {
  const origin = typeof window !== 'undefined' ? `&origin=${encodeURIComponent(window.location.origin)}` : ''
  return `${base}&enablejsapi=1${origin}${muted ? '&mute=1&controls=0' : ''}`
}

interface Entry { el: HTMLIFrameElement; master: boolean; born: number; ct?: number; at?: number; playing?: boolean }
const entries = new Map<string, Entry>()
/** 영상 0초였던 벽시계 시각 (다시보기 기준) */
let epoch: number | null = null
let live = false
export const DRIFT_S = 1.5
const MASTER_SETTLE_MS = 5000

export function resetEpoch(now = Date.now()) { epoch = now }
export function setLive(on: boolean) { live = on }

/** 지금 기준 재생 시각(초) — 다시보기에서만 */
export function expectedTime(now = Date.now()): number | null {
  return live || epoch == null ? null : (now - epoch) / 1000
}

/** 이 화면을 기준에 맞춰야 하나 (순수 판단) */
export function needsSeek(e: { master: boolean; born: number; ct?: number; at?: number; playing?: boolean }, expected: number | null, now: number): boolean {
  if (expected == null || e.ct == null || e.at == null) return false
  // 자리 잡은 소리 화면은 기준 그 자체 — 새로 켜진(막 앉은) 소리 화면만 맞춘다
  if (e.master && now - e.born > MASTER_SETTLE_MS) return false
  const est = e.ct + (e.playing ? (now - e.at) / 1000 : 0)
  return Math.abs(est - expected) > DRIFT_S
}

const post = (el: HTMLIFrameElement, msg: object) => el.contentWindow?.postMessage(JSON.stringify({ ...msg, channel: 'widget' }), '*')

function onMessage(ev: MessageEvent) {
  if (typeof ev.data !== 'string' || !/youtube/.test(ev.origin)) return
  let d: { event?: string; info?: { currentTime?: number; playerState?: number } }
  try { d = JSON.parse(ev.data) } catch { return }
  if (d.event !== 'infoDelivery' && d.event !== 'initialDelivery') return
  const e = [...entries.values()].find((x) => x.el.contentWindow === ev.source)
  if (!e || !d.info) return
  const now = Date.now()
  if (typeof d.info.playerState === 'number') e.playing = d.info.playerState === 1
  if (typeof d.info.currentTime === 'number') {
    e.ct = d.info.currentTime
    e.at = now
    // 자리 잡은 소리 화면이 기준: 사용자가 멈추거나 넘겨도 나머지가 따라간다
    if (e.master && now - e.born > MASTER_SETTLE_MS && !live) epoch = now - e.ct * 1000
  }
}

let timer: ReturnType<typeof setInterval> | null = null
function tick() {
  const now = Date.now(), expected = expectedTime(now)
  for (const [id, e] of entries) {
    post(e.el, { event: 'listening', id })
    if (needsSeek(e, expected, now)) post(e.el, { event: 'command', func: 'seekTo', args: [expected, true], id })
  }
}

/** 화면 iframe 등록 (반환값 = 해제) */
export function registerFrame(id: string, el: HTMLIFrameElement, master: boolean): () => void {
  entries.set(id, { el, master, born: Date.now() })
  if (!timer && typeof window !== 'undefined') {
    window.addEventListener('message', onMessage)
    timer = setInterval(tick, 2000)
  }
  return () => {
    entries.delete(id)
    if (!entries.size && timer) {
      clearInterval(timer)
      timer = null
      window.removeEventListener('message', onMessage)
    }
  }
}
