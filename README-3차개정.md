# 3차 개정에서 이 뼈대에 더한 것

이 뼈대의 본래 README는 10/17판 기준이다. 그 README의 Supabase 프로젝트 만들기·Vercel 연결 절차는 더 쓰지 않는다(11/4: 데이터베이스는 교회 AWS의 자체 호스팅 Supabase, 배포는 EKS). 10/29 정리로 흐름은 "기획 앱에서 저장(과제 정의서) → 조장이 AI 코딩 에이전트로 Inception → 유닛마다 주도·짝 배정 → 각자 PC의 AI 코딩 에이전트로 유닛 구현 → 조장이 합침"이고, 저장소는 교회 GitLab(구축형), 배포는 Vercel이다. 10/17판과 다른 점은 Git을 직접 쓰는 대신 AI 코딩 에이전트에 시키고, 무엇을 만들지는 정의서와 유닛 문서가 정한다는 것이다.

## 수강생이 하는 일
1. 자기 PC에 AI 코딩 에이전트와 Git을 설치하고, 강사가 준 GitLab 로그인·PAT로 조 프로젝트를 내려받는다(안내서 01·02). 처음 한 번.
2. 1주차: 기획 앱(`/plan`)에서 "만들 것"을 다듬고 **저장**한다. `plan/과제-정의서.md`가 GitLab에 들어간다. 누가 만들지는 아직 정하지 않는다.
3. 2주차: 조장이 AI 코딩 에이전트로 Inception을 돌리면 3번 탭에 유닛이 나타난다. 조장이 유닛마다 주도·짝을 정하고 저장한다(`plan/배정.md`).
4. 3주차~: 3번 탭에서 내 유닛의 **시작 문구**를 복사해 자기 PC의 AI 코딩 에이전트에 붙여 넣는다. 에이전트가 `feat/<유닛>` 브랜치로 만들어 올리고 MR을 연다.
5. 파이프라인이 단 미리보기 주소(앱의 **미리보기** 버튼)로 휴대폰과 PC에서 완료 조건을 확인한다. 고칠 점은 같은 에이전트 세션에서 말한다.
6. 조장이 MR을 확인하고 합친다. 운영 주소(`https://<조>.study.ionnuri.org`)가 갱신되고 앱의 상태가 완료로 바뀐다.

## 저장소에 들어 있는 것
- `plan/` : 기획서(`plan.json`), 과제 정의서(`과제-정의서.md`), 배정(`배정.md`). plan-web이 쓴다. 손으로 고치지 않는다.
- `aidlc-docs/` : 2주차 Inception 산출물(유닛, 의존 행렬, 항목 id↔유닛). 조장이 AI 코딩 에이전트로 만들어 `main`에 올린다.
- `AGENTS.md`, `agent-rules/` : AI 에이전트가 읽는 규칙 원본. `.kiro/steering/*.md`와 `CLAUDE.md`는 연결 파일.
- `.gitlab-ci.yml` : 검사(lint·typecheck·build), MR 미리보기 배포, `main` 운영 배포. 원본은 `gitlab-setup/`.
- `src/event.config.ts` : 행사 이름·날짜·장소·성구·색. plan-web이 기획서에서 만든다.

## 저장소 관리자(강사)가 한 번 하는 설정
`gitlab-setup/README.md`대로. 그룹·러너·CI 변수·계정과 PAT 발급(`scripts/provision-users.sh`)·조 프로젝트 생성(`scripts/new-team-project.sh`)·보호 브랜치(`main`은 Maintainer=조장만 합침)·프로젝트 CI 변수(TEAM_SLUG, Supabase 주소와 키). 인프라는 `infra/supabase/`, `infra/study-apps/`.

## 에이전트 규칙
원본은 `AGENTS.md`와 `agent-rules/`(build-orders, aidlc, formats, product, tech, structure, ui)다. `.kiro/steering/*.md`는 원본을 가리키는 한 줄짜리 연결 파일이다. AI-DLC 규칙은 `.kiro/steering/aws-aidlc-rules/`, `.kiro/aws-aidlc-rule-details/`에 있다(`../docs/작업-방식.md`).
