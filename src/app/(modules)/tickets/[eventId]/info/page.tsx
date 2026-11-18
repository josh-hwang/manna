import { notFound } from "next/navigation";
import { ButtonLink, Card, EmptyState, Notice, PageHeader } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { inviteeFromToken } from "@/lib/invitee";
import type { Event, Session } from "@/lib/types";
import { formatEventDate, formatTime } from "../../_lobby/format";
import type { EventGuide } from "../../_lobby/types";

// ① 행사 안내·초대 페이지: 초대 링크(?t=토큰)로 들어온 사람이 행사 정보를 한 화면에서 본다.
export default async function EventInfoPage({
  params,
  searchParams,
}: PageProps<"/tickets/[eventId]/info">) {
  const { eventId } = await params;
  const { t } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(eventId)) notFound();

  const supabase = await createClient();
  const { data: event } = await supabase
    .from("events")
    .select("*")
    .eq("id", eventId)
    .eq("is_published", true)
    .maybeSingle<Event>();
  if (!event) {
    return (
      <EmptyState
        title="찾을 수 없는 행사입니다"
        description="초대 링크가 맞는지 확인해 주세요."
      />
    );
  }

  const [{ data: guide }, { data: sessions }, me] = await Promise.all([
    supabase.from("event_guides").select("*").eq("event_id", eventId).maybeSingle<EventGuide>(),
    supabase
      .from("sessions")
      .select("*")
      .eq("event_id", eventId)
      .order("position")
      .returns<Session[]>(),
    inviteeFromToken(t),
  ]);

  const token = typeof t === "string" ? t : Array.isArray(t) ? t[0] : undefined;
  const registerHref = `/tickets/register/${eventId}${token ? `?t=${encodeURIComponent(token)}` : ""}`;
  const validMe = me && me.event_id === eventId ? me : null;

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <PageHeader
        title={event.title}
        description={validMe ? `${validMe.name}님, 초대합니다.` : undefined}
      />

      {event.description && <p className="whitespace-pre-line">{event.description}</p>}

      {guide?.theme_verse && (
        <Card title="주제 성구">
          <p className="whitespace-pre-line text-lg">{guide.theme_verse}</p>
        </Card>
      )}

      <Card title="일시와 장소">
        <dl className="space-y-2 text-sm">
          <div className="flex gap-3">
            <dt className="w-16 shrink-0 text-muted">일시</dt>
            <dd>
              {formatEventDate(event.event_date)}
              {event.start_time && ` ${formatTime(event.start_time)}`}
              {event.end_time && ` ~ ${formatTime(event.end_time)}`}
            </dd>
          </div>
          <div className="flex gap-3">
            <dt className="w-16 shrink-0 text-muted">장소</dt>
            <dd>{event.venue ?? "온라인"}</dd>
          </div>
        </dl>
      </Card>

      {guide?.join_guide && (
        <Card title="온라인 참여 방법">
          <p className="whitespace-pre-line text-sm">{guide.join_guide}</p>
        </Card>
      )}

      <Card title="순서">
        {!sessions || sessions.length === 0 ? (
          <p className="text-sm text-muted">순서는 곧 안내드립니다.</p>
        ) : (
          <ol className="divide-y divide-border">
            {sessions.map((s) => (
              <li key={s.id} className="flex gap-3 py-2.5 text-sm">
                <span className="w-12 shrink-0 tabular-nums text-muted">
                  {formatTime(s.starts_at) || "-"}
                </span>
                <span>
                  <span className="font-semibold">{s.title}</span>
                  {s.speaker && <span className="text-muted"> · {s.speaker}</span>}
                </span>
              </li>
            ))}
          </ol>
        )}
      </Card>

      {!validMe && token && <Notice tone="error">초대 명단에 없는 링크입니다.</Notice>}

      <ButtonLink href={registerHref} className="min-h-12 w-full text-base">
        신청하기
      </ButtonLink>
    </div>
  );
}
