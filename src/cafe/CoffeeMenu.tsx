/** 원형커피숍 카운터 '커피 받기' 시트 — 무료 음료 4가지. 고르면 내 캐릭터가 컵을 든다(서버 저장 없음). */
import { useEffect } from 'react'
import { create } from 'zustand'
import { usePlayer } from '../state/player'
import { toast } from '../ui/Toast'
import { useModalClose } from '../ui/useModalClose'
import { DRINKS, type DrinkId } from './drinks'

export const useCoffeeMenu = create<{ open: boolean; show(): void; hide(): void }>((set) => ({
  open: false,
  show: () => set({ open: true }),
  hide: () => set({ open: false }),
}))

const ICON: Record<DrinkId, string> = { americano: '☕', latte: '🥛', yuja: '🍋', choco: '🍫' }

export default function CoffeeMenu() {
  const open = useCoffeeMenu((s) => s.open)
  const hide = useCoffeeMenu((s) => s.hide)
  const current = usePlayer((s) => s.drink)

  // 커피숍을 떠나면(언마운트) 닫힌 상태로
  useEffect(() => () => useCoffeeMenu.getState().hide(), [])
  // Esc 닫기 + 모달 플래그 (열려 있을 때만 — 그동안 3D 멈춤·게임 키 무시)
  useModalClose(hide, open)

  if (!open) return null
  const take = (id: DrinkId, name: string) => {
    usePlayer.getState().setDrink(id)
    toast(`${name} 받았어요 ☕`)
    hide()
  }
  return (
    <div className="modal sheet" onPointerDown={(e) => e.target === e.currentTarget && hide()}>
      <div className="card">
        <h2>☕ 무엇을 마실까요?</h2>
        <div className="sub">달란트는 들지 않아요. 컵을 들고 커피숍을 돌아다닐 수 있어요.</div>
        <div className="drinks">
          {DRINKS.map((d) => (
            <button key={d.id} className={`drink${current === d.id ? ' on' : ''}`} onClick={() => take(d.id, d.name)}>
              <span aria-hidden>{ICON[d.id]}</span>
              <b>{d.name}</b>
            </button>
          ))}
        </div>
        <div className="row">
          <button className="btn s" onClick={hide}>닫기</button>
        </div>
      </div>
    </div>
  )
}
