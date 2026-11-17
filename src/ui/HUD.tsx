/** 상단 HUD. 1행 오른쪽: 달란트 · 양육 메뉴 · 보물창고 · 상점 · 나가기(아이콘). 2행 가운데: 시청자 배지 */
import { useState } from 'react'
import JoinCode from '../mentoring/JoinCode'
import MentorRegister from '../mentoring/MentorRegister'
import { LOGIN_FIRST } from '../mentoring/spots'
import { usePlayer } from '../state/player'
import { isPreview } from '../state/previewData'
import { useProfile } from '../state/profile'
import ViewerBadge from '../worship/ViewerBadge'
import OutfitShop from './OutfitShop'
import { toast } from './Toast'
import TreasurePanel from './TreasurePanel'

type Panel = 'treasure' | 'shop' | 'join' | 'register'

export default function HUD({ preview = isPreview(import.meta.env) }: { preview?: boolean }) {
  const talents = useProfile((s) => s.profile!.talents)
  const inLobby = usePlayer((s) => s.room === 'lobby')
  const [panel, setPanel] = useState<Panel | null>(null)
  const [menu, setMenu] = useState(false)
  const close = () => setPanel(null)
  const pick = (p: 'join' | 'register') => {
    setMenu(false)
    if (preview) toast(LOGIN_FIRST)
    else setPanel(p)
  }
  return (
    <>
      <div className="hud">
        <div className="pill talents" aria-label={`달란트 ${talents}`}>✦ {talents}</div>
        <button className="hudbtn" aria-label="양육" title="양육" aria-expanded={menu} onClick={() => setMenu(!menu)}>🤝</button>
        <button className="hudbtn" aria-label="보물창고" title="보물창고" onClick={() => setPanel('treasure')}>🏛</button>
        <button className="hudbtn" aria-label="상점" title="상점" onClick={() => setPanel('shop')}>👕</button>
        {!inLobby && <button className="hudbtn" aria-label="나가기" title="나가기" onClick={() => usePlayer.getState().changeRoom('lobby')}>🚪</button>}
      </div>
      {menu && (
        <>
          <div className="hudmenu-scrim" onPointerDown={() => setMenu(false)} />
          <div className="hudmenu" role="menu">
            <button role="menuitem" onClick={() => pick('join')}>🔢 양육 코드 입력</button>
            <button role="menuitem" onClick={() => pick('register')}>🤝 양육자 등록</button>
          </div>
        </>
      )}
      <div className="hud2"><ViewerBadge /></div>
      {panel === 'treasure' && <TreasurePanel onClose={close} />}
      {panel === 'shop' && <OutfitShop onClose={close} />}
      {panel === 'join' && <JoinCode onClose={close} />}
      {panel === 'register' && <MentorRegister onClose={close} />}
    </>
  )
}
