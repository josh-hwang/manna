import { create } from 'zustand'

export type BulletinTab = 'worship' | 'pastors' | 'events'

export interface BulletinSection {
  id: BulletinTab
  label: string
  emoji: string
  title: string
  subtitle: string
  items: { heading: string; detail: string }[]
  /** 추후 교회/행사 웹페이지 주소를 넣으면 '웹페이지 열기' 버튼이 활성화됩니다 */
  url?: string
}

/**
 * 사랑홀 로비 계단 옆 게시판 콘텐츠 (추후 전달받는 실제 내용·URL로 이 배열만 교체하면 됩니다).
 */
export const BULLETIN_SECTIONS: BulletinSection[] = [
  {
    id: 'worship',
    label: '예배시간',
    emoji: '⛪',
    title: '예배시간 안내',
    subtitle: '양재 온누리교회 주요 예배 안내입니다 (상세 시간은 추후 확정 반영).',
    items: [
      { heading: '주일 예배', detail: '1부 · 2부 · 3부 · 4부 (추후 확정 시간 업데이트 예정)' },
      { heading: '다음세대 / 청년 예배', detail: '사랑홀 · 비전홀 · 드림홀 · JDS홀 등 각 부서별 예배' },
      { heading: '수요 · 금요 · 새벽기도', detail: '사랑홀 및 각 기도처에서 함께 예배합니다.' },
    ],
    url: '',
  },
  {
    id: 'pastors',
    label: '목사님 소개',
    emoji: '🙏',
    title: '목사님 소개',
    subtitle: '교역자 및 섬기는 분들 소개 공간입니다 (자료 전달 후 반영 예정).',
    items: [
      { heading: '담임목사님', detail: '프로필 및 인사말 연결 예정' },
      { heading: '양재 담당 교역자', detail: '교구 · 부서별 담당 목사님/전도사님 안내 예정' },
    ],
    url: '',
  },
  {
    id: 'events',
    label: '행사 소개',
    emoji: '✨',
    title: '행사 · 모임 소개',
    subtitle: '만나 온라인 캠퍼스 및 공동체 주요 행사 안내입니다.',
    items: [
      { heading: '행사 안내 페이지', detail: '추후 전달되는 공식 안내 웹페이지와 바로 연결됩니다.' },
      { heading: '층별 안내', detail: '1F 사랑홀 · 로비, B1 원형커피숍 · 화평/기쁨홀, B2 드림홀 · 식당 · 부서실' },
    ],
    url: '',
  },
]

interface BulletinState {
  openTab: BulletinTab | null
  open(tab?: BulletinTab): void
  setTab(tab: BulletinTab): void
  close(): void
}

export const useBulletin = create<BulletinState>((set) => ({
  openTab: null,
  open(tab = 'worship') {
    set({ openTab: tab })
  },
  setTab(tab) {
    set({ openTab: tab })
  },
  close() {
    set({ openTab: null })
  },
}))
