import { notFound } from "next/navigation";
import { EmptyState, PageHeader } from "@/components/ui";
import { requireOrganizer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Event, Invitee } from "@/lib/types";
import { PrintButton } from "../../_lobby/print-button";

// ③ 이름표 출력: 신청 확정(rsvp=yes) 참가자 전원의 이름표를 인쇄용 한 장 화면으로 보여 준다.
export default async function BadgesPage({ params }: PageProps<"/tickets/[eventId]/badges">) {
  const { eventId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(eventId)) notFound();
  await requireOrganizer(`/tickets/${eventId}/badges`);

  const supabase = await createClient();
  const { data: event } = await supabase.from("events").select("*").eq("id", eventId).maybeSingle<Event>();
  if (!event) {
    return <EmptyState title="내 행사가 아닙니다" description="행사 관리에서 내 행사를 골라 주세요." />;
  }

  const { data } = await supabase
    .from("invitees")
    .select("id, name, kind")
    .eq("event_id", eventId)
    .eq("rsvp", "yes")
    .returns<Pick<Invitee, "id" | "name" | "kind">[]>();
  const people = [...(data ?? [])].sort(
    (a, b) => a.kind.localeCompare(b.kind, "ko") || a.name.localeCompare(b.name, "ko"),
  );

  return (
    <div>
      {/* 인쇄할 때는 공통 머리말·바닥글과 이 화면의 조작부를 숨기고 이름표만 남긴다. */}
      <style>{`
        @page { size: A4; margin: 10mm; }
        @media print {
          header, footer { display: none !important; }
          main { max-width: none !important; padding: 0 !important; }
          .badge-controls { display: none !important; }
          .badge-sheet { gap: 0 !important; }
          .badge { break-inside: avoid; border-color: #000 !important; border-radius: 0 !important; }
        }
      `}</style>

      <div className="badge-controls">
        <PageHeader
          title="이름표 출력"
          description={`${event.title} · 확정 참가자 ${people.length}명`}
          actions={people.length > 0 ? <PrintButton /> : undefined}
        />
      </div>

      {people.length === 0 ? (
        <div className="badge-controls">
          <EmptyState
            title="확정 참가자가 없습니다"
            description="신청 현황에서 신청 또는 당일 등록을 받은 뒤 다시 열어 주세요."
          />
        </div>
      ) : (
        <div className="badge-sheet grid grid-cols-2 gap-3">
          {people.map((p) => (
            <div
              key={p.id}
              className="badge flex h-[60mm] flex-col items-center justify-center rounded-xl border-2 border-border bg-surface p-4 text-center"
            >
              <p className="text-xs tracking-wide text-muted">{event.title}</p>
              <p className="mt-3 text-4xl font-bold">{p.name}</p>
              <p className="mt-3 rounded-full border border-border px-4 py-1 text-base font-semibold">{p.kind}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
