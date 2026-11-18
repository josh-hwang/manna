# 의존 행렬 — 만나 (8유닛)

## 의존 관계

| 유닛 (slug) | 의존하는 유닛 | 주고받는 것 |
|------------|-------------|-----------|
| lobby | (뼈대 0003) | `invitees` 표에서 참가자 정보 읽기 |
| worship | lobby | `addTalent()` 호출, `registrations` 표 읽기 (신청 확인) |
| praise | (없음) | 독립. `invitees`만 읽음 |
| quiz | lobby | `addTalent()` 호출 |
| prayer | lobby | `addTalent()` 호출 |
| bible | lobby | `addTalent()` 호출 |
| connect | (없음) | 독립. `invitees`만 읽음 |
| gallery | lobby | `addTalent()` 호출 |

## 시작 순서

```
뼈대(0003) ─── 모든 유닛이 invitees를 읽음
    │
    ▼
  lobby ──── talents/talent_log 표와 addTalent() 함수를 만듦
    │
    ├──▶ worship (lobby의 달란트 함수 필요)
    ├──▶ quiz (lobby의 달란트 함수 필요)
    ├──▶ prayer (lobby의 달란트 함수 필요)
    ├──▶ bible (lobby의 달란트 함수 필요)
    └──▶ gallery (lobby의 달란트 함수 필요)

  praise ──── 독립 (달란트 미사용, 동시 시작 가능)
  connect ─── 독립 (달란트 미사용, 동시 시작 가능)
```

## 임시 규칙 (선행이 없을 때)

- **달란트 함수가 아직 없을 때**: 각 유닛은 달란트 적립 호출 부분을 `// TODO: addTalent()` 주석으로 남기고, lobby가 합쳐진 뒤 연결한다.
- **praise, connect**: lobby에 의존하지 않으므로 즉시 시작 가능.
- **worship의 registrations 의존**: lobby의 신청 표가 없으면, `invitees` 표의 전원을 참가자로 간주하고 시작.

## 대 규모 유닛 스토리 순서

### quiz (대)
1. `quiz-1`: 문제 데이터 구조 + 주최자 문제 열기 화면 → 선행 없음
2. `quiz-2`: 참가자 답하기 + 점수 합산 → quiz-1 이후
3. `quiz-3`: 송출 순위판 + 명예의전당 → quiz-2 이후

### prayer (대)
1. `prayer-1`: 마니또 랜덤 매칭 로직 + 주최자 매칭 실행 → 선행 없음
2. `prayer-2`: 참가자 마니또 확인 + 익명 쪽지 → prayer-1 이후
3. `prayer-3`: 기도 제목 게시판 + 공개 버튼 → prayer-1 이후 (prayer-2와 병렬 가능)
