/**
 * 시작하는 곳 마무리 (World 가 한 번 부른다):
 * - 처음이면 로비 안내, 다시 왔으면 "지난번 자리에서" 안내
 * - 실시간 예배 중이면 (앱을 연 뒤 아직 방을 옮기지 않았을 때만) 사랑홀 안으로
 * - 지금 있는 곳을 이 브라우저에 틈틈이 저장 (다음에 열면 여기서)
 */
import { useEffect } from 'react'
import { CHURCH } from '../config/church'
import { toast } from '../ui/Toast'
import { useWorship } from '../worship/worship'
import { usePlayer } from './player'
import { FIRST_ROOM, WORSHIP_ROOM, readStart, savePlace } from './startPlace'

/** 앱을 열고 이 시간 안에 예배 정보가 와야 사랑홀로 옮긴다 (늦게 오면 이미 돌아다니는 중이라 그대로) */
export const WORSHIP_JUMP_MS = 20_000
const SAVE_EVERY_MS = 2_000

export const placeName = (room: keyof typeof CHURCH.rooms) => `${CHURCH.rooms[room].floorLabel} ${CHURCH.rooms[room].name}`

export function useStartPlace() {
  useEffect(() => {
    const began = Date.now()
    const start = usePlayer.getState()
    const startRoom = start.room
    const reason = readStart().reason
    let movedByUser = false

    // 안내 한 줄
    const hello = setTimeout(() => {
      if (movedByUser || usePlayer.getState().room !== startRoom) return
      if (startRoom === FIRST_ROOM && reason === 'first')
        toast('사랑홀 로비예요 · 정면은 사랑홀, 양옆 계단은 2층과 B1 원형커피숍으로 이어져요')
      else if (reason === 'resume') toast(`지난번에 있던 ${placeName(startRoom)}에서 이어서 시작해요`)
    }, 900)

    // 실시간 예배 중이면 사랑홀에서
    const tryWorship = () => {
      if (movedByUser || Date.now() - began > WORSHIP_JUMP_MS) return
      if (!useWorship.getState().live || usePlayer.getState().room === WORSHIP_ROOM) return
      movedByUser = true // 한 번만
      usePlayer.getState().startAt(WORSHIP_ROOM)
      toast('지금 실시간 예배 중이라 사랑홀에서 시작해요 🙏')
    }
    const unWorship = useWorship.subscribe(tryWorship)
    void useWorship.getState().load().catch(() => {})
    tryWorship()

    // 지금 있는 곳 저장 (방을 옮기면 바로, 걷는 중에는 2초마다)
    let last = 0
    const save = () => {
      const s = usePlayer.getState()
      savePlace({ room: s.room, pos: s.pos, facing: s.facing })
      last = Date.now()
    }
    const unPlayer = usePlayer.subscribe((s, prev) => {
      if (s.room !== prev.room) {
        movedByUser = true // 방을 옮겼으면 (내가 걸어갔든 예배로 옮겼든) 이제 그대로 둔다
        save()
      } else if (s.pos !== prev.pos && Date.now() - last > SAVE_EVERY_MS) save()
    })
    addEventListener('pagehide', save)

    return () => {
      clearTimeout(hello)
      unWorship()
      unPlayer()
      removeEventListener('pagehide', save)
    }
  }, [])
}
