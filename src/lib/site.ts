// 조 서비스 이름과 공통 메뉴. 3주차에 조 이름으로 바꾼다.
export const site = {
  name: "우리 조 행사 플랫폼",
  description: "당일 행사의 신청, 입장, 질문, 설문을 한 곳에서",
};

// 공통 메뉴. organizerOnly가 true면 주최자에게만 보인다.
export const navItems = [
  { href: "/events", label: "행사 관리", module: "A", organizerOnly: true },
  { href: "/tickets", label: "내 티켓", module: "B", organizerOnly: false },
  { href: "/onsite", label: "현장", module: "C", organizerOnly: false },
  { href: "/insights", label: "통계", module: "D", organizerOnly: true },
] as const;
