import { createBrowserClient } from "@supabase/ssr";
import { supabaseKey, supabaseUrl } from "./env";

// 브라우저 화면("use client" 파일)에서 쓰는 Supabase 연결.
// 실시간 질문, QR 스캔처럼 화면에서 바로 데이터를 다룰 때 쓴다.
export function createClient() {
  return createBrowserClient(supabaseUrl, supabaseKey);
}
