// 로비·안내(lobby) 유닛 전용 표시 도우미.

// "2026-12-26" → "2026년 12월 26일 (토)"
export function formatEventDate(date: string | null): string {
  if (!date) return "일시는 곧 안내드립니다";
  const d = new Date(`${date}T00:00:00+09:00`);
  if (Number.isNaN(d.getTime())) return date;
  const weekday = new Intl.DateTimeFormat("ko-KR", { weekday: "short", timeZone: "Asia/Seoul" }).format(d);
  const [y, m, day] = date.split("-").map(Number);
  return `${y}년 ${m}월 ${day}일 (${weekday})`;
}

// "17:00:00" → "17:00"
export function formatTime(time: string | null): string {
  return time ? time.slice(0, 5) : "";
}
