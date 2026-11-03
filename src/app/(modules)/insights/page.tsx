import { ModulePlaceholder } from "@/components/module-placeholder";
import { requireOrganizer } from "@/lib/auth";
import { moduleInfo } from "./module";

// D 모듈 첫 화면: 주최자 대시보드가 들어갈 자리.
// 참가자용 설문은 이 폴더 안에 survey/[eventId]/page.tsx로 만들고, 그 파일에서는 requireUser를 쓴다.
export default async function InsightsPage() {
  await requireOrganizer("/insights");
  return <ModulePlaceholder info={moduleInfo} />;
}
