import type { ModuleInfo } from "@/lib/module-info";

export const moduleInfo: ModuleInfo = {
  letter: "D",
  title: "평가·통계",
  owner: "담당자 이름",
  required: ["만족도 설문", "통계 대시보드(신청·입장·설문)", "참가자 명단 보기"],
  optional: ["감사의 롤링 페이퍼", "신청 확인 메일", "AI 설문 분석", "스태프 권한 추가"],
  receives: "행사 정보(A), 신청 내역(B), 입장 기록과 질문(C)",
  gives: "설문 결과(survey_responses), 주최자용 대시보드",
};
