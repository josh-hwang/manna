# 에이전트 규칙 (도구 공통)

이 저장소에서 코드를 쓰는 AI 코딩 에이전트(CLI)가 따르는 규칙이다. 수강생은 Claude Code, GitHub Copilot(VS Code·CLI), Codex, Kiro, Antigravity(Google, `GEMINI.md`를 읽음) 중 아무것이나 쓴다. Codex와 Copilot은 이 파일을 바로 읽고, 나머지는 연결 파일(`CLAUDE.md`, `GEMINI.md`, `.kiro/steering/`, `.github/copilot-instructions.md`)이 이 파일과 `agent-rules/`를 가리킨다. 규칙을 고칠 때는 여기와 `agent-rules/`만 고친다.

## 읽는 순서

1. `agent-rules/build-orders.md` — 과제 정의서(`plan/과제-정의서.md`)와 유닛(`plan/배정.md`)으로 일하는 법: 브랜치, 폴더 범위, 금지 사항, 올리기와 MR, 조장이 합침
2. `agent-rules/aidlc.md` — AI-DLC 유닛 안에서 일하는 법과 규모별 설계 깊이. AI-DLC 본문은 `.kiro/steering/aws-aidlc-rules/`, `.kiro/aws-aidlc-rule-details/`
3. `agent-rules/formats.md` — 행사 형식 8가지별 핵심 연동
4. `agent-rules/product.md` — 이 조의 서비스와 사용자
5. `agent-rules/tech.md` — 기술 스택과 바꾸지 않는 것
6. `agent-rules/structure.md` — 폴더 구조와 작업 범위
7. `agent-rules/ui.md` — 화면 규칙

## 요약

- 사람은 코드를 쓰지 않는다. 기획 앱에서 저장한 과제 정의서가 `plan/과제-정의서.md`에, 유닛별 담당이 `plan/배정.md`에 있다. 담당자가 자기 PC의 AI 코딩 에이전트에서 기획 앱이 준 시작 문구로 시킨다. 주도는 `feat/<유닛>`, 짝은 `feat/<유닛>-pair` 브랜치 하나와 MR 하나.
- 모든 작업은 AI-DLC 유닛 범위 안에서 한다. `agent-rules/aidlc.md`가 AI-DLC 원본보다 우선한다(Inception은 역공학·사용자 스토리 생략, 질문·승인 한 번). 규모(소·중·대)는 설계 깊이만 정하고, 설계는 `aidlc-docs/construction/<유닛>/design.md`에 쓴다. 짝은 자기 항목을 선행 항목이 합쳐진 뒤에 만든다.
- 자기 모듈 폴더 안에서만 만든다. 한 모듈을 여러 유닛이 쓰므로 유닛 전용 파일은 `<모듈>/_<유닛>/`에. 공통 파일, `plan/`, RLS는 건드리지 않는다. 마이그레이션은 유닛에 정해진 번호 범위에서만 더한다.
- 참가자는 앱 설치나 계정 없이 개인 링크(`?t=토큰`)로 참여한다(`inviteeFromToken()`, 뼈대 0003). 주최자만 로그인한다. 휴대폰 세로 화면이 기준이다.
- `npm run lint && npm run typecheck && npm run build`가 통과해야 올리고 MR을 연다(push 옵션 `-o merge_request.create`, 제목은 유닛 이름, 설명은 설계 문서를 가리키는 한 줄). `main`에 합치는 것은 조장(Maintainer)이 한다. 에이전트는 스스로 합치지 않고 `main`에 직접 올리지 않는다.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
