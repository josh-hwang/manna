# 유닛 정의 — 만나

조원 수: 8명 (roster 비어 있음, 기본값)
유닛 수: 7개 (quiz 유닛에 짝 1명)

---

## 1. 행사 안내 (invite)

- **항목**: 행사 안내·초대 페이지 (#concert-1ksnbpn)
- **규모**: 소
- **모듈**: `src/app/(modules)/events/`
- **유닛 폴더**: `events/_invite/`
- **마이그레이션 번호**: 0010~0019
- **화면**: `/events/[id]?t=토큰` (참가자), `/events/[id]/manage` (주최자)

---

## 2. 참가 신청 (signup)

- **항목**: 초대 신청과 당일 등록 (#concert-1lr9i1c)
- **규모**: 중
- **모듈**: `src/app/(modules)/tickets/`
- **유닛 폴더**: `tickets/_signup/`
- **마이그레이션 번호**: 0020~0029
- **화면**: `/tickets/[eventId]?t=토큰` (참가자), `/tickets/register/[eventId]` (누구나)

---

## 3. 입장 (checkin)

- **항목**: 온라인 입장 체크인 (#concert-1dcrqoe)
- **규모**: 중
- **모듈**: `src/app/(modules)/onsite/`
- **유닛 폴더**: `onsite/_checkin/`
- **마이그레이션 번호**: 0030~0039
- **화면**: `/onsite/[eventId]/checkin-self?t=토큰` (참가자), `/onsite/[eventId]/checkin` (주최자)

---

## 4. 찬양 참여 (worship)

- **항목**:
  1. 다음 곡 투표와 단어 구름 (#concert-1ah29vc) [중]
  2. 휴대폰 불빛 화면 (#concert-c9lt4l) [소]
- **규모**: 중
- **모듈**: `src/app/(modules)/onsite/`
- **유닛 폴더**: `onsite/_worship/`
- **마이그레이션 번호**: 0040~0049
- **화면**: `/onsite/[eventId]/vote?t=토큰`, `/onsite/[eventId]/light?t=토큰` (참가자), `/onsite/[eventId]/vote/stage`, `/onsite/[eventId]/light/stage` (무대)

---

## 5. 퀴즈 (quiz)

- **항목**: 퀴즈 대회 점수판 (#concert-11azh23)
- **규모**: 대 — **주도 + 짝**
- **모듈**: `src/app/(modules)/onsite/`
- **유닛 폴더**: `onsite/_quiz/`
- **마이그레이션 번호**: 0050~0059
- **화면**: `/onsite/[eventId]/quiz?t=토큰` (참가자), `/onsite/[eventId]/quiz/manage` (주최자), `/onsite/[eventId]/quiz/stage` (무대)
- **스토리 나누기** (대 규모):
  1. 주도: 문제 관리 화면 + 참가자 답하기 화면 + 점수 계산 로직 + DB 표
  2. 짝: 순위판 송출 화면(실시간) + 문제별 1등 표시 (주도의 표를 읽음)
  - 짝은 주도의 첫 항목(문제 관리+답하기+DB 표)이 합쳐진 뒤에 시작

---

## 6. 현장 소통 (live)

- **항목**:
  1. 응원·감사 메시지 벽 (#concert-1sf5y94) [중]
  2. 캡쳐 사진 리뷰·큐티 인증 (#concert-fzd6wu) [중]
  3. 참가자끼리 연락처 교환 (#concert-b2dcoe) [중]
- **규모**: 중 (항목 3개)
- **모듈**: `src/app/(modules)/onsite/`
- **유닛 폴더**: `onsite/_live/`
- **마이그레이션 번호**: 0060~0069
- **화면**: `/onsite/[eventId]/message?t=토큰`, `/onsite/[eventId]/photo?t=토큰`, `/onsite/[eventId]/contact?t=토큰` (참가자), `/onsite/[eventId]/message/stage`, `/onsite/[eventId]/photo/stage` (무대)

---

## 7. 마무리 (wrapup)

- **항목**:
  1. 감사 편지·사진·영상·기도 제목 모으기 (#concert-orzs0p) [중]
  2. 참여 분석 화면 (#concert-og8m1b) [중]
- **규모**: 중 (항목 2개)
- **모듈**: `src/app/(modules)/insights/`
- **유닛 폴더**: `insights/_wrapup/`
- **마이그레이션 번호**: 0070~0079
- **화면**: `/insights/survey/[eventId]?t=토큰` (참가자), `/insights/[eventId]` (주최자)

---

## 제외 항목
- 이름표 출력 (#concert-1x4sltp) — 온라인 행사라 불필요
- 익명 쪽지/마니또 (#concert-12ev4c) — 선택, 대 규모, 여유 있으면 추가
