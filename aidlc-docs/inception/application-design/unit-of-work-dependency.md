# 유닛 의존 행렬 — 만나

## 의존 관계

| 유닛 | 선행 유닛 | 이유 |
| --- | --- | --- |
| invite | (없음) | 뼈대의 events, invitees만 사용 |
| signup | (없음) | 뼈대의 invitees, invitee_join만 사용 |
| checkin | (없음) | 뼈대의 invitees만 사용. signup의 당일 등록자도 invitees에 들어가므로 같은 표 |
| worship | (없음) | 독립적. invitees만 읽음 |
| quiz | (없음) | 독립적. invitees만 읽음 |
| quiz-pair | **quiz (주도)** | 주도가 만든 quiz_questions, quiz_answers 표를 읽어 순위판 표시 |
| live | (없음) | 독립적. invitees만 읽음 |
| wrapup | checkin, worship, quiz, live (약한 의존) | 참여 분석이 다른 유닛의 표를 읽기만 함. 해당 표가 없으면 "데이터 없음" 표시 |

## 동시 시작 가능

invite, signup, checkin, worship, quiz(주도), live → 모두 동시에 시작 가능
quiz-pair → quiz 주도의 첫 커밋이 main에 합쳐진 뒤 시작
wrapup → 다른 유닛이 없어도 감사 편지·기도 제목은 바로 시작 가능. 참여 분석은 다른 유닛 표가 있어야 의미 있으므로 나중에

## 그림

```
invite ──────────────────────────────┐
signup ──────────────────────────────┤
checkin ─────────────────────────────┤
worship ─────────────────────────────┤──→ wrapup (참여 분석이 읽기만)
quiz(주도) ──→ quiz(짝)             │
live ────────────────────────────────┘
```
