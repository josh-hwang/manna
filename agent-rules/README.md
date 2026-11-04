# agent-rules

도구에 상관없이 적용되는 규칙의 원본이다. 각 도구는 이렇게 읽는다.

| 도구 | 읽는 파일 | 연결 방식 |
| --- | --- | --- |
| `.kiro/` 설정을 읽는 에이전트 | `.kiro/steering/*.md` | 각 파일이 `#[[file:agent-rules/<이름>.md]]`(경로는 저장소 루트 기준)로 여기를 포함 |
| Claude Code | `CLAUDE.md` | `@AGENTS.md` 한 줄 |
| Codex, Cursor, Copilot, 기타 | `AGENTS.md` | 직접 읽음 (AGENTS.md가 이 폴더를 가리킴) |

`aidlc.md`는 조별 작업 방식(AI-DLC)의 연결 규칙이고, AI-DLC 본문은 에이전트가 읽는 위치 그대로 `.kiro/` 아래에 두었다(경로는 그 안의 규칙이 참조하므로 옮기지 않는다).

`product.md`, `tech.md`, `structure.md`, `ui.md`는 10/17판 `.kiro/steering/`에 있던 내용을 그대로 옮긴 것이다. 아직 옮기지 않았다면 `prep/07`의 할 일을 본다.
