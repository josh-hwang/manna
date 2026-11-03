import { ModulePlaceholder } from "@/components/module-placeholder";
import { requireUser } from "@/lib/auth";
import { moduleInfo } from "./module";

// B 모듈 첫 화면: 내 신청과 QR 티켓 목록이 들어갈 자리.
// 신청 폼은 이 폴더 안에 register/[eventId]/page.tsx로 만든다 (주소: /tickets/register/행사ID).
export default async function TicketsPage() {
  await requireUser("/tickets");
  return <ModulePlaceholder info={moduleInfo} />;
}
