/** 화면 위 가운데 잠깐 뜨는 알림. toast(msg)는 어디서나 호출, <Toaster/>는 World에 한 번만 둔다. */
import { useEffect, useState } from 'react'

export const TOAST_MS = 2500
type Listener = (msg: string) => void
const listeners = new Set<Listener>()

export function toast(msg: string): void {
  listeners.forEach((l) => l(msg))
}

export function Toaster() {
  const [msg, setMsg] = useState<string | null>(null)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const on: Listener = (m) => {
      setMsg(m)
      clearTimeout(timer)
      timer = setTimeout(() => setMsg(null), TOAST_MS)
    }
    listeners.add(on)
    return () => {
      listeners.delete(on)
      clearTimeout(timer)
    }
  }, [])
  if (!msg) return null
  return (
    <div className="pill toast" role="status">
      {msg}
    </div>
  )
}
