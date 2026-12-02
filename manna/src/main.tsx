import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
// TEMP-SHOT-HOOK (스크린샷용, 커밋 전 삭제)
import { usePlayer as __P } from './state/player'
import { useNear as __N } from './world/Controls'
;(window as unknown as { __player: typeof __P }).__player = __P
;(window as unknown as { __near: typeof __N }).__near = __N
