import type { ModuleInfo } from "@/lib/module-info";

export const moduleInfo: ModuleInfo = {
  letter: "C",
  title: "현장 운영",
  owner: "담당자 이름",
  required: ["입장 QR 체크인", "입장 현황판", "실시간 질문과 공감 투표"],
  optional: ["QR 기반 퀴즈", "즉석 투표", "AI 질문 요약", "공지", "이름 검색 수동 체크인"],
  receives: "행사 정보와 순서표(A), 신청 내역과 QR 값(B)",
  gives: "입장 기록(checkins)과 질문(questions) → D 통계·설문 대상자",
};
