// 로비·안내(lobby) 유닛 전용 타입. 0010~0011 마이그레이션과 같은 모양이다.

export type EventGuide = {
  event_id: string;
  theme_verse: string | null;
  join_guide: string | null;
  updated_at: string;
};

export type LobbyStatus = {
  capacity: number | null;
  registered: number;
};
