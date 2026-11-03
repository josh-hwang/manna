// Supabase 접속 정보. 값은 .env.local(내 PC)과 Vercel 환경 변수(운영)에서 읽는다.
// 새 대시보드의 publishable 키와 예전 이름인 anon 키를 모두 받는다.
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  "";

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);
