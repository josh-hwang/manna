import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseKey, supabaseUrl } from "./env";

// 서버(page.tsx, 서버 액션)에서 쓰는 Supabase 연결.
// 로그인한 사용자의 권한으로 동작하므로 데이터 보안 규칙(RLS)이 그대로 적용된다.
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // 서버 컴포넌트에서는 쿠키를 쓸 수 없다. proxy.ts가 대신 갱신하므로 무시한다.
        }
      },
    },
  });
}
