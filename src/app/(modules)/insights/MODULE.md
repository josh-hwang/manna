# D 평가·통계

담당자는 이 폴더 안에서만 작업한다. 조 공통 역할: **배포 주소와 계정 관리** (GitHub 저장소, Vercel, Supabase 계정, 환경 변수).

## 필수 기능

1. **만족도 설문** — `/insights/survey/[eventId]`. 신청한 참가자가 별점(1~5)과 한 줄 의견을 남긴다. 한 사람당 한 번.
2. **통계 대시보드** — `/insights/[eventId]`. 주최자가 신청 수, 입장 수(입장률), 설문 응답 수와 평균 별점을 본다.
3. **참가자 명단 보기** — 신청자 이름, 신청 시각, 입장 여부를 표로 본다.

## 쓰는 표

- `survey_responses` (읽기·쓰기)
- `events`, `registrations`, `checkins`, `questions`, `profiles` (읽기)
- 보안 규칙: 응답은 신청자만 한다. 주최자는 자기 행사의 응답, 신청자, 신청자 이름을 본다.
- 명단 화면은 반드시 `requireOrganizer()`로 막는다.

## 배포 담당 업무

- Vercel 환경 변수 `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` 관리 (Production, Preview 둘 다).
- 비밀 키가 GitHub에 올라갔다는 연락을 받으면 즉시 Supabase에서 키를 새로 발급하고 Vercel과 조원의 `.env.local`을 바꾼다.
- 발표 전날 운영 주소에 접속해 Supabase 프로젝트가 정지되지 않았는지 확인한다.
