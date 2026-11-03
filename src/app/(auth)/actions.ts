"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// 로그인 후 돌아갈 주소. 다른 사이트로 튕겨 나가지 않도록 우리 사이트 안 주소만 허용한다.
function safeNext(value: FormDataEntryValue | null) {
  const next = typeof value === "string" ? value : "/";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

function back(path: string, message: string, next: string) {
  const params = new URLSearchParams({ error: message, next });
  redirect(`${path}?${params}`);
}

export async function signIn(formData: FormData) {
  const next = safeNext(formData.get("next"));
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if (error) back("/login", "이메일 또는 비밀번호가 맞지 않습니다.", next);
  redirect(next);
}

export async function signUp(formData: FormData) {
  const next = safeNext(formData.get("next"));
  const role = formData.get("role") === "organizer" ? "organizer" : "participant";
  const displayName = String(formData.get("display_name") ?? "").trim();
  if (!displayName) back("/signup", "이름을 입력하세요.", next);

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
    // 이 값으로 데이터베이스가 profiles 표에 사용자를 자동으로 만든다.
    options: { data: { display_name: displayName, role } },
  });
  if (error) back("/signup", `가입하지 못했습니다: ${error.message}`, next);

  // Supabase에서 이메일 확인을 켜 두었다면 세션이 없다. 수업에서는 이메일 확인을 끈다(README 참고).
  if (!data.session) redirect("/login?notice=check-email");
  redirect(next);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
