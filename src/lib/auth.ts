import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { Profile } from "@/lib/types";

// 강사 뼈대가 제공하는 "로그인한 사용자 정보와 권한". 모든 모듈이 이 함수들을 쓴다.

export type CurrentUser = {
  id: string;
  email: string | null;
  profile: Profile;
};

// 로그인하지 않았으면 null을 돌려준다.
export async function getCurrentUser(): Promise<CurrentUser | null> {
  // 로그인 정보는 요청마다 달라지므로 이 함수를 쓰는 화면은 항상 요청 때 새로 그린다.
  await connection();
  if (!isSupabaseConfigured) return null;

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", claims.sub)
    .single<Profile>();
  if (!profile) return null;

  return {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : null,
    profile,
  };
}

// 로그인이 필요한 화면 맨 위에서 호출한다. 로그인하지 않았으면 로그인 화면으로 보낸다.
export async function requireUser(nextPath = "/"): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  return user;
}

// 주최자만 들어올 수 있는 화면 맨 위에서 호출한다.
export async function requireOrganizer(nextPath = "/"): Promise<CurrentUser> {
  const user = await requireUser(nextPath);
  if (user.profile.role !== "organizer") redirect("/?error=organizer-only");
  return user;
}
