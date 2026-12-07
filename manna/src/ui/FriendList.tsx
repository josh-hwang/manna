/** 👥 친구 목록 — 친구 추가 + 접속 중인 친구 위치 보기 */
import { useEffect, useState } from 'react'
import { useProfile } from '../state/profile'
import { usePlayer } from '../state/player'
import { getGlobalOnlineUsers } from './OnlinePanel'
import { useModalClose } from './useModalClose'
import { toast } from './Toast'
import { sendDm, useDm } from '../world/rooms/feat/sojeong/chat/dm'
import { isPreview } from '../state/previewData'

const KEY = 'manna.friends'
const readFriends = (): string[] => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') } catch { return [] }
}
const saveFriends = (f: string[]) => {
  try { localStorage.setItem(KEY, JSON.stringify(f)) } catch {}
}


let _setOpen: ((v: boolean) => void) | null = null
export const useFriendList = {
  show: () => _setOpen?.(true),
  hide: () => _setOpen?.(false),
}

export default function FriendList() {
  const [open, setOpen] = useState(false)
  const [friends, setFriends] = useState<string[]>(readFriends)
  const [addName, setAddName] = useState('')
  const myNick = useProfile((s) => s.profile?.nickname ?? '')
  usePlayer((s) => s.room) // re-render on room change
  const [, setTick] = useState(0)

  useEffect(() => { _setOpen = setOpen; return () => { _setOpen = null } }, [])
  // 접속자 목록 주기적 갱신
  useEffect(() => {
    if (!open) return
    const id = setInterval(() => setTick((t) => t + 1), 2000)
    return () => clearInterval(id)
  }, [open])
  useModalClose(() => setOpen(false), open)

  const allPeers = getGlobalOnlineUsers()

  const myId = useProfile((s) => s.profile?.id ?? '')

  const addFriend = () => {
    const name = addName.trim()
    if (!name || name === myNick) return toast('본인은 추가할 수 없어요')
    if (friends.includes(name)) return toast('이미 친구입니다')
    const next = [...friends, name]
    setFriends(next)
    saveFriends(next)
    setAddName('')
    toast(`${name}님을 친구로 추가했어요 👥`)
    // 상대방에게 친구 추가 알림 보내기
    const peer = allPeers.find((p) => p.nickname === name)
    if (peer) {
      void sendDm(
        { id: myId, nickname: myNick },
        { id: peer.id, nickname: name },
        'text', `👥 ${myNick}님이 친구로 추가했어요!`,
        isPreview(import.meta.env),
      ).catch(() => {})
    }
  }

  const removeFriend = (name: string) => {
    const next = friends.filter((f) => f !== name)
    setFriends(next)
    saveFriends(next)
  }

  if (!open) return null

  return (
    <div className="modal" onPointerDown={(e) => e.target === e.currentTarget && setOpen(false)}>
      <div className="card qt">
        <h2>👥 친구 목록</h2>
        <div className="sub">친구의 접속 상태와 위치를 확인하세요</div>

        <form style={{ display: 'flex', gap: 6, marginBottom: 12, width: '100%' }} onSubmit={(e) => { e.preventDefault(); addFriend() }}>
          <input
            style={{ flex: '1 1 auto', minWidth: 0, width: '70%', border: '1px solid var(--wood-light)', borderRadius: 10, padding: '8px 12px', fontSize: 14, fontFamily: 'inherit', boxSizing: 'border-box' }}
            value={addName}
            placeholder="닉네임으로 친구 추가"
            onChange={(e) => setAddName(e.target.value)}
          />
          <button className="btn p" type="submit" style={{ flex: '0 0 auto', padding: '8px 20px', whiteSpace: 'nowrap' }}>추가</button>
        </form>

        {friends.length === 0 && <div className="sub">아직 친구가 없어요. 닉네임을 입력해서 추가해 보세요!</div>}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {friends.map((name) => {
            const peer = allPeers.find((p) => p.nickname === name)
            const online = !!peer
            return (
              <div key={name} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                background: 'var(--paper)', border: '1px solid var(--wood-light)',
                borderRadius: 10, padding: '8px 12px',
              }}>
                <div>
                  <span style={{
                    display: 'inline-block', width: 8, height: 8, borderRadius: '50%',
                    background: online ? '#5cd85c' : '#aaa', marginRight: 8,
                  }} />
                  <span style={{ fontWeight: 700, fontSize: 14 }}>{name}</span>
                  {online && (
                    <span style={{ fontSize: 12, color: '#5cd85c', marginLeft: 8 }}>
                      접속 중
                    </span>
                  )}
                  {!online && (
                    <span style={{ fontSize: 12, color: 'var(--muted)', marginLeft: 8 }}>
                      오프라인
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  {online && peer && (
                    <button
                      onClick={() => { setOpen(false); useDm.getState().open({ id: peer.id, nickname: name }) }}
                      style={{ background: 'rgba(200,169,110,.2)', border: 'none', borderRadius: 6, padding: '3px 8px', fontSize: 11, color: 'var(--ink)', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 700 }}
                    >💬</button>
                  )}
                  <button
                    onClick={() => removeFriend(name)}
                    style={{ background: 'none', border: 'none', color: 'var(--muted)', fontSize: 14, cursor: 'pointer' }}
                  >✕</button>
                </div>
              </div>
            )
          })}
        </div>

        <div className="row">
          <button className="btn s" onClick={() => setOpen(false)}>닫기</button>
        </div>
      </div>
    </div>
  )
}
