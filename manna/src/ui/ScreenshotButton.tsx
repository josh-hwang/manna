/** 📸 스크린샷 — 현재 화면 캡처 + 다운로드/공유 */
import { toast } from './Toast'

async function takeScreenshot() {
  const canvas = document.querySelector('canvas')
  if (!canvas) return toast('화면을 찾을 수 없어요')

  try {
    const dataUrl = canvas.toDataURL('image/png')

    if (navigator.share) {
      const blob = await (await fetch(dataUrl)).blob()
      const file = new File([blob], `manna-${Date.now()}.png`, { type: 'image/png' })
      await navigator.share({ title: '만나 메타버스', files: [file] })
    } else {
      const a = document.createElement('a')
      a.href = dataUrl
      a.download = `manna-${Date.now()}.png`
      a.click()
      toast('스크린샷을 저장했어요 📸')
    }
  } catch {
    toast('스크린샷에 실패했어요')
  }
}

export default function ScreenshotButton() {
  return (
    <button
      onClick={takeScreenshot}
      style={{
        position: 'fixed', left: 10, top: 122, zIndex: 90,
        background: 'rgba(42,31,26,.85)', color: '#fff', border: 'none',
        borderRadius: 10, padding: '5px 10px', fontSize: 12, fontWeight: 700,
        cursor: 'pointer', fontFamily: "'Noto Sans KR', sans-serif",
        backdropFilter: 'blur(6px)',
      }}
    >
      📸 스크린샷
    </button>
  )
}
