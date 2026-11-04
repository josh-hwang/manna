
# 기술 규칙

## 사용하는 것 (바꾸지 않는다)

- Next.js 16 App Router, React 19, TypeScript
- Tailwind CSS 4 (설정 파일 없음. 색은 src/app/globals.css의 변수를 쓴다)
- Supabase: 데이터베이스, 로그인, 실시간 (@supabase/ssr, @supabase/supabase-js)
- QR 만들기: `qrcode` 패키지 / QR 찍기: `html5-qrcode` 패키지 (이미 설치됨)
- 배포: 교회 AWS의 EKS. GitLab 파이프라인(`.gitlab-ci.yml`)이 MR마다 이미지를 만들고 새 마이그레이션을 조 DB에 적용한 뒤 미리보기(`https://<조>-mr-<번호>.study.ionnuri.org`)를, `main`에 합치면 운영 주소(`https://<조>.study.ionnuri.org`)를 배포한다
- 데이터베이스: 교회 AWS의 자체 호스팅 Supabase(`https://sb-<조>.ionnuri.org`). 쓰는 법(`@supabase/supabase-js`, RLS, 실시간, Storage)은 Supabase 클라우드와 같다. 미리보기와 운영이 같은 조 DB를 쓴다

새 패키지를 설치하기 전에 사용자에게 먼저 묻는다.

## Next.js 16에서 주의할 점

AI가 예전 버전 방식으로 코드를 쓰기 쉬운 부분이다. 반드시 지킨다.

- `middleware.ts`를 만들지 않는다. 이 프로젝트는 `src/proxy.ts`를 쓰며 이미 있다.
- 페이지의 `params`, `searchParams`는 Promise다. `const { id } = await params;`처럼 쓴다.
  타입은 전역 도우미 `PageProps<"/events/[id]">`를 쓴다.
- `cookies()`, `headers()`도 `await` 한다.
- 모르는 API가 나오면 `node_modules/next/dist/docs/`의 문서를 먼저 읽는다.

## Supabase 사용법

- 서버(page.tsx, 서버 액션): `import { createClient } from "@/lib/supabase/server"` 후 `const supabase = await createClient();`
- 브라우저("use client" 파일): `import { createClient } from "@/lib/supabase/client"`
- 로그인 사용자: `@/lib/auth`의 `getCurrentUser()`, `requireUser()`, `requireOrganizer()`를 쓴다. 직접 만들지 않는다.
- 데이터 타입은 `@/lib/types`에 있다.
- 데이터 저장, 수정은 서버 액션("use server")으로 하고, 끝나면 `revalidatePath()`로 화면을 갱신한다.
- 실시간 갱신이 필요한 화면(질문, 입장 현황판)만 브라우저 클라이언트의 `channel().on("postgres_changes", ...)`를 쓴다.

## 보안 (절대 어기지 않는다)

- 데이터 보안 규칙(RLS)을 끄거나(`disable row level security`) 우회하지 않는다.
- `SUPABASE_SERVICE_ROLE_KEY`(관리자 키)를 화면 코드나 `NEXT_PUBLIC_` 변수에 쓰지 않는다. scripts/seed.mjs에서만 쓴다.
- `.env.local` 파일을 저장소(GitLab)에 올리지 않는다.
- 실제 결제를 붙이지 않는다. 결제는 "모의 결제"로 버튼만 만든다.
- 테스트 데이터는 가짜 이름과 example.com 이메일로 만든다.
