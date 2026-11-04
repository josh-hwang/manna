# 당일 행사 진행 플랫폼 — 강사 뼈대

AI 코딩 6주 과정의 조별 과제용 뼈대다. 로그인, 권한, 데이터 구조, 화면 틀, 배포 설정, AI 에이전트 공통 규칙이 들어 있다.
각 조는 3주차에 이 저장소를 복사해 자기 조 이름으로 배포하고, A~D 모듈을 그 위에 만든다.

| 제공 항목 (계획서 4.2) | 위치 |
| --- | --- |
| 로그인과 권한 | `src/app/(auth)/`, `src/lib/auth.ts`, `src/proxy.ts`, 보안 규칙은 `supabase/migrations/` |
| 화면 틀 | `src/components/site-header.tsx`, `src/app/(modules)/` 빈 화면 4개, 공통 부품 `src/components/ui/` |
| 데이터 구조 초안 | `supabase/migrations/0001_core.sql`(사용자·행사·순서·신청), `0002_module_tables.sql`(입장·질문·공감·설문) |
| 배포 설정 | Vercel이 Next.js를 자동 인식한다. 아래 4단계 |
| 공통 규칙 파일 | `.kiro/steering/` (product, tech, structure, ui) |
| 따라 하기 안내서 | `../handouts/06-따라-하기-안내서.md` |

## 준비물

- Node.js **22 이상** (`node -v`로 확인. 20 이하는 Supabase 라이브러리가 동작하지 않는다)
- GitHub, Supabase, Vercel 계정 (Vercel은 조당 배포 담당 1명)

## 1. 저장소 만들기 (배포 담당 D)

1. 강사 저장소에서 **Use this template**(또는 Fork)로 조 저장소를 만든다.
2. 저장소는 **Public**으로 만든다. Vercel 무료 요금제는 비공개 저장소에서 다른 조원이 올린 코드를 배포하지 않는다. (`prep/03-협업-배포-예행-절차.md`)
3. Settings > Collaborators에서 조원 3명을 초대한다.

## 2. Supabase 준비 (조당 1개)

1. supabase.com에서 New project. 지역은 Northeast Asia (Seoul).
2. **SQL Editor**에서 `supabase/migrations/0001_core.sql` 전체를 붙여 넣고 Run, 이어서 `0002_module_tables.sql`을 Run 한다.
3. **Authentication > Sign In / Providers > Email**에서 **Confirm email을 끈다.** 가짜 이메일로 가입하므로 확인 메일을 받을 수 없다.
4. **Project Settings > API Keys**에서 Project URL, anon(publishable) 키, service_role(secret) 키를 확인한다.

## 3. 내 PC에서 실행

```bash
npm install
cp .env.example .env.local   # Windows: copy .env.example .env.local
# .env.local 에 2-4단계의 값을 넣는다
npm run seed                 # 가짜 데이터: 주최자 1명, 참가자 30명, 순서 5개 행사
npm run dev                  # http://localhost:3000
```

가짜 계정: `organizer@example.com`, `participant01@example.com` ~ `participant30@example.com`, 비밀번호는 모두 `test1234!`

## 4. Vercel 배포

1. vercel.com > Add New > Project > 조 저장소 Import.
2. Environment Variables에 두 개만 넣는다. **Production과 Preview 모두** 체크한다.
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`는 **넣지 않는다.**
3. Deploy. 이후에는 main에 합칠 때마다 운영 주소가, 브랜치를 올릴 때마다 미리보기 주소가 자동으로 갱신된다.
4. Supabase **Authentication > URL Configuration**에서
   - Site URL: 운영 주소 (`https://조이름.vercel.app`)
   - Redirect URLs: 운영 주소와 미리보기 주소 패턴 (`https://*-<vercel 계정 이름>.vercel.app/**`)

## 5. 첫 배포 확인 (3주차 체크)

- [ ] 운영 주소 홈에 "[예시] 가을 감사 세미나"가 보인다 → Supabase 연결 성공
- [ ] 휴대폰에서 회원가입·로그인이 된다
- [ ] 참가자로 로그인하면 메뉴에 "행사 관리", "통계"가 보이지 않는다
- [ ] 4명이 각자 `src/app/(modules)/<모듈>/module.ts`의 `owner`를 자기 이름으로 바꿔 올리면 `/team`에 4명이 모두 보인다

## 폴더와 담당

| 모듈 | 폴더 | 안내 |
| --- | --- | --- |
| A 행사 관리 | `src/app/(modules)/events/` | `MODULE.md` |
| B 신청·티켓 | `src/app/(modules)/tickets/` | `MODULE.md` |
| C 현장 운영 | `src/app/(modules)/onsite/` | `MODULE.md` |
| D 평가·통계 | `src/app/(modules)/insights/` | `MODULE.md` |

## 자주 나는 문제

| 증상 | 원인과 해결 |
| --- | --- |
| 홈에 "Supabase 연결 정보가 없습니다" | `.env.local`(내 PC) 또는 Vercel 환경 변수가 비었다. Vercel은 변수를 넣은 뒤 Redeploy 해야 반영된다. |
| "데이터베이스를 읽지 못했습니다" | SQL 파일 두 개를 실행하지 않았다. |
| 가입 후 "확인 메일을 보냈습니다" | Supabase에서 Confirm email이 켜져 있다. 2-3단계. |
| 미리보기 주소에서 로그인하면 운영 주소로 이동 | Redirect URLs에 미리보기 패턴이 없다. 4-4단계. |
| 미리보기 배포가 "Blocked" | 저장소가 비공개다. 1-2단계. |
| 일주일 뒤 접속이 안 된다 | Supabase 무료 프로젝트가 정지됐다. 대시보드에서 Restore 한다. |
| `npm run seed`에서 WebSocket 오류 | Node.js가 20 이하다. 22 이상으로 다시 설치한다. |

## 기술 메모 (강사용)

- Next.js 16.4 (App Router, `proxy.ts`), React 19, Tailwind 4, `@supabase/ssr`. `cacheComponents`는 비개발자 난이도 때문에 끄고 있다.
- QR: `qrcode`(발급), `html5-qrcode`(스캔)를 미리 설치했다.
- 보안 규칙은 로컬 Supabase에서 참가자·주최자·비로그인 시나리오 19개로 검증했다(2026-10-17).
- `npm audit`에 남는 경고는 eslint 개발 도구 의존성이며 배포 코드에는 포함되지 않는다.
