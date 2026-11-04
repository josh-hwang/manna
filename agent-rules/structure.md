
# 폴더 구조와 작업 범위

```
plan/                  기획서·과제 정의서·배정 — 기획 앱(plan-web)이 쓴다. 에이전트는 읽기만 한다
  plan.json
  과제-정의서.md        "만들 것" 전부, 항목 제목 `### 이름 {#id}`
  배정.md               유닛 → 주도·짝(짝이 맡는 항목 포함)
aidlc-docs/            AI-DLC 산출물 — Inception은 조장, Construction 설계는 에이전트가 쓴다
  inception/application-design/unit-of-work*.md, components.md
  construction/<유닛 slug>/design.md
src/
  app/
    (auth)/            로그인, 회원가입(주최자용) — 강사 뼈대. 고치지 않는다.
    (modules)/
      events/          A 행사·순서·명단·초대장
      tickets/         B 신청·티켓·좌석
      onsite/          C 입장·현장 참여 (보통 유닛 여러 개가 같이 쓴다)
      insights/        D 설문·결과·편지·명단
    page.tsx           홈 — 공개 행사 목록
    team/              조원 확인 화면
  components/
    ui/                공통 부품(Button, Card, Field, Input, Table, Notice, Badge ...) — 강사 뼈대
    site-header.tsx    공통 메뉴
  lib/
    supabase/          Supabase 연결 — 강사 뼈대. 고치지 않는다.
    auth.ts            로그인 사용자(주최자)와 권한 — 강사 뼈대. 고치지 않는다.
    invitee.ts         로그인 없는 참가자를 ?t=토큰으로 알아보기(inviteeFromToken) — 강사 뼈대
    types.ts           공통 데이터 타입 — 강사 뼈대. 유닛 타입은 유닛 폴더에 둔다
    site.ts            서비스 이름, 메뉴
supabase/migrations/   데이터 구조(SQL). 0001~0003은 뼈대(0003 = 참가자 명단·토큰). 유닛은 정해진 번호 범위에서 더한다
scripts/seed.mjs       가짜 데이터 넣기(주최자, 공개 행사, 순서, 참가자 명단·좌석·응답)
```

## 작업 범위 규칙

- 항목이 속한 모듈 폴더 안에서만 파일을 만들고 고친다. 예: 신청 폼이면 `src/app/(modules)/tickets/` 안에서만.
- **한 모듈을 여러 유닛이 쓴다.** 화면은 화면마다 폴더(`<모듈>/[eventId]/<화면>/page.tsx`)에, 서버 액션은 그 화면 폴더의 `actions.ts`에 둔다. 유닛 전용 타입·부품·도우미는 `<모듈>/_<유닛 slug>/`(예: `onsite/_live/types.ts`)에 둔다. `<모듈>/types.ts`, `<모듈>/actions.ts`, `<모듈>/_components/` 같은 이름 없는 공용 파일은 만들지 않는다.
- 모듈 폴더 밖의 파일을 고쳐야 하면 사용자에게 이유를 말하고 멈춘다. 조장이 정한다.
- 데이터 구조(표, 칸)를 바꿔야 하면 `unit-of-work.md`에 적힌 **이 유닛의 번호 범위** 안에서 항목마다 새 SQL 파일을 더한다(예: 유닛 범위 `0020~0029` → `0020_tickets.sql`, `0021_checkin.sql`). 같은 유닛의 다른 항목이 이미 만든 표는 그대로 쓴다.
- 파일 업로드(사진 등)는 서버 액션으로 받지 않는다(기본 1 MB 제한, `next.config.ts`는 고치지 않는다). 브라우저에서 Supabase Storage로 바로 올리고, 올릴 자리는 토큰을 확인하는 DB 함수가 내준다.
- 각 모듈 폴더의 `MODULE.md`에 그 모듈의 범위와 약속이 적혀 있다. 먼저 읽는다.

## 주소 규칙

참가자 화면은 로그인 없이 `?t=<토큰>`으로 들어온다. 주최자·무대 화면은 주최자 로그인(`requireOrganizer()`).

| 화면 | 주소 | 쓰는 사람 |
| --- | --- | --- |
| 초대장(공개 행사 페이지) | /events/[id]?t=토큰 | 참가자 |
| 행사 관리(당일 화면 바로가기) | /events/[id]/manage | 주최자 |
| 누구나 신청 | /tickets/register/[eventId] | 누구나(행사 `open_join`이 켜져 있을 때) |
| 내 티켓 | /tickets/[eventId]?t=토큰 | 참가자 |
| 입구 체크인 | /onsite/[eventId]/checkin | 주최자 |
| 현장 참여 화면 | /onsite/[eventId]/<화면>?t=토큰 | 참가자 |
| 무대 화면 | /onsite/[eventId]/<화면>/stage | 주최자(프로젝터) |
| 설문 | /insights/survey/[eventId]?t=토큰 | 참가자 |
| 결과 | /insights/[eventId] | 주최자 |
