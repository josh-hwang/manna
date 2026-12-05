/** 상단 HUD. 달란트 + 메뉴(드롭다운) + 시청자 배지 */
import { useState } from 'react'
import JoinCode from '../mentoring/JoinCode'
import MentorRegister from '../mentoring/MentorRegister'
import { LOGIN_FIRST } from '../mentoring/spots'
import { usePrayerBoard } from './PrayerBoard'
import { usePlayer } from '../state/player'
import { isPreview } from '../state/previewData'
import { useProfile } from '../state/profile'
import ViewerBadge from '../worship/ViewerBadge'
import OutfitShop from './OutfitShop'
import { toast } from './Toast'
import TreasurePanel from './TreasurePanel'
import NoticeBoard from './NoticeBoard'
import PersonalRoom from './PersonalRoom'
import FriendList, { useFriendList } from './FriendList'
import { useVoice } from '../voice/proximity'
import { useDailyVerse } from './DailyVerse'

type Panel = 'treasure' | 'shop' | 'join' | 'register' | 'notice' | 'personal' | 'verse'

const menuStyle: React.CSSProperties = {
  position: 'fixed', right: 8, top: 44, zIndex: 300,
  background: 'rgba(42,31,26,.95)', borderRadius: 14, padding: '6px 0',
  backdropFilter: 'blur(12px)', boxShadow: '0 8px 30px rgba(0,0,0,.4)',
  minWidth: 160, fontFamily: "'Noto Sans KR', sans-serif",
}
const menuItem: React.CSSProperties = {
  display: 'block', width: '100%', padding: '10px 16px', border: 'none',
  background: 'transparent', color: '#fff', fontSize: 14, textAlign: 'left',
  cursor: 'pointer', fontFamily: 'inherit',
}
const sep: React.CSSProperties = {
  height: 1, background: 'rgba(255,255,255,.1)', margin: '4px 12px',
}
const scrim: React.CSSProperties = {
  position: 'fixed', inset: 0, zIndex: 299,
}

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
  } catch { toast('스크린샷에 실패했어요') }
}

function VoiceToggle() {
  const enabled = useVoice((s) => s.enabled)
  const muted = useVoice((s) => s.muted)
  return (
    <>
      <button style={menuItem} role="menuitem" onClick={() => useVoice.getState().toggle()}>
        🎙️ 보이스챗 <span style={{ fontSize: 11, opacity: 0.7 }}>{enabled ? (muted ? '음소거' : 'ON') : 'OFF'}</span>
      </button>
      {enabled && (
        <button style={{ ...menuItem, paddingLeft: 28, fontSize: 12 }} role="menuitem" onClick={() => useVoice.getState().toggleMute()}>
          {muted ? '🔈 음소거 해제' : '🔇 음소거'}
        </button>
      )}
    </>
  )
}

export default function HUD({ preview = isPreview(import.meta.env) }: { preview?: boolean }) {
  const talents = useProfile((s) => s.profile!.talents)
  const inLobby = usePlayer((s) => s.room === 'lobby')
  const [panel, setPanel] = useState<Panel | null>(null)
  const [menu, setMenu] = useState(false)
  const close = () => setPanel(null)
  const pick = (p: Panel) => {
    setMenu(false)
    if ((p === 'join' || p === 'register') && preview) toast(LOGIN_FIRST)
    else setPanel(p)
  }
  return (
    <>
      <div className="hud">
        <div className="pill talents" aria-label={`달란트 ${talents}`}>✦ {talents}</div>
        <button className="hudbtn" aria-label="메뉴" title="메뉴" aria-expanded={menu} onClick={() => setMenu(!menu)}>☰</button>
      </div>
      {menu && (
        <>
          <div style={scrim} onPointerDown={() => setMenu(false)} />
          <div style={menuStyle} role="menu">
            <button style={menuItem} role="menuitem" onClick={() => pick('treasure')}>🏛 보물창고</button>
            <button style={menuItem} role="menuitem" onClick={() => pick('shop')}>👕 의복 상점</button>
            <button style={menuItem} role="menuitem" onClick={() => { setMenu(false); usePrayerBoard.getState().show() }}>🙏 기도제목</button>
            <button style={menuItem} role="menuitem" onClick={() => pick('notice')}>📢 공지사항</button>
            <button style={menuItem} role="menuitem" onClick={() => pick('verse')}>📖 오늘의 말씀</button>
            <div style={sep} />
            <button style={menuItem} role="menuitem" onClick={() => pick('join')}>🔢 양육 코드 입력</button>
            <button style={menuItem} role="menuitem" onClick={() => pick('register')}>🤝 양육자 등록</button>
            <button style={menuItem} role="menuitem" onClick={() => { setMenu(false); useFriendList.show() }}>👥 친구 목록</button>
            <button style={menuItem} role="menuitem" onClick={() => pick('personal')}>🏠 개인 방</button>
            <div style={sep} />
            <VoiceToggle />
            <button style={menuItem} role="menuitem" onClick={() => { setMenu(false); takeScreenshot() }}>📸 스크린샷</button>
            {!inLobby && (
              <button style={menuItem} role="menuitem" onClick={() => { setMenu(false); usePlayer.getState().changeRoom('lobby') }}>🚪 로비로 나가기</button>
            )}
          </div>
        </>
      )}
      <div className="hud2"><ViewerBadge /></div>
      {panel === 'treasure' && <TreasurePanel onClose={close} />}
      {panel === 'shop' && <OutfitShop onClose={close} />}
      {panel === 'join' && <JoinCode onClose={close} />}
      {panel === 'register' && <MentorRegister onClose={close} />}
      {panel === 'notice' && <NoticeBoard onClose={close} />}
      {panel === 'personal' && <PersonalRoom onClose={close} />}
      {panel === 'verse' && (
        <div className="modal" onPointerDown={(e) => e.target === e.currentTarget && close()}>
          <div className="card">
            <h2 style={{ fontFamily: "'Gowun Batang', serif" }}>📖 오늘의 말씀</h2>
            <div className="verse">{useDailyVerse().text}</div>
            <div className="ref">— {useDailyVerse().ref}</div>
            <div className="row"><button className="btn s" onClick={close}>닫기</button></div>
          </div>
        </div>
      )}
      <FriendList />
    </>
  )
}
