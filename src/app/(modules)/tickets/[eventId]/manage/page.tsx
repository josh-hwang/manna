import { notFound } from "next/navigation";
import {
  Button,
  ButtonLink,
  Card,
  EmptyState,
  Field,
  Input,
  Notice,
  PageHeader,
  StatCard,
  Table,
  Textarea,
} from "@/components/ui";
import { requireOrganizer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Event, Invitee } from "@/lib/types";
import { errorFromParam } from "../../_lobby/messages";
import type { EventGuide } from "../../_lobby/types";
import { saveGuideAction, walkinAction } from "./actions";

// ② 주최자 화면: 신청 수·구분별 인원, 당일 등록 창구, 등록 명단, 안내 문구.
export default async function ManagePage({
  params,
  searchParams,
}: PageProps<"/tickets/[eventId]/manage">) {
  const { eventId } = await params;
  const { error, added, saved } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(eventId)) notFound();
  await requireOrganizer(`/tickets/${eventId}/manage`);

  const supabase = await createClient();
  const { data: event } = await supabase.from("events").select("*").eq("id", eventId).maybeSingle<Event>();
  if (!event) {
    return <EmptyState title="내 행사가 아닙니다" description="행사 관리에서 내 행사를 골라 주세요." />;
  }

  const [{ data: invitees }, { data: guide }] = await Promise.all([
    supabase
      .from("invitees")
      .select("id, name, kind, seat, rsvp, responded_at, created_at")
      .eq("event_id", eventId)
      .order("responded_at", { ascending: false, nullsFirst: false })
      .returns<Pick<Invitee, "id" | "name" | "kind" | "seat" | "rsvp" | "responded_at" | "created_at">[]>(),
    supabase.from("event_guides").select("*").eq("event_id", eventId).maybeSingle<EventGuide>(),
  ]);

  const all = invitees ?? [];
  const confirmed = all.filter((i) => i.rsvp === "yes");
  const byKind = new Map<string, number>();
  for (const i of confirmed) byKind.set(i.kind, (byKind.get(i.kind) ?? 0) + 1);

  const errorText = errorFromParam(error);
  const addedName = typeof added === "string" ? added : null;
  const full = event.capacity !== null && confirmed.length >= event.capacity;

  return (
    <div className="space-y-6">
      <PageHeader
        title="신청 현황"
        description={event.title}
        actions={
          <div className="flex flex-wrap gap-2">
            <ButtonLink href={`/tickets/${eventId}/info`} variant="secondary">
              안내 페이지
            </ButtonLink>
            <ButtonLink href={`/tickets/${eventId}/badges`}>이름표 출력</ButtonLink>
          </div>
        }
      />

      {errorText && <Notice tone="error">{errorText}</Notice>}
      {addedName && <Notice tone="success">{addedName}님을 등록했습니다.</Notice>}
      {saved === "1" && <Notice tone="success">안내 문구를 저장했습니다.</Notice>}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          label="신청 수"
          value={confirmed.length}
          hint={event.capacity !== null ? `정원 ${event.capacity}명${full ? " · 마감" : ""}` : "정원 제한 없음"}
        />
        <StatCard label="초대 명단" value={all.length} />
        {[...byKind.entries()].map(([kind, n]) => (
          <StatCard key={kind} label={kind} value={n} />
        ))}
      </div>

      <Card title="당일 등록" description="초대받지 않은 분도 이름과 구분을 넣으면 바로 명단에 들어갑니다.">
        <form action={walkinAction} className="grid gap-3 sm:grid-cols-[1fr_10rem_auto] sm:items-end">
          <input type="hidden" name="eventId" value={eventId} />
          <Field label="이름">
            <Input name="name" required maxLength={40} autoComplete="off" />
          </Field>
          <Field label="구분" hint="예: 학생, 청년, 손님">
            <Input name="kind" defaultValue="참가자" maxLength={20} autoComplete="off" />
          </Field>
          <Button type="submit" className="min-h-11" disabled={full}>
            {full ? "정원 마감" : "등록"}
          </Button>
        </form>
      </Card>

      <Card title={`등록 명단 (${confirmed.length}명)`}>
        <Table
          headers={["이름", "구분", "좌석", "신청 시각"]}
          rows={confirmed.map((i) => [
            i.name,
            i.kind,
            i.seat ?? "-",
            i.responded_at
              ? new Date(i.responded_at).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", hour12: false })
              : "-",
          ])}
          empty="아직 신청한 분이 없습니다."
        />
      </Card>

      <Card title="안내 문구" description="행사 안내 페이지에 보이는 주제 성구와 온라인 참여 방법입니다.">
        <form action={saveGuideAction} className="space-y-3">
          <input type="hidden" name="eventId" value={eventId} />
          <Field label="주제 성구">
            <Textarea name="theme_verse" rows={2} maxLength={300} defaultValue={guide?.theme_verse ?? ""} />
          </Field>
          <Field label="온라인 참여 방법" hint="접속 주소와 준비물을 적어 주세요.">
            <Textarea name="join_guide" rows={4} maxLength={1000} defaultValue={guide?.join_guide ?? ""} />
          </Field>
          <Button type="submit" variant="secondary" className="min-h-11">
            저장
          </Button>
        </form>
      </Card>
    </div>
  );
}
