"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireOrganizer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f-]{36}$/i;

// 당일 등록 창구: 이름·구분을 받아 바로 신청 확정으로 명단에 넣는다(DB 함수 lobby_walkin).
export async function walkinAction(formData: FormData) {
  const eventId = String(formData.get("eventId") ?? "");
  if (!UUID.test(eventId)) redirect("/tickets");
  const base = `/tickets/${eventId}/manage`;
  await requireOrganizer(base);

  const name = String(formData.get("name") ?? "");
  const kind = String(formData.get("kind") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.rpc("lobby_walkin", { p_event: eventId, p_name: name, p_kind: kind });
  if (error) {
    const code = ["duplicate", "full", "bad_input", "not_owner"].find((c) => error.message.includes(c)) ?? "failed";
    redirect(`${base}?error=${code}`);
  }
  revalidatePath(base);
  redirect(`${base}?added=${encodeURIComponent(name.trim())}`);
}

// 안내 문구(주제 성구, 온라인 참여 방법) 저장. 행사 주인만(RLS).
export async function saveGuideAction(formData: FormData) {
  const eventId = String(formData.get("eventId") ?? "");
  if (!UUID.test(eventId)) redirect("/tickets");
  const base = `/tickets/${eventId}/manage`;
  await requireOrganizer(base);

  const clean = (v: FormDataEntryValue | null) => {
    const s = String(v ?? "").trim();
    return s === "" ? null : s;
  };
  const supabase = await createClient();
  const { error } = await supabase.from("event_guides").upsert({
    event_id: eventId,
    theme_verse: clean(formData.get("theme_verse")),
    join_guide: clean(formData.get("join_guide")),
  });
  if (error) redirect(`${base}?error=failed`);
  revalidatePath(`/tickets/${eventId}/info`);
  redirect(`${base}?saved=1`);
}
