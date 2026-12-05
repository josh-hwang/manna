/** 📖 오늘의 말씀 — 매일 다른 성경 구절 */
import { useState } from 'react'
import { useModalClose } from './useModalClose'

const VERSES = [
  { ref: '여호수아 1:9', text: '내가 네게 명한 것이 아니냐 마음을 강하게 하고 담대히 하라 두려워 말며 놀라지 말라 네가 어디로 가든지 네 하나님 여호와가 너와 함께 하느니라' },
  { ref: '시편 23:1-3', text: '여호와는 나의 목자시니 내게 부족함이 없으리로다 그가 나를 푸른 풀밭에 누이시며 쉴 만한 물 가로 인도하시는도다 내 영혼을 소생시키시고 자기 이름을 위하여 의의 길로 인도하시는도다' },
  { ref: '빌립보서 4:13', text: '내게 능력 주시는 자 안에서 내가 모든 것을 할 수 있느니라' },
  { ref: '로마서 8:28', text: '우리가 알거니와 하나님을 사랑하는 자 곧 그 뜻대로 부르심을 입은 자들에게는 모든 것이 합력하여 선을 이루느니라' },
  { ref: '이사야 40:31', text: '오직 여호와를 앙망하는 자는 새 힘을 얻으리니 독수리가 날개치며 올라감 같을 것이요 달음질하여도 곤비치 아니하겠고 걸어가도 피곤치 아니하리로다' },
  { ref: '잠언 3:5-6', text: '너는 마음을 다하여 여호와를 의뢰하고 네 명철을 의지하지 말라 너는 범사에 그를 인정하라 그리하면 네 길을 지도하시리라' },
  { ref: '마태복음 11:28', text: '수고하고 무거운 짐 진 자들아 다 내게로 오라 내가 너희를 쉬게 하리라' },
  { ref: '예레미야 29:11', text: '여호와의 말씀이니라 너희를 향한 나의 생각은 평안이요 재앙이 아니니라 너희 장래에 소망을 주려 하는 것이니라' },
  { ref: '고린도후서 12:9', text: '내 은혜가 네게 족하도다 이는 내 능력이 약한 데서 온전하여짐이라' },
  { ref: '시편 46:10', text: '너희는 가만히 있어 내가 하나님 됨을 알지어다' },
  { ref: '요한복음 3:16', text: '하나님이 세상을 이처럼 사랑하사 독생자를 주셨으니 이는 저를 믿는 자마다 멸망치 않고 영생을 얻게 하려 하심이니라' },
  { ref: '히브리서 11:1', text: '믿음은 바라는 것들의 실상이요 보지 못하는 것들의 증거니' },
  { ref: '시편 119:105', text: '주의 말씀은 내 발에 등이요 내 길에 빛이니이다' },
  { ref: '갈라디아서 5:22-23', text: '오직 성령의 열매는 사랑과 희락과 화평과 오래 참음과 자비와 양선과 충성과 온유와 절제니 이같은 것을 금지할 법이 없느니라' },
]

function todayVerse() {
  const day = Math.floor(Date.now() / 86400000)
  return VERSES[day % VERSES.length]
}

export function useDailyVerse() {
  return todayVerse()
}

export default function DailyVersePanel() {
  const [open, setOpen] = useState(false)
  const verse = todayVerse()
  useModalClose(() => setOpen(false), open)

  return (
    <>
      {!open && (
        <button
          onClick={() => setOpen(true)}
          style={{
            position: 'fixed', left: 10, top: 90, zIndex: 90,
            background: 'rgba(42,31,26,.85)', color: '#fff', border: 'none',
            borderRadius: 10, padding: '5px 10px', fontSize: 12, fontWeight: 700,
            cursor: 'pointer', fontFamily: "'Noto Sans KR', sans-serif",
            backdropFilter: 'blur(6px)',
          }}
        >
          📖 오늘의 말씀
        </button>
      )}
      {open && (
        <div className="modal" onPointerDown={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div className="card">
            <h2 style={{ fontFamily: "'Gowun Batang', serif" }}>📖 오늘의 말씀</h2>
            <div className="verse">{verse.text}</div>
            <div className="ref">— {verse.ref}</div>
            <div className="row">
              <button className="btn s" onClick={() => setOpen(false)}>닫기</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
