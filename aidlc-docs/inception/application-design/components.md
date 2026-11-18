# 공통 약속 — 만나

## 뼈대가 제공하는 공통 표와 함수 (고치지 않음)

| 표/함수 | 마이그레이션 | 용도 | 쓰는 유닛 |
| --- | --- | --- | --- |
| `events` | 0001 | 행사 정보 | 전체 (읽기) |
| `sessions` | 0001 | 순서표 | 전체 (읽기) |
| `invitees` | 0003 | 참가자 명단·토큰 | 전체 |
| `invitee_by_token(event_id, token)` | 0003 | 토큰으로 참가자 조회 | 전체 (참가자 화면) |
| `invitee_rsvp(event_id, token, ...)` | 0003 | 참석 응답 | signup |
| `invitee_join(event_id, name, ...)` | 0003 | 당일 등록(명단에 추가) | signup |
| `private.invitee_id(event_id, token)` | 0003 | 토큰→invitee_id (security definer) | 전체 (참가자 쓰기) |

## 유닛이 만드는 표 (각 유닛 마이그레이션에서)

| 유닛 | 새 표 | 용도 | 다른 유닛이 읽는가 |
| --- | --- | --- | --- |
| signup | `ticket_registrations` | 사전 신청·당일 등록 기록 | checkin이 읽음 |
| checkin | `attendance` | 입장 체크인 기록 | wrapup이 읽음 |
| worship | `song_votes`, `word_cloud_entries` | 곡 투표, 단어 구름 | wrapup이 읽음 |
| quiz | `quiz_questions`, `quiz_answers`, `quiz_scores` | 문제·응답·점수 | wrapup이 읽음 |
| live | `cheer_messages`, `photo_submissions`, `contact_exchanges` | 메시지·사진·연락처 | wrapup이 읽음 |
| wrapup | `thank_letters`, `prayer_requests`, `media_uploads`, `page_analytics` | 감사편지·기도제목·미디어·분석 | 없음 |

## 화면 목록

### 참가자 화면 (로그인 없음, ?t=토큰)

| 주소 | 화면 | 유닛 |
| --- | --- | --- |
| `/events/[id]?t=토큰` | 초대장·행사 안내 | invite |
| `/tickets/[eventId]?t=토큰` | 내 신청 확인 | signup |
| `/tickets/register/[eventId]` | 당일 등록 (누구나) | signup |
| `/onsite/[eventId]/checkin-self?t=토큰` | 온라인 입장 (셀프 체크인) | checkin |
| `/onsite/[eventId]/vote?t=토큰` | 다음 곡 투표·단어 보내기 | worship |
| `/onsite/[eventId]/light?t=토큰` | 불빛 화면 | worship |
| `/onsite/[eventId]/quiz?t=토큰` | 퀴즈 답하기 | quiz |
| `/onsite/[eventId]/message?t=토큰` | 응원·감사 메시지 보내기 | live |
| `/onsite/[eventId]/photo?t=토큰` | 사진 올리기 | live |
| `/onsite/[eventId]/contact?t=토큰` | 연락처 교환 | live |
| `/insights/survey/[eventId]?t=토큰` | 감사 편지·기도 제목 | wrapup |

### 주최자·무대 화면 (로그인)

| 주소 | 화면 | 유닛 |
| --- | --- | --- |
| `/events/[id]/manage` | 행사 관리·바로가기 | invite |
| `/onsite/[eventId]/checkin` | 입장 현황판 | checkin |
| `/onsite/[eventId]/vote/stage` | 투표 결과·단어 구름 송출 | worship |
| `/onsite/[eventId]/light/stage` | 불빛 인원 송출 | worship |
| `/onsite/[eventId]/quiz/manage` | 퀴즈 문제 관리 | quiz |
| `/onsite/[eventId]/quiz/stage` | 퀴즈 순위판 송출 | quiz |
| `/onsite/[eventId]/message/stage` | 메시지 벽 송출 | live |
| `/onsite/[eventId]/photo/stage` | 사진 슬라이드 송출 | live |
| `/insights/[eventId]` | 결과 대시보드 | wrapup |
