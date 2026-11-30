"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f-]{36}$/i;

// 초대받은 사람의 신청. 토큰 확인·정원·중복은 DB 함수(lobby_register)가 한다.
export async function registerAction(formData: FormData) {
  const eventId = String(formData.get("eventId") ?? "");
  const token = String(formData.get("token") ?? "");
  if (!UUID.test(eventId)) redirect("/");
  if (!UUID.test(token)) redirect(`/tickets/register/${eventId}?error=not_invited`);
  const back = `/tickets/register/${eventId}?t=${encodeURIComponent(token)}`;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("lobby_register", { p_event: eventId, p_token: token });
  if (error) {
    const code = ["closed", "not_invited", "full"].find((c) => error.message.includes(c)) ?? "failed";
    redirect(`${back}&error=${code}`);
  }
  redirect(`${back}&done=${data === "already" ? "already" : "1"}`);
}
