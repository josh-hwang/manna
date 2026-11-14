/**
 * 화면 위 모달(상점·보물창고·설교 선택·말씀) 상태.
 * 하나라도 열려 있으면 3D 루프를 멈추고(frameloop 'never') 게임 키·상호작용을 무시한다.
 * 겹쳐 열릴 수 있으니 불리언이 아니라 개수로 센다.
 */
import { create } from 'zustand'

interface UiState {
  modals: number
  openModal(): void
  closeModal(): void
}

export const useUi = create<UiState>((set) => ({
  modals: 0,
  openModal: () => set((s) => ({ modals: s.modals + 1 })),
  closeModal: () => set((s) => ({ modals: Math.max(0, s.modals - 1) })),
}))

export const anyModalOpen = () => useUi.getState().modals > 0
