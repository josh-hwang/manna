import { notFound } from "next/navigation";
import { Button, Card, EmptyState, Notice, PageHeader } from "@/components/ui";
import { inviteeFromToken } from "@/lib/invitee";
import { createClient } from "@/lib/supabase/server";
import type { Event } from "@/lib/types";
import { formatEventDate, formatTime } from "../../_lobby/format";
import { errorFromParam } from "../../_lobby/messages";
import type { LobbyStatus } from "../../_lobby/types";
import { registerAction } from "./actions";

// ② 초대 신청: 개인 링크(?t=토큰)로 초대 대상임을 확인한 뒤 선착순으로 신청한다.
export default async function RegisterPage({
  params,
  searchParams,
}: PageProps<"/tickets/register/[eventId]">) {
  const { eventId } = await params;
  const { t, done, error } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(eventId)) notFound();

  const supabase = await createClient();
  const [{ data: event }, { data: statusRows }, me] = await Promise.all([
    supabase.from("events").select("*").eq("id", eventId).eq("is_published", true).maybeSingle<Event>(),
    supabase.rpc("lobby_status", { p_event: eventId }),
    inviteeFromToken(t),
  ]);
  if (!event) {
    return <EmptyState title="찾을 수 없는 행사입니다" description="초대 링크가 맞는지 확인해 주세요." />;
  }

  const status = (Array.isArray(statusRows) ? statusRows[0] : null) as LobbyStatus | null;
  const isFull = !!status && status.capacity !== null && status.registered >= status.capacity;
  const invitee = me && me.event_id === eventId ? me : null;
  const token = typeof t === "string" ? t : Array.isArray(t) ? t[0] : "";
  const errorText = errorFromParam(error);
  const justDone = done === "1";
  const already = done === "already" || invitee?.rsvp === "yes";

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <PageHeader
        title="참가 신청"
        description={`${event.title} · ${formatEventDate(event.event_date)}${event.start_time ? ` ${formatTime(event.start_time)}` : ""}`}
      />

      {errorText && <Notice tone="error">{errorText}</Notice>}

      {!invitee ? (
        <Notice tone="error">
          초대받은 분만 신청할 수 있습니다. 받으신 개인 링크로 다시 들어와 주세요.
        </Notice>
      ) : already ? (
        <Notice tone="success">
          {justDone ? "신청이 완료되었습니다. " : "이미 신청하셨습니다. "}
          {invitee.name}님을 {formatEventDate(event.event_date)}에 기다리겠습니다.
        </Notice>
      ) : isFull ? (
        <Notice tone="error">정원이 마감되었습니다. 신청을 더 받지 않습니다.</Notice>
      ) : (
        <Card title={`${invitee.name}님`} description={`구분: ${invitee.kind}`}>
          <form action={registerAction} className="space-y-4">
            <input type="hidden" name="eventId" value={eventId} />
            <input type="hidden" name="token" value={token} />
            {status && status.capacity !== null && (
              <p className="text-sm text-muted">
                남은 자리 {Math.max(status.capacity - status.registered, 0)}석 / 정원 {status.capacity}명
              </p>
            )}
            <Button type="submit" className="min-h-12 w-full text-base">
              신청하기
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}
