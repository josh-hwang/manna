import { ModulePlaceholder } from "@/components/module-placeholder";
import { requireUser } from "@/lib/auth";
import { moduleInfo } from "./module";

// C 모듈 첫 화면: 참가자에게는 질문 화면, 주최자에게는 체크인·현황판 입구가 들어갈 자리.
// 예: [eventId]/checkin/page.tsx(주최자), [eventId]/questions/page.tsx(참가자)
export default async function OnsitePage() {
  await requireUser("/onsite");
  return <ModulePlaceholder info={moduleInfo} />;
}
