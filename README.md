# 만나 (Manna)

## 만나는 무엇인가요?
만나는 휴대폰으로 들어가는 3D 교회 세상입니다. 블록 모양 캐릭터로 교회 공간을 돌아다니며, 다른 성도와 함께 예배드리고 기도할 수 있습니다.

**1차 버전에 들어 있는 것**
- 공간 3곳: 로비, 사랑홀(본당), 기도실
- 블록 캐릭터
- 실시간 예배(유튜브 생중계)와 설교 영상 보기
- 달란트(포인트), 칭호, 하늘 상급
- 의복 상점

## 미리보기 (내 컴퓨터에서 열어보기)
터미널에서 아래 두 줄을 차례로 입력합니다.

```
npm install
npm run dev
```

나오는 주소(보통 http://localhost:5173)를 브라우저에서 열면 됩니다.
아래의 Supabase 설정을 하지 않으면 **미리보기 모드**로 열립니다. 이때는 "손님"으로 들어가며, 달란트가 저장되지 않습니다.

## 처음 한 번 설정하기 (Supabase)
Supabase는 회원·달란트·예배 정보를 보관하는 온라인 저장소(데이터베이스)입니다.

1. supabase.com 에서 새 프로젝트를 만듭니다.
2. 왼쪽 메뉴의 **SQL Editor**를 엽니다. 이 폴더의 `supabase/migrations/20261113000000_init.sql` 파일 내용을 전부 붙여넣고 **Run**을 누릅니다. (표와 규칙이 한 번에 만들어집니다.)
3. **Project Settings → API**에서 두 값을 복사합니다.
4. 이 폴더에 `.env` 파일을 만들고 아래처럼 적습니다. (`.env.example`을 복사해서 이름을 바꾸면 편합니다.)
   ```
   VITE_SUPABASE_URL=복사한 Project URL
   VITE_SUPABASE_ANON_KEY=복사한 anon public 키
   ```
5. **Authentication → Providers**(화면에 따라 Sign In / Providers)에서 **Anonymous**(익명 로그인)를 켭니다. 이름과 위치는 Supabase 화면 개편에 따라 조금 다를 수 있습니다. 가입 없이 바로 입장하게 해주는 기능입니다.

6. **Authentication → Rate Limits**에서 익명 로그인(anonymous sign-ins) 한도를 넉넉히 올립니다(예: 시간당 1000). 교회 와이파이에서는 여러 사람이 같은 인터넷 주소(IP)를 함께 쓰기 때문에, 기본값이면 예배 시간에 한꺼번에 들어올 때 일부가 "잠시 후 다시 시도해 주세요"를 보게 됩니다. 그럴 때는 화면의 **다시 시도** 버튼을 누르면 됩니다.

`.env` 파일은 비밀 정보라서 git에 올라가지 않도록 이미 설정되어 있습니다.

## 유튜브 시청자 수 보이게 하기
예배 중 실시간 시청자 수를 보여주려면 유튜브 키가 필요합니다.

1. Google Cloud에서 **YouTube Data API v3** 키를 발급받습니다.
2. 터미널에서 (Supabase 프로젝트와 연결된 상태로) 입력합니다.
   ```
   supabase secrets set YOUTUBE_API_KEY=발급받은키
   supabase functions deploy youtube-viewers --no-verify-jwt
   ```
   `--no-verify-jwt`: 이 함수는 누구나 부르는 공개 주소라 로그인 토큰을 검사하지 않습니다. 그래야 Supabase의 새 publishable 키로 바꿔도 그대로 동작합니다.
시청자 수는 30초마다 새로 갱신됩니다. 키는 Supabase 안에만 보관되고, 웹사이트 파일에는 들어가지 않습니다.

## 실시간 예배 등록하기 (매주)
Supabase 화면에서 **Table Editor → `services`** 를 열고 **Insert row**로 한 줄 추가합니다.

| 칸 | 넣을 값 | 예시 |
|---|---|---|
| `video_id` | 유튜브 주소에서 `v=` 뒤, 또는 `youtu.be/` 뒤의 11글자 | `https://www.youtube.com/watch?v=dQw4w9WgXcQ` 이면 `dQw4w9WgXcQ` |
| `title` | 예배 이름 | `주일 낮 예배` |
| `starts_at` | 시작 시각 (한국 시간) | `2026-11-15 11:00+09` |
| `ends_at` | 끝나는 시각 (한국 시간) | `2026-11-15 12:30+09` |

`+09`는 한국 시간이라는 뜻이니 꼭 붙여주세요.
**출석 달란트(+10)는 `starts_at`~`ends_at` 사이에 사랑홀에 "입장"했을 때만 인정됩니다.** 끝나기 전에 들어왔다면 예배가 끝난 뒤에 달란트를 받아도 됩니다(입장 후 10분 이상 머문 경우). 그 시간 밖에 들어오면 출석이 되지 않습니다.

`services`의 각 줄은 `video_id`가 서로 달라야 합니다. 같은 영상을 두 번 등록할 수 없습니다.

## 설교 영상 등록하기
**Table Editor → `sermons`** 에 한 줄씩 추가합니다.

| 칸 | 넣을 값 |
|---|---|
| `title` | 설교 제목 |
| `preacher` | 설교자 이름 |
| `youtube_id` | 유튜브 영상 11글자 (위와 같은 방법) |
| `preached_on` | 설교한 날짜, 예: `2026-11-08` |

## QT 본문 등록하기 (매일)
B1 원형커피숍의 QT 테이블에 앉으면 그날의 본문(개역한글)이 나옵니다. **Table Editor → `qt_passages`** 에 날짜별로 한 줄씩 추가합니다.

| 칸 | 넣을 값 | 예시 |
|---|---|---|
| `day` | 날짜 (한국 날짜) | `2026-11-17` |
| `book` | 성경 이름 — 개역한글 이름 그대로 (`창세기` … `요한계시록`, 줄임말 안 됨) | `요한복음` |
| `chapter` | 장 | `3` |
| `verse_from` | 시작 절 | `1` |
| `verse_to` | 끝 절 (시작 절과 같거나 커야 함) | `15` |

- 그날 등록이 없으면 "오늘 등록된 QT 본문이 없어요"와 함께 **가장 최근 본문**이 나옵니다(달란트는 똑같이 받을 수 있어요). 아무것도 등록하지 않았다면 요한복음 3:1-15가 나옵니다.
- 책 이름이 틀리거나 그 장에 없는 절을 적으면 그 줄은 건너뛰고 **가장 최근의 올바른 본문**(없으면 요한복음 3:1-15)이 "오늘 등록된 QT 본문이 없어요" 안내와 함께 나옵니다. 성도는 그대로 QT를 마칠 수 있어요. 66권 이름은 `src/qt/books.json` 목록과 같아야 합니다.
- 성도가 적은 묵상 한 줄은 `qt_logs` 표에 저장됩니다(본인만 볼 수 있음).
- 여러 날을 한 번에 넣으려면 **SQL Editor** 에 붙여 넣고 Run (같은 날짜가 있으면 바꿔 씁니다):

```sql
insert into public.qt_passages (day, book, chapter, verse_from, verse_to) values
  ('2026-11-17', '요한복음', 3, 1, 15),
  ('2026-11-18', '요한복음', 3, 16, 21)
on conflict (day) do update
  set book = excluded.book, chapter = excluded.chapter,
      verse_from = excluded.verse_from, verse_to = excluded.verse_to;
```

### 성경 본문 데이터 출처
- 본문: **개역한글판(1961, 대한성서공회)** — 저작권 보호기간이 끝난 공개 본문(Public Domain). 저작권이 있는 개역개정판이 아닙니다.
- 받은 곳: [scrollmapper/bible_databases](https://github.com/scrollmapper/bible_databases) 의 `formats/json/KorRV.json` (커밋 `59b18c5`, CrossWire SWORD 모듈 KorRV, 본문 라이선스 Public Domain · 저장소 코드 MIT)
  - https://raw.githubusercontent.com/scrollmapper/bible_databases/59b18c5af5845728c275d5b7178ad0d024172b1f/formats/json/KorRV.json
- `node scripts/build-bible.mjs <내려받은 KorRV.json>` 로 `public/bible/krv/01.json`(창세기) … `66.json`(요한계시록)을 만듭니다. 원본 파일은 저장소에 넣지 않습니다. 스크립트가 창세기 1:1·요한복음 3:16(개역한글 문장)과 장·절 수를 확인합니다.
- 앱은 필요한 책 한 권만 이 사이트 안에서 불러옵니다(외부 서버 호출 없음).
- 원본은 영어 성경(KJV)의 절 번호를 따라, 한국어판에서 앞 절에 합쳐 번역된 절(예: 로마서 9:2)이나 없는 절(예: 마태복음 18:11)은 비어 있고 화면에서 건너뜁니다.

## 1:1 양육 (양육자 등록 코드 만들기)
B1 원형커피숍의 양육 테이블(1·2번)은 **양육자로 등록된 분만** 열 수 있습니다. 양육자는 관리자가 만든 **1회용 등록 코드**를 앱 오른쪽 위 🤝 → `양육자 등록` 에 넣으면 등록됩니다.

1. Supabase → **SQL Editor** 에서 코드를 만듭니다 (코드는 아무 글자나 되지만 8자리 정도의 영문+숫자를 권합니다):

```sql
-- 8자리 영문·숫자 코드 3개를 만들고 보여 줍니다
insert into public.mentor_invites (code)
select upper(substr(md5(gen_random_uuid()::text), 1, 8))
from generate_series(1, 3)
returning code;
```

2. 나온 코드를 양육자 한 분에게 하나씩 전해 주세요. 한 번 쓰면 다시 쓸 수 없습니다.
3. 확인: `select * from public.mentor_invites;` — `used_by` 가 채워졌으면 사용된 코드입니다. 양육자 목록은 `select * from public.mentors;`
4. 양육자에서 빼려면: `delete from public.mentors where user_id = '<사용자 id>';`

사용 방법:
- 양육자: 커피숍 양육 테이블에 다가가 `양육 테이블 열기` → 4자리 코드가 나옵니다. 동반자에게 알려 주세요. 30초마다 자동으로 자리를 지키고, 연결이 2분 끊기면 테이블이 비워집니다.
- 동반자: 어디서든 🤝 → `양육 코드 입력` → 4자리 → 그 테이블 맞은편에 앉습니다.
- **대화는 어디에도 저장되지 않습니다** (서버·브라우저 저장소·로그 모두). 테이블에서 일어나면 사라집니다. **양육 노트**(오늘 배운 과 · 다음 약속 · 기도 제목)만 두 사람 사이에 남습니다.
- 틀린 코드(등록 코드·테이블 코드)를 10분에 5번 넣으면 10분 동안 막힙니다.
- 알려진 한계: 로그인은 기기별 익명 계정이라, 기기를 바꾸면 양육자 등록 코드를 다시 받아야 합니다.

## 교회 공간 바꾸기
- `src/config/church.ts` : 교회 이름, 각 공간의 바닥 크기·입장 위치·문·막힌 곳(장애물 상자)
- `src/world/rooms/sarang/layout.ts` : 사랑홀 안의 장애물과 좌석(의자·강단) 배치
- `docs/reference/` : 처음 만든 원본 시안(프로토타입) 모음

파일을 고친 뒤에는 `npm test`로 이상 없는지 확인할 수 있습니다.

## 인터넷에 공개하기 (Vercel)
Vercel은 웹사이트를 인터넷에 올려주는 서비스입니다.

1. vercel.com 에서 이 저장소(repo)를 연결해 새 프로젝트를 만듭니다. 빌드 설정은 `vercel.json`에 이미 들어 있습니다.
2. **Settings → Environment Variables**에 두 값을 넣습니다.
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
3. Deploy를 누릅니다.

## 달란트 규칙 표

**얻는 방법**

| 활동 | 달란트 | 조건 |
|---|---|---|
| 예배 출석 | +10 | 실시간 예배 중 예배당에 10분 이상 머문 뒤, 같은 예배(영상)당 1회 |
| 기도 | +2 | 사랑홀 강단 앞에서 60초 기도 완료, 하루 3번까지 (한국 시간 기준) |
| QT | +2 | 원형커피숍 QT 테이블에서 묵상 한 줄(1–200자)을 쓰고 마치기, 하루 1번 (한국 시간 기준) |

**칭호**

| 칭호 | 동 | 은 | 금 |
|---|---|---|---|
| 예배왕 (출석 횟수) | 10회 | 50회 | 100회 |
| 기도왕 (기도 횟수) | 30회 | 150회 | 300회 |
| QT왕 (QT 횟수) | 30회 | 150회 | 300회 |

**하늘 상급** (지금까지 모은 달란트 합계. 옷을 사도 줄지 않습니다)

| 단계 | 필요 달란트 |
|---|---|
| 씨앗 | 0 |
| 새싹 | 100 |
| 열매 | 500 |
| 면류관 | 1500 |

**의복 가격**

| 의복 | 달란트 |
|---|---|
| 기본 옷 | 0 |
| 흰 세마포 | 30 |
| 성가대 가운 | 80 |
| 목자 옷 | 150 |
| 황금 예복 | 500 |
