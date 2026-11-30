"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function sendMessage(eventId: string, token: string, body: string) {
  const trimmed = body.trim();
  if (!trimmed || trimmed.length > 200) {
    return { error: "메시지는 1~200자로 입력해 주세요." };
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("gallery_send_message", {
    p_event: eventId,
    p_token: token,
    p_body: trimmed,
  });
  if (error) {
    if (error.message.includes("not_invited")) {
      return { error: "초대 명단에 없는 링크입니다." };
    }
    return { error: "메시지 전송에 실패했습니다." };
  }
  revalidatePath(`/onsite/${eventId}/message`);
  return { ok: true };
}

export async function hideMessage(messageId: string, eventId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("cheer_messages")
    .update({ is_hidden: true })
    .eq("id", messageId);
  if (error) {
    return { error: "숨기기에 실패했습니다." };
  }
  revalidatePath(`/onsite/${eventId}/message/manage`);
  return { ok: true };
}

export async function unhideMessage(messageId: string, eventId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("cheer_messages")
    .update({ is_hidden: false })
    .eq("id", messageId);
  if (error) {
    return { error: "복원에 실패했습니다." };
  }
  revalidatePath(`/onsite/${eventId}/message/manage`);
  return { ok: true };
}
