/** 상단 오른쪽 HUD: 나가기 · 달란트 · (시청자 배지) · 보물창고 · 상점 */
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
        <ViewerBadge />
        <div className="pill talents">달란트 {talents}</div>
        {!inLobby && <button className="hudbtn" onClick={() => usePlayer.getState().changeRoom('lobby')}>나가기</button>}
        <button className="hudbtn" onClick={() => setPanel('treasure')}>보물창고</button>
        <button className="hudbtn" onClick={() => setPanel('shop')}>상점</button>
      </div>
      {panel === 'treasure' && <TreasurePanel onClose={close} />}
      {panel === 'shop' && <OutfitShop onClose={close} />}
    </>
  )
}
