import { createClient } from "@/lib/supabase/server";
import { inviteeFromToken } from "@/lib/invitee";
import { PageHeader, Notice } from "@/components/ui";
import { MessageForm } from "./message-form";

export default async function MessagePage(props: PageProps<"/onsite/[eventId]/message">) {
  const { eventId } = await props.params;
  const { t } = await props.searchParams;
  const me = await inviteeFromToken(t);

  if (!me || me.event_id !== eventId) {
    return (
      <div className="mx-auto max-w-lg px-4 py-8">
        <Notice tone="error">초대 명단에 없는 링크입니다.</Notice>
      </div>
    );
  }

  const supabase = await createClient();
  const { data: messages } = await supabase
    .from("cheer_messages")
    .select("id, body, created_at, invitee_id")
    .eq("event_id", eventId)
    .eq("is_hidden", false)
    .order("created_at", { ascending: false })
    .limit(50);

  const token = Array.isArray(t) ? t[0] : t;

  return (
    <div className="mx-auto max-w-lg px-4 py-6">
      <PageHeader title="응원·감사 메시지" description="마음을 전해 보세요" />

      <MessageForm eventId={eventId} token={token!} senderName={me.name} />

      <div className="mt-6 space-y-3">
        {messages && messages.length > 0 ? (
          messages.map((msg) => (
            <div
              key={msg.id}
              className="rounded-lg border border-border bg-surface px-4 py-3"
            >
              <p className="text-sm">{msg.body}</p>
              <p className="mt-1 text-xs text-muted">
                {new Date(msg.created_at).toLocaleTimeString("ko-KR", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>
          ))
        ) : (
          <p className="py-8 text-center text-sm text-muted">
            아직 메시지가 없습니다. 첫 번째 메시지를 보내 보세요!
          </p>
        )}
      </div>
    </div>
  );
}
