import { requireOrganizer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/ui";
import { ManageList } from "./manage-list";

export default async function MessageManagePage(props: PageProps<"/onsite/[eventId]/message/manage">) {
  const { eventId } = await props.params;
  await requireOrganizer(`/onsite/${eventId}/message/manage`);

  const supabase = await createClient();
  const { data: messages } = await supabase
    .from("cheer_messages")
    .select("id, body, is_hidden, created_at, invitees(name)")
    .eq("event_id", eventId)
    .order("created_at", { ascending: false })
    .limit(100);

  const list = (messages ?? []).map((m) => {
    const inv = m.invitees as unknown as { name: string } | null;
    return {
      id: m.id as string,
      body: m.body as string,
      is_hidden: m.is_hidden as boolean,
      created_at: m.created_at as string,
      name: inv?.name ?? "익명",
    };
  });

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <PageHeader
        title="메시지 관리"
        description="부적절한 메시지를 숨길 수 있습니다"
      />
      <ManageList messages={list} eventId={eventId} />
    </div>
  );
}
