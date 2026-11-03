import type { ModuleInfo } from "@/lib/module-info";

export const moduleInfo: ModuleInfo = {
  letter: "B",
  title: "신청·티켓",
  owner: "담당자 이름",
  required: ["참가 신청 폼", "QR 티켓 발급", "내 신청 확인"],
  optional: ["정원 관리", "모의 결제", "대기자 자동 승급", "단체 신청", "신청 취소"],
  receives: "로그인한 사용자 정보(강사 뼈대), 행사 정보(A)",
  gives: "신청 내역과 티켓의 QR 값(registrations.qr_token) → C 입장 체크인, D 통계·명단",
};
