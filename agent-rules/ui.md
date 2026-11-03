
# 화면 규칙

- 버튼, 입력 칸, 표, 상자는 `@/components/ui`의 공통 부품을 쓴다. 같은 것을 새로 만들지 않는다.
- 색은 정해진 이름만 쓴다: `bg-primary`, `text-muted`, `border-border`, `bg-surface`, `text-danger`, `text-success`.
  `bg-blue-500`처럼 색을 직접 고르지 않는다.
- 화면 맨 위에는 `<PageHeader title="..." />`를 둔다.
- 오류와 안내는 `<Notice tone="error">`로 보여 준다. 알림창(alert)을 쓰지 않는다.
- 데이터가 없을 때는 `<EmptyState />`로 다음에 할 일을 알려 준다.
- 모든 문구는 한국어로, "~합니다" 체로 쓴다.
- 휴대폰에서 버튼은 손가락으로 누르기 쉽게 크게(높이 44px 이상) 만든다.
