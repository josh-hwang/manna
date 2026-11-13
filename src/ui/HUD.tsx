/** 상단 HUD. 1행 오른쪽: 달란트 · 보물창고 · 상점 · 나가기(아이콘). 2행 가운데: 시청자 배지 */
import { useState } from 'react'
import { usePlayer } from '../state/player'
import { useProfile } from '../state/profile'
import ViewerBadge from '../worship/ViewerBadge'
import OutfitShop from './OutfitShop'
import TreasurePanel from './TreasurePanel'

export default function HUD() {
  const talents = useProfile((s) => s.profile!.talents)
  const inLobby = usePlayer((s) => s.room === 'lobby')
  const [panel, setPanel] = useState<'treasure' | 'shop' | null>(null)
  const close = () => setPanel(null)
  return (
    <>
      <div className="hud">
        <div className="pill talents" aria-label={`달란트 ${talents}`}>✦ {talents}</div>
        <button className="hudbtn" aria-label="보물창고" title="보물창고" onClick={() => setPanel('treasure')}>🏛</button>
        <button className="hudbtn" aria-label="상점" title="상점" onClick={() => setPanel('shop')}>👕</button>
        {!inLobby && <button className="hudbtn" aria-label="나가기" title="나가기" onClick={() => usePlayer.getState().changeRoom('lobby')}>🚪</button>}
      </div>
      <div className="hud2"><ViewerBadge /></div>
      {panel === 'treasure' && <TreasurePanel onClose={close} />}
      {panel === 'shop' && <OutfitShop onClose={close} />}
    </>
  )
}
