/** 하늘 보물창고: 상급 단계 + 진행 바, 예배왕/기도왕 칭호 메달 */
import { heavenStage, prayerTitle, qtTitle, worshipTitle, type Tier } from '../rewards/rewards'
import { useProfile } from '../state/profile'
import { useModalClose } from './useModalClose'

const MEDAL: Record<Tier, string> = { none: '', bronze: '동', silver: '은', gold: '금' }

function Medal({ icon, name, tier, count, unit }: { icon: string; name: string; tier: Tier; count: number; unit: string }) {
  return (
    <div className={`medal ${tier}`}>
      <div className="disc">{tier === 'none' ? '—' : MEDAL[tier]}</div>
      <b>{icon} {name}</b>
      <span>{unit} {count}</span>
    </div>
  )
}

export default function TreasurePanel({ onClose }: { onClose: () => void }) {
  const profile = useProfile((s) => s.profile)!
  useModalClose(onClose)
  const hs = heavenStage(profile.lifetime_talents)
  return (
    <div className="modal" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="card">
        <h2>하늘 보물창고</h2>
        <div className="sub">모은 달란트만큼 하늘에 상급이 쌓여요</div>
        <div className="stage">
          <b>{hs.stage}</b>
          <span>{hs.next === null ? '가장 높은 단계예요' : `${profile.lifetime_talents} / ${hs.next}`}</span>
        </div>
        <div className="bar" role="progressbar" aria-valuenow={Math.round(hs.progress * 100)} aria-valuemin={0} aria-valuemax={100}>
          <i style={{ width: `${hs.progress * 100}%` }} />
        </div>
        <div className="medals">
          <Medal icon="👑" name="예배왕" tier={worshipTitle(profile.attendance_count)} count={profile.attendance_count} unit="출석" />
          <Medal icon="🙏" name="기도왕" tier={prayerTitle(profile.prayer_count)} count={profile.prayer_count} unit="기도" />
          <Medal icon="📖" name="QT왕" tier={qtTitle(profile.qt_count)} count={profile.qt_count} unit="QT" />
        </div>
        <div className="row">
          <button className="btn s" onClick={onClose}>닫기</button>
        </div>
      </div>
    </div>
  )
}
