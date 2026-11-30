# 만나 2차 — 1층 로비 + B1 원형커피숍 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 실제 사랑홀 건물처럼 1층 로비를 다시 짓고, 계단으로 B1 원형커피숍(커피·QT·1:1 양육)을 잇고, 기도를 사랑홀 강단 앞으로 옮기고, 전체를 따뜻한 원목 & 크림 톤으로 맞춘다.

**Architecture:** 1차와 같은 구조 — 방마다 R3F 씬(코드로 지은 three 도형 + 캔버스 텍스처), `CHURCH` 설정의 바닥·장애물·문으로 이동 판정, zustand 상태, Supabase(익명 로그인·RPC·Realtime). 새 DB 기능은 **새 마이그레이션 파일**로, PGlite 테스트로 검증. 양육 대화는 Realtime broadcast(비공개 채널)만 쓰고 어디에도 저장하지 않는다.

**Tech Stack:** Vite + React 18 + TS, @react-three/fiber, @react-three/drei, three, zustand, @supabase/supabase-js, Vitest(+jsdom/RTL), @electric-sql/pglite.

**Spec:** `docs/superpowers/specs/2026-11-16-manna-phase2-lobby-cafe-design.md` (1차 spec `2026-11-13-manna-mvp-design.md`의 규칙은 바꾸는 것 외 유지)

**References:** 배치 시안 `docs/reference/phase2/lobby-layout.html`, `docs/reference/phase2/cafe-layout.html`, 층 안내도 `docs/reference/phase2/b1-directory.jpg`, 영상 프레임 `.superpowers/reference-phase2/*.jpg`(사람이 찍혀 있어 저장소에 넣지 않음 — 커밋 금지).

## Global Constraints

- 톤 팔레트(spec 그대로): 크림 `#f6efe2`, 돌바닥 베이지 `#ddd5c8`, 벽 원목 밝음 `#d9bd92`, 원목 판넬 `#c29a64`, 마름모·짙은 포인트 `#5a4a3c`. 조명은 따뜻한 아이보리. 새 공간의 색은 `src/world/palette.ts`(Task 2)에서만 가져온다.
- 층 라벨: `1F 로비`, `1F 사랑홀`, `B1 원형커피숍` (장소 pill의 `<b>tag</b>name`). 상태 라벨: 사랑홀 앉음 `예배 중 · 사랑홀 회중석`(1차 그대로), 기도 중 `기도 중 · 사랑홀 강단 앞`, QT 중 `QT 중 · 원형커피숍`, 양육 중 `양육 중 · 테이블 {n}`.
- 기도: 60초, +2, 하루(Asia/Seoul) 최대 3회, 기도왕 30/150/300 — 1차 `complete_prayer()` 그대로.
- QT: 묵상 한 줄(trim 후 1–200자) 쓰고 마치면 +2 talents & lifetime_talents, 하루(Asia/Seoul) 1회, QT왕 30/150/300, 배지 📖 (👑🙏📖 순서).
- 커피: 무료. 메뉴 id/이름: `americano` 아메리카노, `latte` 라떼, `yuja` 유자차, `choco` 핫초코.
- 양육: 테이블 1·2(2인). 양육자 = `mentors`에 있는 사람(1회용 등록 코드로만 추가). 테이블 코드 4자리 숫자. 양육자 heartbeat 끊기고 **2분** 뒤 세션 만료. 잘못된 코드(테이블 코드·등록 코드 공통) **10분에 5회** 실패하면 `too_many_attempts`.
- 양육 **대화 내용은 DB·localStorage·sessionStorage·console 어디에도 쓰지 않는다.** 노트(배운 과·다음 약속·기도 제목, 각 0–500자)만 저장.
- 1차 init 마이그레이션(`20261113000000_init.sql`)은 수정 금지. 새 SQL은 `supabase/migrations/20261116000000_phase2.sql` 하나.
- 클라이언트에 비밀 키 금지. 미리보기 모드(R9: `VITE_SUPABASE_URL` 없음)에서 앱이 깨지지 않는다.
- 사용자에게 보이는 문구는 한국어. 휴대폰 세로(390×844)에서 동작.
- 성경 본문은 개역한글(1961, 저작권 만료)만. 앱 실행 중 외부 서버 호출 금지(번들/`public/`에서만 로드).

## Review Focus

1. 양육 대화가 실수로 저장되는 경로(로그, persist 미들웨어, localStorage) — Task 6 테스트가 대화 송수신 중 storage/console/DB insert가 없음을 확인.
2. 다른 사람이 남의 양육 채널을 구독/전송 — Task 4 DB 테스트가 비회원에 대해 `is_mentoring_member` false 및 realtime.messages RLS 거부를 확인.
3. QT를 자정(Asia/Seoul) 직전/직후에 두 번 — Task 4 테스트가 날짜 경계로 `already_done`/재허용을 확인.
4. 방 이동 시 엉뚱한 곳에 도착(사랑홀→로비가 회전문 앞, 계단→커피숍 바깥) — Task 1 테스트가 `arrivals`가 걷기 가능한 지점이며 문 반경 밖임을 확인(바로 다시 문이 열리는 루프 방지).
5. 강단 앞 기도 자리가 강단/장의자 장애물 안에 있거나 6명 초과 — Task 1 테스트가 6자리 모두 `isWalkable`이고 다 찼을 때 배정이 여전히 6자리 중 하나임을 확인.

---

### Task 1: 방 구조 개편 + 자세(pose) + 기도를 강단 앞으로

기도실을 없애고 `cafe` 방 자리를 만들고, 방 간 도착 지점과 원형 바닥을 지원하고, 강단 앞 6자리 기도로 옮긴다. 로비·커피숍 모양은 아직 임시(다음 태스크).

**Files:**
- Modify: `src/config/church.ts`, `src/state/player.ts`, `src/world/place.ts`, `src/world/seats.ts`, `src/world/World.tsx`, `src/world/OtherPlayers.tsx`, `src/net/presence.ts`, `src/rewards/PrayerTimer.tsx`, `src/world/Controls.tsx`(seated 판정이 pose 기반이 되도록), `src/world/rooms/Lobby.tsx`(기도실 문 제거)
- Delete: `src/world/rooms/PrayerRoom.tsx`
- Create: `src/world/rooms/cafe/Cafe.tsx` (임시: 원형 바닥 + 조명만)
- Tests: `src/config/church.test.ts`(없으면 생성), `src/state/player.test.ts`, `src/world/place.test.ts`, `src/world/seats.test.ts`, `src/net/presence.test.ts`

**Interfaces:**
- Produces:
  - `type RoomId = 'lobby' | 'sanctuary' | 'cafe'`
  - `interface Room { …기존…; floor: Rect; shape?: 'rect' | 'circle'; arrivals?: Partial<Record<RoomId, [number, number]>>; floorLabel: '1F' | 'B1' }` — `shape: 'circle'`이면 반지름 `floor.w/2`, 걷기 가능 = 중심에서 `w/2 - 1` 이내 + 장애물 밖.
  - `usePlayer`: `pose: 'stand' | 'sit' | 'kneel'`; `seated` 는 `pose !== 'stand'`로 유지(기존 호출부 호환); `sit()`→`'sit'`, `kneel()`→`'kneel'`, `stand()`; `changeRoom(to)`: 도착 = `CHURCH.rooms[to].arrivals?.[from] ?? spawn`.
  - `PeerState`에 `pose: 'stand'|'sit'|'kneel'`, `drink: DrinkId | null` 추가(`seated`는 `pose!=='stand'`로 계속 채움). `sanitizePeer`는 pose 허용 값 외 → `'stand'`, drink 허용 값 외 → `null`.
  - `export type DrinkId = 'americano' | 'latte' | 'yuja' | 'choco'`, `export const DRINKS: { id: DrinkId; name: string }[]` in `src/cafe/drinks.ts`.
  - `seats.ts`: `PRAYER_SEATS: [number, number][]` = x `[-5,-3,-1,1,3,5]`, z `1.0` (사랑홀 강단 계단 앞); `prayerSeatFor(id: string, occupied: [number, number][], from: [number, number]): [number, number]` — 비어 있는 자리 중 `from`에서 가장 가까운 곳, 다 차면 `PRAYER_SEATS[hashId(id) % 6]`. `seatFor(room: 'sanctuary', id)`만 남긴다(prayer 분기 삭제).
  - `placeLabel(room, pose, extra?: { table?: number; qt?: boolean })` → Global Constraints의 라벨.
  - OtherPlayers: 피어 `kneeling={head.pose === 'kneel'}`.
- 임시 좌표(Task 2·3이 덮어씀): lobby 기존 크기 유지, `doors` = 사랑홀 `[0,-5]`, 커피숍 `[5,0]`, `arrivals: { sanctuary: [0,-3], cafe: [3,0] }`; cafe `floor {x:0,z:0,w:30,d:30}`, `shape:'circle'`, spawn `[6.5,-9.5]`, doors `[{to:'lobby', at:[8,-11.5]}]`.

- [ ] **Step 1: 실패하는 테스트 작성**
  - church: 모든 방의 spawn과 모든 arrivals가 `isWalkable`이고 그 방의 어떤 문에서도 1.5m 이상 떨어져 있다; circle 방에서 `(14.5,0)`은 걷기 불가, `(13.5,0)`은 가능(장애물 없을 때).
  - player: `changeRoom('lobby')`를 sanctuary에서 호출하면 `pos`가 `lobby.arrivals.sanctuary`; arrivals 없으면 spawn; `kneel()` 후 `pose==='kneel'`, `seated===true`.
  - seats: `PRAYER_SEATS.length===6`, 전부 sanctuary에서 `isWalkable`; `prayerSeatFor('a', [], [0,5])`는 x가 -1 또는 1; 6자리 모두 occupied면 결과가 `PRAYER_SEATS` 중 하나.
  - place: `placeLabel('cafe','stand')` → `{tag:'B1', name:'원형커피숍'}`; `placeLabel('sanctuary','kneel')` → `{tag:'기도 중', name:'사랑홀 강단 앞'}`; `placeLabel('cafe','sit',{table:2})` → `{tag:'양육 중', name:'테이블 2'}`; `placeLabel('cafe','sit',{qt:true})` → `{tag:'QT 중', name:'원형커피숍'}`.
  - presence: `sanitizePeer`가 `pose:'fly'`→`'stand'`, `drink:'beer'`→`null`, `drink:'latte'` 유지.
- [ ] **Step 2: `npx vitest run src/config src/state src/world src/net` → 새 테스트 FAIL 확인**
- [ ] **Step 3: 구현.** World: 사랑홀 spots에 `{x:0, z:1.6, radius:2.6, label:'강단 앞에서 무릎 꿇고 기도하기'}` 추가 — run은 `prayerSeatFor`(occupied = 같은 방 피어 중 pose kneel인 pos)로 위치·`facing: Math.PI`·`kneel()`. 사랑홀 `seatedCamera`는 pose `'sit'`일 때만. `SeatExtra`: pose kneel이면 `<PrayerTimer/>`, sit이면 기존 `SarangSeatExtra`. PrayerTimer의 조건을 `room==='sanctuary' && pose==='kneel'`로. `ROOMS.cafe = { ceiling: 6, Scene: Cafe, spots: [] }`. 기도실 관련 코드/테스트 제거.
- [ ] **Step 4: `npx vitest run` 전체 PASS, `npm run build` 성공**
- [ ] **Step 5: Commit** `feat: cafe room slot, room arrivals, pose, prayer moves to sanctuary front`

### Task 2: 팔레트 + 1층 로비 재현

`docs/reference/phase2/lobby-layout.html`(사용자 승인 배치)과 `.superpowers/reference-phase2/lobby-*.jpg`를 보고 로비를 다시 짓는다.

**Files:**
- Create: `src/world/palette.ts`, `src/world/rooms/lobby/layout.ts`(순수 좌표 데이터), `src/world/rooms/lobby/LobbyHall.tsx`, `src/world/rooms/lobby/textures.ts`(바닥 마름모·원형 무늬·나무 판넬 캔버스 텍스처), tests `src/world/rooms/lobby/layout.test.ts`
- Modify: `src/config/church.ts`(lobby), `src/world/World.tsx`(lobby Scene/ceiling), 기존 `src/world/rooms/Lobby.tsx`는 `Shell/Door/BaseLights`를 다른 곳이 쓰면 남기고 기본 export 로비는 삭제

**Interfaces:**
- Produces: `export const PALETTE = { cream:'#f6efe2', stone:'#ddd5c8', woodLight:'#d9bd92', wood:'#c29a64', dark:'#5a4a3c', light:'#fff3d6' } as const` (추가 키 허용, 이 다섯 값은 고정).
- lobby (좌표계: x 서(-)↔동(+), z 북(-)=사랑홀 쪽 ↔ 남(+)=유리벽):
  - `floor {x:0, z:0, w:36, d:28}`, `floorLabel:'1F'`, name `로비`
  - `doors`: 사랑홀 `[-10,-13.2]`, `[0,-13.2]`, `[10,-13.2]`(셋 다 `to:'sanctuary'`), 커피숍 계단 `[15.2, 2]`(`to:'cafe'`)
  - `spawn: [-8, 11]` (회전문 안쪽), `arrivals: { sanctuary: [0,-10.2], cafe: [12.6, 2] }`
  - 장애물: 정문 양옆 안내 테이블 2개, 문 사이 나무 장 4개, 나무 원기둥 4개 이상, 창가 크림 의자 줄, 곡선 계단 몸체(문 지점만 열림), 차단봉은 장식(장애물 아님 — 문 앞을 막지 말 것).
  - 천장: 서쪽 절반 높이 9(복층), 동쪽 2층 발코니 밑 4.6. 방 `ceiling`은 카메라 제한용 4.4(발코니 밑 기준) — 서쪽에서 답답하면 `constrainCamera`로 위치별 제한(빌더 판단).
  - 시각 요소(spec 공간 1 목록 전부): 나무 판넬 북벽 + 금색 장식 문 3개(정문 강조), TV 안내 화면(“만나에 오신 걸 환영해요” 등 캔버스 글씨), 주보·전단 꽂이, 바닥 베이지 돌 + 고동 마름모 격자 + 중앙 고동 원형 무늬(지름 ~7m), 세로 홈 원기둥, 유리 난간+금색 손잡이 곡선 계단(아래로 내려가는 모양, 위층 방향은 막고 “2층은 준비 중” 작은 표지), 곡선 2층 발코니 띠, 남쪽 유리 커튼월 + 회전문, 매입등 줄, 계단 입구 위 표지 `↓ B1 원형커피숍`, 사랑홀 정문 위 `사랑홀`.
  - 휴대폰 성능: 점광원 6개 이하, 같은 반복 물체는 InstancedMesh, 텍스처는 캔버스 한 번 생성.
- [ ] **Step 1: 실패하는 테스트** — layout.test: 위 doors/spawn/arrivals 값; spawn·arrivals·각 문 앞 1.6m 안쪽 지점이 걷기 가능; 어떤 장애물도 문 지점 반경 1m와 겹치지 않음; 중앙 원형 무늬 둘레 걷기 가능.
- [ ] **Step 2: FAIL 확인** `npx vitest run src/world/rooms/lobby src/config`
- [ ] **Step 3: 구현** (`LobbyHall`은 사랑홀 `build.ts`처럼 three 객체를 만들어 `<primitive>`로 넣는 방식 그대로)
- [ ] **Step 4: 테스트 PASS + `npm run build`**
- [ ] **Step 5: 스크린샷 확인** — `npm run dev` 후 헤드리스 크롬(390×844)으로 로비 시작 화면과 사랑홀 문 쪽을 찍어 `.superpowers/sdd/<workspace>/shots/lobby-*.png`에 저장, 리포트에 경로. 레퍼런스 프레임과 비교해 빠진 요소를 적는다.
- [ ] **Step 6: Commit** `feat: rebuild 1F lobby after the real sarang hall lobby`

### Task 3: B1 원형커피숍 공간 + 커피

**Files:**
- Create: `src/world/rooms/cafe/layout.ts`, `src/world/rooms/cafe/build.ts`, `src/world/rooms/cafe/textures.ts`, `src/cafe/drinks.ts`(Task 1에서 만든 것 사용/확장), `src/cafe/CoffeeMenu.tsx`, `src/world/avatar/cup.ts`(컵 메시), tests `src/world/rooms/cafe/layout.test.ts`, `src/cafe/CoffeeMenu.test.tsx`
- Modify: `src/world/rooms/cafe/Cafe.tsx`, `src/config/church.ts`(cafe), `src/world/World.tsx`(cafe spots), `src/state/player.ts`(drink), `src/world/avatar/Avatar.tsx`(`drink?: DrinkId | null` prop → 손에 컵), `src/world/OtherPlayers.tsx`(drink 전달·방송)

**Interfaces:**
- Consumes: Task 1 `DrinkId`, `PALETTE`, `Room.shape:'circle'`.
- cafe: `floor {x:0,z:0,w:30,d:30}`, `shape:'circle'`, `floorLabel:'B1'`, name `원형커피숍`, spawn `[6.5,-9.5]`, doors `[{to:'lobby', at:[7.9,-11.5]}]`(계단 아래 — 원 반지름 14 안쪽이어야 함), `arrivals: { lobby: [6.5,-9.5] }`.
- `export const QT_TABLES: { id: 1|2|3; x: number; z: number }[]`, `export const MENTOR_TABLES: { id: 1|2; x: number; z: number; seats: [[number,number],[number,number]] }[]` (seats[0]=양육자, seats[1]=동반자, 테이블을 사이에 두고 마주봄), `export const COUNTER_SPOT`, `export const HALL_DOORS: { name: '도서관'|'열람실'|'화평홀'|'상담실 · 선교동'|'지상주차장'; x: number; z: number }[]` — 시안 배치(도서관·열람실 서쪽, 화평홀 동쪽, 상담실·선교동 북쪽, 지상주차장 남쪽).
- 시각 요소(spec 공간 2): 원 둘레 곡선 빛 천장(발광 링), 베이지 돌타일, 화강암 원기둥 둘레, 둥근 나무 카운터 + 진열장 + TV 2대, "도서관" 금색 글자 둥근 화강암 벽, 선교 포스터 벽(문구 `선교는 교회의 심장입니다`, 사진 대신 단색 그림/블록 실루엣), 세로 안내 화면, 전단 꽂이, 각 HALL_DOORS 문+간판, 계단(위로 올라가는 모양), QT 테이블 3(하얀 원탁+나무 의자 2), 양육 테이블 2(번호 표지 `양육 1`, `양육 2`).
- spots: COUNTER_SPOT `커피 받기` → `CoffeeMenu` 열기; 각 HALL_DOORS `{name} (준비 중)` → `toast('{name}은(는) 준비 중이에요')`; QT·양육 spot은 Task 5·6이 추가.
- `usePlayer`: `drink: DrinkId | null`, `setDrink(d)`, `changeRoom`이 `drink=null`.
- `CoffeeMenu`: 4개 버튼(DRINKS 순서), 고르면 `setDrink(id)`, 토스트 `{이름} 받았어요 ☕`, 닫힘. `useModalClose` 사용(모달 중 3D 멈춤 규칙 유지).
- [ ] **Step 1: 실패하는 테스트** — layout: 모든 테이블 좌석·COUNTER_SPOT·HALL_DOORS 앞 1.2m 지점·spawn이 걷기 가능, 서로 2m 이상 떨어진 테이블; 양육 좌석 두 개 사이 거리 1.2–2.0m. CoffeeMenu: 라떼 클릭 → `usePlayer.getState().drink==='latte'`, 토스트 `라떼 받았어요 ☕`; changeRoom 후 drink null.
- [ ] **Step 2: FAIL 확인**
- [ ] **Step 3: 구현**
- [ ] **Step 4: 테스트 PASS + build**
- [ ] **Step 5: 스크린샷** 로비 계단→커피숍 도착 화면, 카운터, 컵 든 캐릭터 (390×844) → shots/cafe-*.png
- [ ] **Step 6: Commit** `feat: B1 round cafe with free coffee`

### Task 4: DB — QT, 양육자, 양육 세션, 노트, 채널 권한

**Files:**
- Create: `supabase/migrations/20261116000000_phase2.sql`, `supabase/tests/phase2.test.ts`
- Modify: `supabase/tests/db.ts`(모든 마이그레이션 파일을 이름순으로 적용; realtime 스텁 추가), `src/state/profile.ts`(Profile.qt_count, ERRORS), `src/state/previewData.ts`(qt_count 0), `src/rewards/rewards.ts`(`qtTitle`), `src/ui/badges.ts`(📖), `src/ui/TreasurePanel.tsx`(QT왕 줄), `src/rewards/rpcArgs.test.ts`가 새 함수 시그니처도 검사하도록(새 마이그레이션 파일도 읽게)

**Interfaces (SQL, 모두 `security definer`, `set search_path = public`, anon 실행 금지, authenticated만):**
- `alter table profiles add column qt_count int not null default 0`
- `qt_passages(day date primary key, book text not null, chapter int not null, verse_from int not null, verse_to int not null, check (verse_from <= verse_to))` — select: authenticated; 쓰기 정책 없음(대시보드).
- `qt_logs(user_id uuid references profiles, day date, note text not null, created_at timestamptz default now(), primary key (user_id, day))` — select 본인만.
- `complete_qt(p_note text) returns profiles` — note trim 1–200자 아니면 `empty_note`; 오늘(`(now() at time zone 'Asia/Seoul')::date`) 이미 있으면 `already_done`; 아니면 insert + talents/lifetime +2, qt_count +1. 프로필 행 잠금(1차 complete_prayer와 같은 방식).
- `mentors(user_id uuid primary key references profiles, created_at)` — select: authenticated(본인이 양육자인지 확인용, 다른 열 없음).
- `mentor_invites(code text primary key, used_by uuid, used_at timestamptz)` — 정책 없음(클라이언트 직접 접근 불가).
- `code_attempts(user_id uuid, at timestamptz default now())` — 실패 기록, 정책 없음.
- `redeem_mentor_code(p_code text) returns boolean` — 10분 내 실패 5회면 `too_many_attempts`; 없거나 사용된 코드 → 실패 기록 후 `invalid_code`; 성공 시 mentors insert, 코드 used 처리, true.
- `mentoring_sessions(id uuid primary key default gen_random_uuid(), table_no int unique check (table_no in (1,2)), mentor_id uuid unique not null, mentee_id uuid, code text not null, heartbeat_at timestamptz not null default now())` — 정책 없음; 만료 = `heartbeat_at < now() - interval '2 minutes'`.
- `open_mentoring(p_table int) returns table(session_id uuid, code text)` — 양육자 아니면 `not_mentor`; 같은 양육자의 살아있는 세션이 같은 테이블이면 그대로(heartbeat 갱신) 반환, 다른 테이블이면 `already_open`; 테이블이 다른 사람의 살아있는 세션이면 `table_busy`; 만료 세션은 지우고 새로 만들며 코드는 `lpad((floor(random()*10000))::int::text, 4, '0')`이고 다른 살아있는 세션 코드와 겹치지 않게.
- `join_mentoring(p_code text) returns table(session_id uuid, table_no int)` — 시도 제한(`too_many_attempts`); 살아있는 세션 중 코드 일치 없으면 실패 기록 후 `invalid_code`; 본인이 그 세션 양육자면 `own_table`; mentee가 다른 사람이면 `table_full`; 아니면 mentee_id = 나.
- `mentoring_heartbeat() returns void` — 내가 양육자인 세션의 heartbeat_at = now().
- `leave_mentoring() returns void` — 양육자면 세션 삭제, 동반자면 mentee_id = null.
- `is_mentoring_member(p_topic text) returns boolean` — `p_topic = 'mentoring:' || id` 인 살아있는 세션에서 내가 mentor 또는 mentee.
- `mentoring_notes(mentor_id uuid, mentee_id uuid, lesson text not null default '', next_meeting text not null default '', prayer text not null default '', updated_at timestamptz default now(), primary key (mentor_id, mentee_id), check (char_length(lesson)<=500 and char_length(next_meeting)<=500 and char_length(prayer)<=500))` — select: `auth.uid() in (mentor_id, mentee_id)`; 직접 쓰기 정책 없음.
- `save_mentoring_note(p_lesson text, p_next text, p_prayer text) returns mentoring_notes` — 내가 속한 살아있는 세션(mentee 있음)이 없으면 `no_session`; upsert(mentor_id, mentee_id).
- Realtime 권한: `alter table realtime.messages enable row level security`(Supabase에선 이미 켜져 있음 — `if exists` 안전하게); 정책 `mentoring_select`/`mentoring_insert` on `realtime.messages` for authenticated using/with check `realtime.messages.extension = 'broadcast' and public.is_mentoring_member(realtime.topic())`.
- PGlite 스텁(db.ts): `create schema realtime; create table realtime.messages (id bigserial primary key, topic text not null, extension text not null, payload jsonb, inserted_at timestamptz default now()); create function realtime.topic() returns text language sql stable as $$ select current_setting('realtime.topic', true) $$;` + authenticated에 usage/select/insert 권한.
- Client: `Profile.qt_count: number`; ERRORS 추가: `empty_note: '묵상 한 줄을 적어 주세요'`, `already_done: '오늘 QT는 이미 마쳤어요'`, `not_mentor: '양육자로 등록된 분만 열 수 있어요'`, `already_open: '이미 다른 테이블을 열었어요'`, `table_busy: '다른 양육자가 쓰고 있는 테이블이에요'`, `invalid_code: '코드가 맞지 않아요'`, `too_many_attempts: '잠시 후 다시 시도해 주세요 (10분)'`, `own_table: '내가 연 테이블이에요'`, `table_full: '이미 다른 분이 앉아 있어요'`, `no_session: '양육 중일 때만 저장할 수 있어요'`. `qtTitle(n)` = 30/150/300. `badgesFor`가 `qt_count`도 받아 `👑🙏📖` 순서.
- [ ] **Step 1: 실패하는 테스트** (phase2.test.ts, 기존 db 헬퍼 사용) — complete_qt: 빈/공백 note → empty_note, 201자 → empty_note; 첫 호출 +2/+2/qt_count 1; 같은 날 두 번째 already_done; `qt_logs.day`를 하루 전으로 옮기면 다시 성공(날짜 경계); 다른 사용자는 내 qt_logs를 못 봄. redeem: 잘못된 코드 5번 → 6번째는 올바른 코드여도 too_many_attempts; 정상 코드 → mentors 추가, 두 번째 사용자에게 같은 코드 invalid_code. open/join: 비양육자 not_mentor; 양육자 open → 4자리 코드; 같은 테이블 재호출 같은 코드; 다른 양육자 같은 테이블 table_busy; heartbeat_at을 3분 전으로 → 다른 양육자가 열 수 있음; join 잘못된 코드 invalid_code; 정상 join → table_no; 세 번째 사람 table_full; 양육자 자기 코드 own_table. is_mentoring_member: 멤버 true, 제3자 false, leave 후 false; realtime.messages에 제3자가 insert(`set realtime.topic`) → RLS 거부, 멤버는 허용. notes: 세션 없이 save → no_session; 저장 후 두 사람 select 가능, 제3자 0행; 501자 거부. 클라이언트: rewards `qtTitle`, badges `📖`, profile ERRORS 매핑.
- [ ] **Step 2: FAIL 확인** `npx vitest run supabase/tests src/rewards src/ui src/state`
- [ ] **Step 3: 구현**
- [ ] **Step 4: 전체 `npx vitest run` PASS + build**
- [ ] **Step 5: Commit** `feat: phase 2 schema — QT, mentors, mentoring sessions and notes`

### Task 5: 개역한글 성경 데이터 + QT 패널

**Files:**
- Create: `public/bible/krv/{01..66}.json`, `scripts/build-bible.mjs`(원본 → 책별 JSON 변환, 원본 파일은 커밋하지 않고 출처 URL만 스크립트 주석·README에), `src/qt/bible.ts`, `src/qt/useQt.ts`, `src/qt/QtPanel.tsx`, tests `src/qt/bible.test.ts`, `src/qt/QtPanel.test.tsx`
- Modify: `src/world/World.tsx`(QT_TABLES spots), `src/state/player.ts` 또는 `src/state/ui.ts`(QT 모드 표시), `README.md`(QT 본문 등록 방법·성경 데이터 출처)

**Interfaces:**
- 책별 JSON 형식: `{ "book": "요한복음", "chapters": string[][] }` (chapters[c-1][v-1] = 절 본문, 절 번호 없이).
- `export const BOOKS: { no: number; name: string }[]` (66권, 개역한글 책 이름: 창세기…요한계시록), `bookNo(name: string): number | null`.
- `loadPassage(p: { book: string; chapter: number; verse_from: number; verse_to: number }): Promise<{ n: number; text: string }[]>` — `/bible/krv/{no 2자리}.json` fetch 후 메모리 캐시; 없는 책/장/절은 `Error('passage_not_found')`.
- `useQt`: 오늘 본문 = `qt_passages`에서 `day <= 오늘(Asia/Seoul)` 중 최신 1개; 오늘 날짜가 아니면 `todayMissing: true`. 미리보기: 고정 `{book:'요한복음', chapter:3, verse_from:1, verse_to:15}`.
- QT 테이블 spot `QT 하기` → 그 테이블 의자에 앉음(`sit()`, 장소 라벨 QT 중) + `QtPanel` 열림. 패널: 제목 `📖 오늘의 QT · {책} {장}:{from}-{to}`, 등록 없으면 안내 `오늘 등록된 QT 본문이 없어요 · 가장 최근 본문이에요`, 본문(절 번호 작게 + Gowun Batang), 입력 `오늘 마음에 남은 한 줄`(최대 200자), 버튼 `QT 마치기 (+2 달란트)` → `applyRpc('complete_qt', { p_note })` → 토스트 `QT를 마쳤어요 +2`; 오류는 ERRORS 메시지 토스트. 미리보기: `미리보기에서는 달란트가 저장되지 않아요`. 일어나면 패널 닫힘.
- [ ] **Step 0: 데이터 확보** — 공개(저작권 만료) 개역한글 전체 텍스트를 찾아 변환. 검증 필수: 66권, 요한복음 3:16 = `하나님이 세상을 이처럼 사랑하사 독생자를 주셨으니 이는 저를 믿는 자마다 멸망치 않고 영생을 얻게 하려 하심이니라`, 창세기 1:1 = `태초에 하나님이 천지를 창조하시니라`. 개역개정(저작권 있음)이 아님을 이 두 절로 확인(개역개정은 "그를 믿는 자마다 멸망하지 않고" / 같은 창1:1이므로 요3:16이 판별 기준). 확보 불가면 BLOCKED로 보고.
- [ ] **Step 1: 실패하는 테스트** — bible: BOOKS 66, `bookNo('요한복음')===43`; `loadPassage` (fetch 목) 요한복음 3:16-16 텍스트 위 문장; 없는 장 → passage_not_found; 두 번째 호출은 fetch 안 함. QtPanel: 빈 입력이면 버튼 비활성; 입력 후 클릭 → `applyRpc('complete_qt', {p_note:'…'})` 호출, 토스트; already_done 오류 토스트 `오늘 QT는 이미 마쳤어요`; todayMissing 안내 문구.
- [ ] **Step 2: FAIL 확인** **Step 3: 구현** **Step 4: PASS + build**(번들에 성경 JSON이 JS 청크로 들어가지 않고 `public/`에서 지연 로드되는지 `dist/` 확인)
- [ ] **Step 5: 스크린샷** QT 테이블 앉음 + 패널 (390×844)
- [ ] **Step 6: Commit** `feat: QT at the cafe with bundled 개역한글 text`

### Task 6: 1:1 양육 (등록 코드, 테이블 열기/입장, 대화, 노트)

**Files:**
- Create: `src/mentoring/mentoring.ts`(zustand 스토어 + RPC/채널), `src/mentoring/MentorRegister.tsx`, `src/mentoring/JoinCode.tsx`, `src/mentoring/MentoringPanel.tsx`(대화/노트 탭), tests `src/mentoring/mentoring.test.ts`, `src/mentoring/MentoringPanel.test.tsx`
- Modify: `src/world/World.tsx`(MENTOR_TABLES spots), `src/ui/HUD.tsx`(메뉴에 `양육 코드 입력`, `양육자 등록`), `src/state/profile.ts`(로드 시 `isMentor` — `mentors` select 본인 행 존재), `README.md`(관리자: 등록 코드 만들기 SQL, QT 본문 등록 SQL)

**Interfaces:**
- Consumes: Task 4 RPC/ERRORS, Task 3 `MENTOR_TABLES`.
- `useMentoring`: `{ session: { id: string; table: 1|2; role: 'mentor'|'mentee'; code?: string } | null; messages: { from: 'me'|'them'; nick: string; text: string; at: number }[]; note: { lesson: string; next_meeting: string; prayer: string } | null; open(table), join(code), leave(), send(text), saveNote(n) }`. **zustand persist 금지.** messages는 메모리만, `leave()`와 방 이동·세션 종료 시 `[]`.
- 채널: `supabase.channel('mentoring:' + session.id, { config: { private: true, broadcast: { self: false } } })`, 이벤트 `msg` 페이로드 `{ nick, text }`(text trim 1–500자, 받은 쪽도 검증·자르기). 상대 presence가 15초 이상 없으면 `상대가 자리를 떠났어요` 표시.
- 양육자: 양육 테이블 spot(양육자이고 세션 없음) `양육 테이블 열기` → `open_mentoring` → 좌석 seats[0]에 앉음 + 패널 상단 `코드 {code} 를 알려주세요`; 30초마다 `mentoring_heartbeat`; 일어나거나 방 이동 시 `leave_mentoring`. 비양육자는 같은 spot이 `양육 테이블 (양육자 전용)` → 토스트 `양육 코드를 받으셨다면 메뉴의 "양육 코드 입력"을 눌러 주세요`.
- 동반자: HUD `양육 코드 입력` → 4자리 → `join_mentoring` → 방이 cafe가 아니면 cafe로 이동, seats[1]에 앉음, 패널 열림.
- 노트 탭: 세 칸(오늘 배운 과 / 다음 약속 / 기도 제목) + `노트 저장` → `save_mentoring_note`; 열 때 `mentoring_notes`에서 (mentor, mentee) 행 select로 채움.
- 패널 하단 고정 안내: `💬 대화는 테이블에서 일어나면 사라져요. 📝 노트만 남아요.`
- 미리보기 모드: 양육 관련 버튼은 토스트 `로그인 후 사용할 수 있어요`.
- [ ] **Step 1: 실패하는 테스트** — supabase 목으로: open 성공 시 session.role mentor·code; join invalid_code 토스트 문구; send가 `channel.send({type:'broadcast', event:'msg', payload:{nick,text}})` 호출하고 messages에 추가; 받은 501자 메시지는 500자로; leave 후 messages `[]`·`leave_mentoring` 호출; **대화 저장 금지 테스트**: send/receive 동안 `localStorage.setItem`, `sessionStorage.setItem`, `console.log/info/debug`, `supabase.from(...).insert/upsert` 가 한 번도 불리지 않음(spy); 노트 저장은 `rpc('save_mentoring_note', {p_lesson,p_next,p_prayer})`. MentoringPanel: 탭 전환, 안내 문구 표시.
- [ ] **Step 2: FAIL 확인** **Step 3: 구현** **Step 4: PASS + build**
- [ ] **Step 5: 스크린샷** (미리보기는 토스트만 가능 — 패널은 테스트 렌더로 대체 가능, 리포트에 명시)
- [ ] **Step 6: Commit** `feat: 1:1 mentoring tables with private chat and shared notes`

### Task 7: 톤 통일 + 안내서 + 마무리 확인

**Files:**
- Modify: `src/world/rooms/sarang/build.ts`·`textures.ts`(조명·바닥·벽 색을 PALETTE 쪽으로 살짝 데움 — 배치·구조는 그대로), `src/index.css`(UI 크림/갈색 계열을 PALETTE와 맞춤), `README.md`(층 구조, 새 공간, 관리자 매주 할 일: services·qt_passages, 양육자 코드 발급, 미리보기에서 되는 것/안 되는 것)
- Test: 기존 전체

- [ ] **Step 1:** 사랑홀·UI 색 조정 (테스트가 고정한 좌표/값은 유지)
- [ ] **Step 2:** README 갱신 — 관리자 SQL 예시: `insert into qt_passages values ('2026-11-17','요한복음',3,1,15);`, `insert into mentor_invites(code) values ('AB12CD34');`
- [ ] **Step 3:** `npx vitest run` 전체 PASS, `npm run build` 성공, 클라이언트 번들에 `service_role`/비밀 키 문자열 없음(grep)
- [ ] **Step 4: 스크린샷 세트** 390×844: 로비 시작, 사랑홀 문 앞, 계단 아래 커피숍, 카운터 컵, QT 패널, 사랑홀 강단 앞 기도 → shots/final2-*.png
- [ ] **Step 5: Commit** `style: warm wood & cream tone across spaces; docs for phase 2`
