# AI-DLC 유닛 안에서 일하는 규칙 (이 과정에서 AI-DLC 원본보다 우선한다)

이 저장소의 과제 정의서(`plan/과제-정의서.md`)는 AI-DLC Inception을 거쳐 유닛으로 나뉜다. 원본 규칙은 `.kiro/steering/aws-aidlc-rules/`와 `.kiro/aws-aidlc-rule-details/`(awslabs/aidlc-workflows, MIT-0)이며 "Using AI-DLC, …"로 시작하는 요청에만 켜진다. **이 파일이 원본과 다르면 이 파일을 따른다.** 수업 시간(2주차 40분 안팎)과 AI 사용량에 맞춘 축소판이다.

## Inception (조당 한 번, 조장이 자기 PC의 AI 코딩 에이전트에서)

시작 문구는 한 줄이다: `Using AI-DLC, agent-rules/aidlc.md의 Inception을 해 주세요.` 필요한 것은 모두 저장소에 있다.

**어떤 도구든 먼저 원본 흐름을 읽는다.** Kiro는 `.kiro/steering/`을 자동으로 읽지만 다른 도구(Claude Code, Codex, Copilot, Antigravity)는 그렇지 않다. 그러니 시작 문구를 받으면 `.kiro/steering/aws-aidlc-rules/core-workflow.md`를 직접 읽고, 그 파일이 가리키는 단계별 규칙을 `.kiro/aws-aidlc-rule-details/`에서 읽는다. 아래 표의 건너뛰는 단계와 질문·승인 방식은 이 파일이 우선이다.

- 과제 정의서: `plan/과제-정의서.md`(항목마다 `{#id}`, 규모, 완료 조건)
- 조원 수: `plan/plan.json`의 `roster`에서 이름이 있는 사람 수(없으면 8명). 유닛은 조원이 각자 하나를 주도할 수 있게 **조원 수 이하**로 나누고, 규모 큰 유닛에는 짝이 붙는다고 보고 나눈다.
- 깊이는 소규모 행사 수준. 끝나면 `aidlc-docs/`를 `main`에 직접 올린다.

### 하는 단계와 건너뛰는 단계
| 원본 단계 | 이 과정 | 이유 |
| --- | --- | --- |
| Workspace Detection | 한다(짧게) | |
| Reverse Engineering | **건너뛴다** | 뼈대 규칙(`agent-rules/`, 각 `MODULE.md`, `supabase/migrations/`)이 그 역할을 한다 |
| Requirements Analysis | 한다(소규모 깊이) | |
| User Stories | **건너뛴다** | 정의서 항목이 쓰는 사람·하는 일·완료 조건을 이미 갖고 있다 |
| Workflow Planning | 한 단락으로 | |
| Application Design | 한다(공통 표·함수·화면 목록만) | |
| Units Generation | 한다 | |

### 질문과 승인은 한 번씩
- 질문은 **파일 하나**(`aidlc-docs/inception/requirements/questions.md`)에 모아 한 번에 묻는다. 요구사항 질문과 유닛 나누기 질문을 함께 넣고, 객관식([Answer]: 칸)으로 6~10개. 조 전체가 한 화면 앞에서 답하고 조장이 "답했습니다"라고 한다.
- 승인은 **마지막에 한 번**: 모든 산출물을 만든 뒤 요약을 보여 주고 "승인합니다"를 받는다. 단계마다 멈추지 않는다. 고칠 점을 말하면 그 부분만 고친다.

### 산출물 (`aidlc-docs/inception/`)
- `requirements/requirements.md` — 공통 요구(참가자는 로그인 없이 토큰, 주최자만 로그인, 실시간이 필요한 화면 등)
- `application-design/components.md` — 유닛 사이 **공통 약속**:
  - 여러 유닛이 같이 쓰는 표와 함수, 그 표를 만드는 유닛
  - **화면 목록**: 참가자 화면(`?t=토큰`)과 주최자·무대 화면의 주소를 모두 적는다. 초대장·행사 관리 화면의 바로가기는 이 목록을 그대로 연결한다
- `application-design/unit-of-work.md` — 유닛마다 이름(한글 + 괄호에 영문 slug, 예 `참가 신청 (signup)`), 항목, 모듈 폴더(같은 모듈을 여러 유닛이 쓰면 `_<slug>/` 하위 폴더), **마이그레이션 번호 범위**(유닛마다 10개씩: 첫 유닛 `0010~0019`, 다음 `0020~0029` …; `0001~0003`은 뼈대). 담당은 적지 않는다
- `application-design/unit-of-work-dependency.md` — 의존 행렬
- `application-design/unit-of-work-story-map.md` — 정의서 항목 `id`(제목의 `{#id}`) → 유닛 slug. 이름이 아니라 `id`로 적는다. 기획 앱 서버가 이 파일을 읽어 유닛 목록을 보여 준다
- 산출물은 조장이 `main`에 직접 올린다(Inception 결과만 예외로 MR 없이).

### 나눌 때 확인할 것
- **같은 표를 쓰는 항목은 같은 유닛**에 넣는다(같은 표가 두 사람에게 갈라지지 않게).
- 참가자 명단과 토큰은 뼈대(0003)에 이미 있다. 유닛은 이것을 기다리지 않고 동시에 시작할 수 있다. 다른 유닛이 만드는 표(예: 입장 기록)를 읽는 항목이 있으면 의존 행렬에 적는다.
- **정의서 조건과 의존 행렬을 맞춰 본다.** 정의서가 "체크인한 사람만"처럼 다른 유닛의 결과를 조건으로 걸면, 그 의존을 행렬에 적거나 "선행이 없을 때의 임시 규칙"(예: 참석 응답 yes 명단)을 `components.md`에 적는다.
- **규모 대 항목은 스토리 2~4개로 나눠** 순서(선행)를 의존 행렬에 적는다.
- **담당(주도·짝)은 Inception 산출물에 쓰지 않는다.** 조장이 기획 앱 3번 탭에서 숙련도를 보고 정해 저장하면 서버가 `plan/배정.md`에 쓴다. 담당은 그 파일 하나에만 있다.
- 정의서가 바뀌거나 늘면 조장이 같은 자리에서 "유닛 문서를 고쳐 달라"고 한다. 처음부터 다시 돌리지 않는다.

## 유닛 시작 문구를 받으면 (Construction, 담당자가 자기 PC의 AI 코딩 에이전트에서)

1. `unit-of-work-story-map.md`에서 내 유닛에 속한 정의서 항목을 찾는다. 유닛 문서가 없으면 구현하지 않고 "Inception이 먼저 필요합니다. 조장이 기획 앱 3번 탭의 'Inception 시작 문구 복사'로 시작해 주세요"라고 한다.
2. 원본의 Construction 단계(Functional Design, NFR, Infrastructure, Build and Test 문서)는 아래 표의 깊이만큼만 한다.

| 규모 | 기준 | 구현 전에 하는 일 |
| --- | --- | --- |
| 소 | 화면 1~2개, 새 표 0~1개, 실시간 없음 | 없음. 유닛 범위만 확인하고 정의서대로 만든다. 확인 방법 한 줄을 `aidlc-docs/construction/<slug>/design.md`에 적는다 |
| 중 | 실시간, 또는 권한 2종, 또는 정원·중복 방지 같은 규칙 | 짧은 기능 설계를 `aidlc-docs/construction/<slug>/design.md`에 쓴다: 화면 목록(경로, 쓰는 사람), 데이터 표(열과 권한), 흐름(행동 → 저장 → 화면 변화), 완료 조건 확인 방법 |
| 대 | 합산·매칭·자동 배정, 외부 연동, 또는 화면 4개 이상 + 새 표 3개 이상 | 유닛 정의와 의존 행렬을 읽고 같은 `design.md`에 범위와 스토리(Inception에서 나눈 것)를 적는다. 선행 항목이 아직 합쳐지지 않았으면 구현하지 않고 "선행 항목 <이름>이 먼저 합쳐져야 합니다"라고 한다 |

3. 유닛 범위 밖의 파일을 바꿔야 하면 "의존 행렬 변경 필요"라고 사용자에게 말하고 멈춘다. 조장이 유닛 문서를 먼저 고친다.
4. 어느 규모든 `build-orders.md`의 브랜치·폴더·MR 규칙을 따른다. MR 본문은 쓰지 않고 설계 문서를 가리키는 한 줄만 둔다.
