# 공통 약속 — 만나 (온라인 교회 메타버스)

## 여러 유닛이 같이 쓰는 표

| 표 이름 | 만드는 유닛 | 읽는 유닛 | 설명 |
|---------|-----------|----------|------|
| `invitees` (뼈대 0003) | (뼈대) | 전체 | 초대 명단, 토큰, 이름, 구분 |
| `talents` | lobby | worship, quiz, prayer, bible, gallery | 달란트 잔액·내역 |
| `talent_log` | lobby | worship, quiz, prayer, bible, gallery | 달란트 적립/사용 이력 |
| `registrations` | lobby | worship, entry 확인 | 신청·등록 정보 |
| `checkins` | worship | 전체 (입장 확인) | 예배 입장 기록 |
| `quiz_scores` | quiz | quiz | 퀴즈 점수·순위 |
| `prayer_matches` | prayer | prayer | 마니또 기도 매칭 |
| `prayer_notes` | prayer | prayer | 익명 기도 쪽지 |
| `bible_progress` | bible | bible | 성경통독·큐티 진행 |
| `messages` | gallery | gallery | 응원·감사 메시지 |
| `photos` | gallery | gallery | 사진·영상·큐티 인증 |
| `contacts` | connect | connect | 연락처 교환 요청·동의 |
| `votes` | praise | praise | 곡 투표 |
| `reactions` | worship | worship | 예배 리액션 |

## 공통 함수

| 함수 | 위치 | 설명 |
|------|------|------|
| `inviteeFromToken()` | `src/lib/invitee.ts` (뼈대) | 토큰에서 참가자 정보 가져오기 |
| `addTalent(inviteeId, amount, reason)` | `src/lib/talent.ts` (lobby 유닛이 만듦) | 달란트 적립 |
| `getTalentBalance(inviteeId)` | `src/lib/talent.ts` | 달란트 잔액 조회 |

## 화면 목록

### 참가자 화면 (`?t=토큰`)

| 장소 | 경로 | 유닛 | 설명 |
|------|------|------|------|
| 로비 | `/` | lobby | 행사 안내, 장소 지도/메뉴, 내 달란트, 신청 |
| 예배당 | `/worship` | worship | 실시간 예배, 유튜브 임베드, 리액션, 출석 |
| 찬양 무대 | `/praise` | praise | 곡 투표, 단어 구름, 불빛 화면 |
| 퀴즈 광장 | `/quiz` | quiz | 퀴즈 답하기, 내 점수, 명예의전당 |
| 기도실 | `/prayer` | prayer | 내 마니또, 기도 쪽지 보내기/받기 |
| 말씀방 | `/bible` | bible | 큐티, 오늘의 말씀, 성경통독, 릴레이 타이핑 |
| 교제 광장 | `/connect` | connect | 참가자 목록, 연락처 교환, 1대1 채팅, MBTI |
| 갤러리 | `/gallery` | gallery | 메시지 벽, 사진 올리기, 감사 편지, 모음 |

### 주최자 화면 (로그인)

| 경로 | 유닛 | 설명 |
|------|------|------|
| `/admin` | lobby | 대시보드: 신청 현황, 입장 현황, 달란트 통계 |
| `/admin/worship` | worship | 예배 관리, 리액션 현황 |
| `/admin/quiz` | quiz | 문제 관리, 점수판 |
| `/admin/prayer` | prayer | 마니또 매칭 실행, 기도 쪽지 관리 |
| `/admin/gallery` | gallery | 메시지 숨기기, 사진 관리 |

### 송출(무대) 화면

| 경로 | 유닛 | 설명 |
|------|------|------|
| `/stage/quiz` | quiz | 문제·정답·순위판 |
| `/stage/praise` | praise | 투표 막대, 단어 구름 |
| `/stage/gallery` | gallery | 메시지 벽, 사진 슬라이드 |
| `/stage/worship` | worship | 리액션 집계, 입장 인원 |
