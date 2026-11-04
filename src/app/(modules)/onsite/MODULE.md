# C 현장 운영 (onsite)

이 폴더에는 **입장·진행·현장 참여**(체크인, 순서 진행, 질문·투표·버저·추첨·메시지 벽·사진·점수판·스탬프) 화면이 들어간다. 무엇을 만들지는 `plan/과제-정의서.md`와 유닛 문서가 정한다. 이 폴더는 보통 **유닛 여러 개가 같이 쓴다**.

## 여러 유닛이 같이 쓸 때 (반드시)
- 화면은 화면마다 폴더: `/onsite/[eventId]/<화면>/page.tsx`. 서버 액션은 그 화면 폴더의 `actions.ts`.
- 유닛 전용 타입·부품·도우미는 `onsite/_<유닛 slug>/` 안에 둔다(예: `onsite/_live/types.ts`). `onsite/types.ts`, `onsite/actions.ts`, `onsite/_components/`처럼 **이름 없는 공용 파일은 만들지 않는다**(합칠 때 충돌).
- `onsite/page.tsx`(현장 첫 화면)와 이 파일은 조장만 고친다.

## 쓰는 표
- 자기 유닛 마이그레이션의 표 + `invitees`(0003), `events`, `sessions` (읽기)
- 뼈대 0002의 `checkins`, `questions`, `question_votes`는 로그인 신청(`registrations`) 기준의 예시다. 참가자가 로그인하지 않는 조는 자기 유닛 표를 새로 만든다.

## 약속
- 참가자 화면: `?t=토큰` + `inviteeFromToken()`. 참가자 쓰기는 토큰을 확인하는 DB 함수로만.
- 무대 화면(프로젝터)은 주최자 로그인 화면이다. 실시간(`supabase_realtime`)은 무대 화면과 현황판에만. 참가자 휴대폰은 2초 새로고침으로 충분하다.
- 휴대폰 카메라는 https에서만 켜진다. 카메라가 안 될 때를 위한 직접 입력을 함께 둔다. 휴대폰 시험은 미리보기 주소에서 한다.
