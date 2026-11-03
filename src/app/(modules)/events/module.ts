import type { ModuleInfo } from "@/lib/module-info";

export const moduleInfo: ModuleInfo = {
  letter: "A",
  title: "행사 관리",
  owner: "담당자 이름",
  required: ["행사 정보 입력", "순서표 등록", "공개 행사 페이지"],
  optional: ["AI 행사 소개문 생성", "진행자·강사 소개", "포스터 이미지 올리기", "행사 복제"],
  receives: "로그인한 사용자 정보와 권한(강사 뼈대)",
  gives: "행사 정보와 순서표 → B 신청 화면, C 현장 화면, D 설문·통계",
};
