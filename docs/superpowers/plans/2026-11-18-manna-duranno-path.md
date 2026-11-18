# 만나 — 커피숍 → 화평홀·기쁨홀 로비 → 두란노 서점 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 실제 교회 영상 그대로 원형커피숍에서 B1 화평홀·기쁨홀 로비, 바깥 지붕길을 지나 두란노 서점(1F·2F, 사용자 시안 포팅)까지 걸어갈 수 있게 한다. 공간만, 새 기능 없음.

**Architecture:** 2차와 같은 방 패턴 — `src/config/church.ts`의 방(바닥·장애물·문·도착), 방마다 순수 `layout.ts` + 명령형 three `build.ts` + 캔버스 `textures.ts` + 얇은 컴포넌트, World.tsx `ROOMS`에 등록. 색은 `src/world/palette.ts`만.

**Tech Stack:** Vite + React 18 + TS, @react-three/fiber, three, zustand, Vitest.

**Spec:** `docs/superpowers/specs/2026-11-18-manna-duranno-path-design.md`

## Global Constraints
- 색은 `PALETTE`에서만(키 추가 OK, 캔버스 안 작은 rgba 틴트 OK). 따뜻한 원목 & 크림, cozy.
- 방당 점광원 ≤6, 반복 물체 InstancedMesh, 텍스처 1회 생성 + dispose, 늦은 폰트 리드로우는 disposed 가드.
- 문 도착 지점: 걷기 가능, 그 방의 모든 문에서 1.5 m 이상. 문 지점은 걷기 가능 지점에서 1 m 안(2차 규칙 P5).
- HUD 라벨: `B1 화평홀 · 기쁨홀 로비`, `1F 두란노 서점 앞`, `1F 두란노 서점`, `2F 카페 · Coffee & Tea & Bread`(세미나실 영역 `2F 41 세미나실`은 가능하면).
- 준비 중 토스트 `{이름}은(는) 준비 중이에요`.
- 사람 찍힌 레퍼런스 프레임(`.superpowers/reference-phase2/**`) 커밋 금지. 미리보기 모드에서 깨지지 않음. 390×844 휴대폰.
- 기존 기능(커피·QT·양육·기도·출석) 동작과 테스트 유지.

## Review Focus
1. 방 사이를 오갈 때 문 바로 앞에 도착해 다시 문이 열리는 루프 — 각 태스크 layout 테스트가 도착 지점-문 거리 ≥1.5 m를 확인.
2. 커피숍 동쪽 문을 통로로 바꾸면서 기존 HALL_DOORS 토스트/테스트가 깨짐 — Task 1 테스트가 화평홀 대신 통로 문이 `foyer`로 이어짐을 확인.
3. 두란노 시안 포팅에서 점광원·그림자 과다로 휴대폰 버벅임 — Task 3이 점광원 ≤6·그림자 끔을 테스트(빌더가 씬 생성 함수 결과를 세어 확인).
4. 바깥 광장에서 걸어 나가 무한 공간으로 빠짐 — Task 2 테스트가 걷기 영역 경계를 확인.
5. 2F에서 1F로 내려올 때 계단 아래가 아닌 곳에 도착 — Task 3 도착 지점 테스트.

---

### Task 1: B1 화평홀·기쁨홀 로비 (`foyer`) + 커피숍 연결
**Files:** Create `src/world/rooms/foyer/{layout.ts,build.ts,textures.ts,FoyerHall.tsx,layout.test.ts}`; Modify `src/config/church.ts`(RoomId에 `foyer|plaza|duranno|duranno2f` 추가 — plaza/duranno/duranno2f는 이 태스크에서 임시 빈 방(원/사각 바닥 + BaseLights)으로 두고 Task 2·3이 교체; floorLabel에 `'2F'` 추가), `src/world/World.tsx`, `src/world/place.ts`(+테스트), `src/world/rooms/cafe/layout.ts`·`src/cafe/spots.ts`(동쪽 화평홀 문 → 통로 문 `to:'foyer'`, 라벨 `화평홀 · 기쁨홀 · 두란노 서점`).
**Interfaces:** foyer 문: 커피숍으로(계단 위), plaza로(유리 양문). cafe `arrivals.foyer`는 동쪽 통로 문 안쪽.
- [ ] 실패하는 테스트: 문·spawn·arrivals 값/거리 규칙; 화평홀·기쁨홀 문 spot 토스트 문구; 커피숍 통로 문이 foyer로 이어짐; 대기 의자·기둥·데스크가 문 접근로를 막지 않음; 계단 도착→유리문까지 걷기 경로(BFS).
- [ ] FAIL 확인 → 구현(spec 공간 2 요소 전부, f0–f9 참고) → PASS + build
- [ ] 스크린샷 390×844(도착, 홀 전경, 화평홀·기쁨홀 벽, Information·유리문) → `.superpowers/shots-duranno/foyer-*.png`
- [ ] Commit `feat: B1 화평홀·기쁨홀 foyer linked from the round cafe`

### Task 2: 두란노 서점 앞 바깥길 (`plaza`)
**Files:** Create `src/world/rooms/plaza/{layout.ts,build.ts,textures.ts,Plaza.tsx,layout.test.ts}`; Modify church.ts, World.tsx.
**Interfaces:** plaza 문: foyer로(유리문), duranno로(서점 입구). 걷기 영역 = 지붕길 + (선택) 광장 가장자리; 경계 밖 불가.
- [ ] 실패하는 테스트: 문·도착 거리 규칙; 걷기 영역 경계(광장 바깥/건물 안 불가); foyer 문→서점 입구 걷기 경로.
- [ ] FAIL → 구현(spec 공간 3 요소: 캐노피, 카펫/데크 길, 부채꼴 석재 광장, 라바콘·주차선·차단기·관리소, 배경 주택·단풍, 유리 커튼월 건물 + 세로 나무 띠 서점 입구·포스터·냉장고·상자, 낮 하늘·햇빛) → PASS + build
- [ ] 스크린샷 → `.superpowers/shots-duranno/plaza-*.png`
- [ ] Commit `feat: covered walk and parking plaza in front of the Duranno bookstore`

### Task 3: 두란노 서점 1F + 2F (시안 포팅)
**Files:** Create `src/world/rooms/duranno/{layout.ts,build.ts,textures.ts,Duranno1F.tsx,Duranno2F.tsx,layout.test.ts}`; Modify church.ts, World.tsx, place.ts(2F 영역 라벨).
**Interfaces:** duranno 문: plaza로(입구), duranno2f로(WHY JESUS 계단 아래). duranno2f 문: duranno로(계단 위). 시안 좌표계(x 좌→우, z 안쪽(-)→입구(+), 2F y=4.5)를 방별 2D로 나눔.
- [ ] 실패하는 테스트: 문·도착 거리 규칙; 진열 테이블·서가·계산대가 장애물이고 통로 걷기 가능; 계단 아래↔위 도착 지점; 씬 점광원 ≤6·castShadow 없음.
- [ ] FAIL → 구현(`docs/reference/duranno.html` + HANDOFF 4절의 1F/계단/2F 요소를 배치·재질·사인 그대로 포팅; 시안 캐릭터·조작·HUD·기능은 버림; 상호작용 없음) → PASS + build
- [ ] 스크린샷(서점 입구 들어선 화면, 진열대·계산대, 계단, 2F 카페, 세미나실) → `.superpowers/shots-duranno/duranno-*.png`
- [ ] Commit `feat: Duranno bookstore 1F and 2F ported from the user's prototype`

---

## 추가: 약도 맞춤 (Spec `docs/superpowers/specs/2026-11-18-manna-floor-map-alignment-design.md`)

### Task 4: 문 짝(pair) 도착 장치
**Files:** Modify `src/config/church.ts`(`Door.pair?: string`, `Room.landings?: Record<string,{at:[number,number];facing:number}>`), `src/state/player.ts`(`changeRoom(to, pair?)`: `dest.landings?.[pair]` → `arrivals[from]` → `spawn`; facing은 landing 것을 먼저), `src/world/Controls.tsx`(문 밟으면 그 문의 pair 넘김) + 테스트.
- [ ] 실패하는 테스트: pair가 있으면 landing 위치와 방향, 없으면 지금처럼 동작(HUD 🚪, 양육 이동); 각 방 landings가 걷기 가능이고 그 방 모든 문에서 1.5 m 이상(공통 검사 함수)
- [ ] 구현 → PASS + build → Commit `feat: door pairs pick the matching arrival point`

### Task 5: 1F 둥근 로비 + 2F 링 로비 (보조 세션 sojeong-64, 브랜치 feat/lobby-2f)
Spec 2·3절. pair `lobby-up-n/s`, `b1-stair-n/s`, `foyer-1f` 쪽 landing은 로비가 정한다.
- [ ] 실패하는 테스트: 문 개수·라벨(사랑홀 6, 2F 사랑홀 2), 대칭, landings 규칙, BFS(입구→모든 문), 점광원 ≤6
- [ ] 구현 → PASS + build → 스크린샷 → Commit `feat: round 1F lobby and 2F balcony ring from the church floor map`

### Task 6: B1 커피숍 둘레 + foyer 복도 약도 맞춤
Spec 4·5절. pair `b1-stair-n/s`, `cafe-foyer-n/s`, `foyer-1f` 쪽 landing은 커피숍/foyer가 정한다.
- [ ] 실패하는 테스트: 커피숍 문 목록(북서·남서 → lobby, 북동·남동 → foyer, 준비 중 문 라벨), foyer 문 목록(커피숍 계단 2, 1F 계단, plaza 유리문, 준비 중 문들), landings 규칙, BFS, 커피·QT·양육 자리 그대로
- [ ] 구현 → PASS + build → 스크린샷 → Commit `feat: B1 cafe ring and foyer corridor follow the church floor map`
