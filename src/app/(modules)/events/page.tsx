import { ModulePlaceholder } from "@/components/module-placeholder";
import { requireOrganizer } from "@/lib/auth";
import { moduleInfo } from "./module";

// A 모듈 첫 화면: 주최자의 행사 목록이 들어갈 자리.
// 공개 행사 페이지는 이 폴더 안에 [id]/page.tsx로 만든다 (주소: /events/행사ID, 로그인 없이 보임).
export default async function EventsPage() {
  await requireOrganizer("/events");
  return <ModulePlaceholder info={moduleInfo} />;
}
