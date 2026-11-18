# 갤러리 (gallery) 유닛 설계

## 항목 1: 응원·감사 메시지 벽 (#concert-1sf5y94)

### 화면 목록

| 경로 | 쓰는 사람 | 설명 |
|------|----------|------|
| `/onsite/[eventId]/message?t=토큰` | 참가자 | 메시지 입력 폼 + 보낸 메시지 목록 |
| `/onsite/[eventId]/message/stage` | 주최자(송출) | 메시지 벽 (실시간 Realtime) |
| `/onsite/[eventId]/message/manage` | 주최자 | 메시지 목록 + 숨기기 버튼 |

### 데이터 표

**cheer_messages** (마이그레이션 0080)

| 열 | 타입 | 설명 |
|----|------|------|
| id | uuid PK | |
| event_id | uuid FK→events | |
| invitee_id | uuid FK→invitees | |
| body | text (1~200자) | 메시지 내용 |
| is_hidden | boolean default false | 주최자가 숨김 |
| created_at | timestamptz | |

### 흐름

1. 참가자가 메시지 입력 → "보내기" 클릭
2. 서버 액션이 `gallery_send_message(event, token, body)` 호출 (security definer)
3. 송출 화면이 Supabase Realtime `postgres_changes`로 새 메시지 실시간 수신
4. 주최자 관리 화면에서 "숨기기" → `is_hidden = true` → 송출에서 사라짐

### 확인 방법

1. 참가자 주소(`/onsite/<id>/message?t=토큰`)에서 메시지를 보내면 송출 화면(`/onsite/<id>/message/stage`)에 몇 초 안에 나타난다
2. 주최자 관리(`/onsite/<id>/message/manage`)에서 숨기기를 누르면 송출 화면에서 사라진다
3. 토큰 없이 참가자 주소를 열면 오류 메시지가 보인다
