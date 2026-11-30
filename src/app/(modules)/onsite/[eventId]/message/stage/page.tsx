import { requireOrganizer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { StageWall } from "./stage-wall";

export default async function MessageStagePage(props: PageProps<"/onsite/[eventId]/message/stage">) {
  const { eventId } = await props.params;
  await requireOrganizer(`/onsite/${eventId}/message/stage`);

  const supabase = await createClient();
  const { data: messages } = await supabase
    .from("cheer_messages")
    .select("id, body, created_at, invitee_id, invitees(name)")
    .eq("event_id", eventId)
    .eq("is_hidden", false)
    .order("created_at", { ascending: false })
    .limit(30);

  const initial = (messages ?? []).map((m) => {
    const inv = m.invitees as unknown as { name: string } | null;
    return {
      id: m.id as string,
      body: m.body as string,
      created_at: m.created_at as string,
      name: inv?.name ?? "익명",
    };
  });

  return (
    <div className="min-h-screen bg-[#0b0b0d] p-6 text-white">
      <h1 className="mb-6 text-center text-3xl font-bold">메시지 벽</h1>
      <StageWall eventId={eventId} initialMessages={initial} />
    </div>
  );
}
