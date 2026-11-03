# C 현장 운영

담당자는 이 폴더 안에서만 작업한다. 조 공통 역할: **화면 디자인 통일** (`src/components/ui/`, `src/app/globals.css` 관리).

## 필수 기능

1. **입장 QR 체크인** — `/onsite/[eventId]/checkin`. 주최자가 휴대폰 카메라로 QR을 찍으면(`html5-qrcode`) `registrations`에서 같은 `qr_token`을 찾아 `checkins`에 한 줄 넣는다. 이미 입장했으면 "이미 입장" 표시.
2. **입장 현황판** — 신청 인원 대비 입장 인원을 크게 보여 준다. 실시간으로 갱신한다.
3. **실시간 질문과 공감 투표** — `/onsite/[eventId]/questions`. 신청한 참가자가 질문을 올리고, 남의 질문에 공감을 누른다. 공감 많은 순으로 정렬. 주최자는 '답변 완료', '숨김'을 표시한다.

## 쓰는 표

- `checkins`, `questions`, `question_votes` (읽기·쓰기), `question_vote_counts` (공감 수, 읽기 전용)
- `registrations`, `events`, `sessions` (읽기)
- 보안 규칙: 입장 처리는 그 행사의 주최자만 한다. 질문은 신청자만 올리고 신청자와 주최자만 본다.
- 참가자끼리는 서로의 이름(profiles)을 볼 수 없다. 질문은 익명으로 보여 준다.
- 실시간: `questions`, `question_votes`, `checkins`는 실시간 전송이 켜져 있다.

## 주의

- 휴대폰 카메라는 https 주소에서만 켜진다. 내 PC(`localhost`)에서는 되지만, 같은 와이파이의 휴대폰으로 PC 주소에 접속하면 안 된다. 휴대폰 시험은 Vercel 미리보기 주소에서 한다.
- 카메라가 안 되는 경우를 대비해 "이름 검색 수동 체크인"(확장 기능)을 고려한다.
