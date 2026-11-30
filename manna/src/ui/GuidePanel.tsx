import { useState } from 'react'
import { create } from 'zustand'
import { CHURCH } from '../config/church'
import { usePlayer } from '../state/player'
import { toast } from './Toast'
import { useModalClose } from './useModalClose'
import { GUIDE_DESTINATIONS, findRoomRoute, useGuide, type GuideDestination } from '../world/guide'

const FLOORS: GuideDestination['floor'][] = ['1F', '2F', 'B1', 'B2']

export const useGuideModal = create<{ open: boolean; show(): void; close(): void }>((set) => ({
  open: false,
  show() {
    set({ open: true })
  },
  close() {
    set({ open: false })
  },
}))

/** 길잡이 안내 배너 (화면 왼쪽 상단) + 홀 선택 모달 */
export default function GuidePanel() {
  const open = useGuideModal((s) => s.open)
  const close = useGuideModal((s) => s.close)
  const room = usePlayer((s) => s.room)
  const pos = usePlayer((s) => s.pos)
  const targetRoom = useGuide((s) => s.targetRoom)
  const targetLabel = useGuide((s) => s.targetLabel)
  const autoWalk = useGuide((s) => s.autoWalk)
  const [floor, setFloor] = useState<GuideDestination['floor']>('1F')

  useModalClose(close, open)

  const pickHall = (d: GuideDestination, instant = false) => {
    if (d.room === room) {
      toast(`이미 ${d.label}에 있어요`)
      useGuide.getState().stopGuide()
      close()
      return
    }
    if (instant) {
      useGuide.getState().stopGuide()
      usePlayer.getState().changeRoom(d.room)
      toast(`${d.label}(으)로 바로 이동했어요`)
      close()
      return
    }
    useGuide.getState().startGuide(d.room, d.label, true)
    toast(`🧭 ${d.label} 동선 안내를 시작합니다`)
    close()
  }

  const route = targetRoom && targetRoom !== room ? findRoomRoute(room, targetRoom, pos) : []
  const nextName = route.length > 0 ? CHURCH.rooms[route[0].to].name : null

  return (
    <>
      {targetRoom && targetRoom !== room && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          style={{
            position: 'fixed', top: 102, left: 12, zIndex: 3, maxWidth: 'calc(100vw - 24px)',
            background: 'rgba(255,250,242,.95)', color: 'var(--ink)', borderRadius: 14, padding: '8px 10px',
            boxShadow: '0 4px 16px rgba(0,0,0,.25)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, fontSize: 12,
          }}
        >
          <span style={{ fontWeight: 700 }}>
            🧭 {targetLabel}
            {nextName ? ` → 다음: ${nextName}` : ''}
          </span>
          <button
            onClick={() => useGuide.getState().setAutoWalk(!autoWalk)}
            style={{
              border: 0, borderRadius: 999, padding: '4px 9px', fontSize: 11, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer',
              background: autoWalk ? 'var(--ink)' : 'var(--sand)', color: autoWalk ? '#fff' : 'var(--ink)',
            }}
          >
            {autoWalk ? '⏸ 걷기 중지' : '🚶 따라 걷기'}
          </button>
          <button
            onClick={() => {
              const dest = targetRoom
              const lbl = targetLabel
              useGuide.getState().stopGuide()
              usePlayer.getState().changeRoom(dest)
              toast(`${lbl ?? CHURCH.rooms[dest].name}(으)로 바로 이동했어요`)
            }}
            style={{
              border: 0, borderRadius: 999, padding: '4px 9px', fontSize: 11, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer',
              background: 'var(--wood)', color: '#fff',
            }}
          >
            🚀 바로 이동
          </button>
          <button
            aria-label="길 안내 끄기"
            onClick={() => useGuide.getState().stopGuide()}
            style={{
              border: 0, borderRadius: 999, padding: '4px 8px', fontSize: 11, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer',
              background: 'var(--sand)', color: 'var(--ink)',
            }}
          >
            ✕
          </button>
        </div>
      )}

      {open && (
        <div className="modal" role="dialog" aria-modal="true" aria-label="홀별 길잡이 안내" onClick={close}>
          <div className="card" onClick={(e) => e.stopPropagation()}>
            <h2>🧭 홀별 길잡이</h2>
            <div className="sub">홀을 누르면 바닥에 동선 화살표가 표시되고 이동을 안내합니다.</div>

            <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
              {FLOORS.map((f) => (
                <button
                  key={f}
                  onClick={() => setFloor(f)}
                  aria-pressed={floor === f}
                  style={{
                    flex: 1, border: 0, borderRadius: 10, padding: '7px 0', fontWeight: 700, fontSize: 13, fontFamily: 'inherit', cursor: 'pointer',
                    background: floor === f ? 'var(--ink)' : 'var(--sand)', color: floor === f ? '#fff' : 'var(--ink)',
                  }}
                >
                  {f}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {GUIDE_DESTINATIONS.filter((d) => d.floor === floor).map((d) => {
                const here = d.room === room
                const rSteps = here ? [] : findRoomRoute(room, d.room, pos)
                const pathSummary = here
                  ? '현재 위치'
                  : rSteps.map((s) => CHURCH.rooms[s.to].name).join(' → ')
                return (
                  <div
                    key={d.room}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8,
                      background: here ? 'var(--sand)' : 'var(--cream)', borderRadius: 12, padding: '10px 12px',
                    }}
                  >
                    <button
                      onClick={() => pickHall(d, false)}
                      style={{
                        flex: 1, border: 0, background: 'none', textAlign: 'left', padding: 0, cursor: 'pointer', fontFamily: 'inherit', color: 'var(--ink)',
                      }}
                    >
                      <div style={{ fontWeight: 700, fontSize: 14 }}>
                        {d.emoji ? `${d.emoji} ` : ''}{d.label}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>{pathSummary}</div>
                    </button>
                    {!here && (
                      <button
                        onClick={() => pickHall(d, true)}
                        style={{
                          border: 0, borderRadius: 999, padding: '6px 10px', fontSize: 11, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer',
                          background: 'var(--paper)', color: 'var(--ink)', whiteSpace: 'nowrap',
                        }}
                      >
                        바로 이동
                      </button>
                    )}
                  </div>
                )
              })}
            </div>

            <div className="row">
              {targetRoom && (
                <button className="btn s" onClick={() => { useGuide.getState().stopGuide(); close() }}>
                  안내 끄기
                </button>
              )}
              <button className="btn p" onClick={close}>닫기</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
