import { createClient } from "@/lib/supabase/server";
import type { InviteeSelf } from "@/lib/types";

// 로그인 없는 참가자를 주소의 ?t=<토큰>으로 알아본다(강사 뼈대). 토큰이 없거나 틀리면 null.
// 참가자 화면 맨 위에서 호출한다:
//   const { t } = await searchParams;
//   const me = await inviteeFromToken(t);
//   if (!me || me.event_id !== eventId) return <Notice tone="error">초대 명단에 없는 링크입니다.</Notice>;
export async function inviteeFromToken(token: string | string[] | undefined): Promise<InviteeSelf | null> {
  const t = Array.isArray(token) ? token[0] : token;
  if (!t || !/^[0-9a-f-]{36}$/i.test(t)) return null;
  const supabase = await createClient();
  const { data } = await supabase.rpc("invitee_by_token", { p_token: t });
  const row = Array.isArray(data) ? data[0] : null;
  return (row as InviteeSelf | undefined) ?? null;
}
