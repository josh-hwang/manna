
# 폴더 구조와 작업 범위

```
plan/                  기획서·과제 정의서·배정 — 기획 앱(plan-web)이 쓴다. 에이전트는 읽기만 한다
  plan.json
  과제-정의서.md        "만들 것" 전부, 항목 제목 `### 이름 {#id}`
  배정.md               유닛 → 주도·짝
aidlc-docs/            AI-DLC 산출물 — Inception은 조장, Construction 설계는 에이전트가 쓴다
  inception/application-design/unit-of-work*.md
  construction/<유닛>/
src/
  app/
    (auth)/            로그인, 회원가입 — 강사 뼈대. 고치지 않는다.
    (modules)/
      events/          A 행사 관리
      tickets/         B 신청·티켓
      onsite/          C 현장 운영
      insights/        D 평가·통계
    page.tsx           홈 — 공개 행사 목록
    team/              조원 확인 화면
  components/
    ui/                공통 부품(Button, Card, Field, Input, Table, Notice, Badge ...) — 강사 뼈대
    site-header.tsx    공통 메뉴
  lib/
    supabase/          Supabase 연결 — 강사 뼈대. 고치지 않는다.
    auth.ts            로그인 사용자와 권한 — 강사 뼈대. 고치지 않는다.
    types.ts           데이터 타입 — 새 표를 더할 때만 덧붙인다
    site.ts            서비스 이름, 메뉴 — event.config.ts의 값을 읽는다
  event.config.ts      행사 이름·날짜·장소·주제 성구·색 — 기획서에서 자동 생성. 손으로 고치지 않는다
supabase/migrations/   데이터 구조(SQL). 0001_core.sql은 고치지 않고 번호를 더한다
scripts/seed.mjs       가짜 데이터 넣기
```

## 작업 범위 규칙

- 항목이 속한 모듈 폴더 안에서만 파일을 만들고 고친다. 예: 신청 폼이면 `src/app/(modules)/tickets/` 안에서만.
- 모듈 전용 부품은 모듈 폴더 안의 `_components/`에, 서버 액션은 `actions.ts`에 둔다.
- 모듈 폴더 밖의 파일을 고쳐야 하면 사용자에게 이유를 말하고 멈춘다. 조장이 정한다.
- 데이터 구조(표, 칸)를 바꿔야 하면 새 SQL 파일을 `supabase/migrations/`에 번호를 붙여 더한다. 같은 유닛의 다른 항목이 이미 만든 표는 그대로 쓴다(유닛 정의에 적혀 있다).
- 각 모듈 폴더의 `MODULE.md`에 그 모듈의 필수 기능과 쓰는 표가 적혀 있다. 먼저 읽는다.

## 주소 규칙

| 화면 | 주소 | 파일 |
| --- | --- | --- |
| 공개 행사 페이지 (A) | /events/[id] | (modules)/events/[id]/page.tsx |
| 참가 신청 (B) | /tickets/register/[eventId] | (modules)/tickets/register/[eventId]/page.tsx |
| 입장 체크인 (C, 주최자) | /onsite/[eventId]/checkin | (modules)/onsite/[eventId]/checkin/page.tsx |
| 질문 (C, 참가자) | /onsite/[eventId]/questions | (modules)/onsite/[eventId]/questions/page.tsx |
| 설문 (D, 참가자) | /insights/survey/[eventId] | (modules)/insights/survey/[eventId]/page.tsx |
| 대시보드 (D, 주최자) | /insights/[eventId] | (modules)/insights/[eventId]/page.tsx |
