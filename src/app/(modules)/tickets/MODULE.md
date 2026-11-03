# B 신청·티켓

담당자는 이 폴더 안에서만 작업한다. 조 공통 역할: **데이터 구조 변경 창구** (`supabase/migrations/`, `src/lib/types.ts` 관리).

## 필수 기능

1. **참가 신청 폼** — `/tickets/register/[eventId]`. 로그인한 참가자가 공개 행사에 신청한다. 이미 신청했으면 티켓으로 안내한다.
2. **QR 티켓 발급** — 신청 한 건의 `qr_token` 값을 QR 그림으로 보여 준다. (`qrcode` 패키지의 `toDataURL`)
3. **내 신청 확인** — `/tickets`. 내가 신청한 행사 목록과 각 QR 티켓.

## 쓰는 표

- `registrations` (읽기·쓰기), `events`, `sessions` (읽기)
- 보안 규칙: 참가자는 공개 행사에 자기 이름으로만 신청한다. 신청 후에는 `status`만 바꿀 수 있고, 참가자는 '취소'로만 바꿀 수 있다. `qr_token`은 바꿀 수 없다.

## 주는 것

- `registrations.qr_token` → C가 QR을 찍어 이 값으로 신청을 찾는다. **QR에는 qr_token 값만 담는다.** (주소나 이름을 넣지 않는다)
- 신청 내역 → D 통계와 명단

## 데이터 구조 변경 창구 업무

1. 조원이 표·칸 변경을 요청하면 `supabase/migrations/0003_설명.sql`처럼 새 번호로 SQL을 만든다. 기존 파일은 고치지 않는다.
2. 새 표에는 반드시 `enable row level security`와 보안 규칙을 함께 만든다.
3. Supabase SQL Editor에서 실행하고, `src/lib/types.ts`를 고치고, 통합 약속 문서에 기록한 뒤 조원 전체에게 알린다.
