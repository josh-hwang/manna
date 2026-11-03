import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { Event } from "@/lib/types";
import { Card, EmptyState, Notice, PageHeader } from "@/components/ui";
import { site } from "@/lib/site";

const errors: Record<string, string> = {
  "organizer-only": "주최자만 들어갈 수 있는 화면입니다.",
};

export default async function Home({ searchParams }: PageProps<"/">) {
  const { error } = await searchParams;
  const errorMessage = typeof error === "string" ? errors[error] : undefined;

  if (!isSupabaseConfigured) {
    return (
      <>
        <PageHeader title={site.name} description={site.description} />
        <Notice tone="error">
          Supabase 연결 정보가 없습니다. 내 PC라면 <code>.env.local</code> 파일을,
          운영 주소라면 Vercel의 Environment Variables를 확인하세요. (README의 3단계)
        </Notice>
      </>
    );
  }

  const user = await getCurrentUser();
  const supabase = await createClient();
  const { data: events, error: dbError } = await supabase
    .from("events")
    .select("*")
    .eq("is_published", true)
    .order("event_date", { ascending: true })
    .returns<Event[]>();

  return (
    <>
      <PageHeader title={site.name} description={site.description} />
      <div className="space-y-4">
        {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
        {dbError && (
          <Notice tone="error">
            데이터베이스를 읽지 못했습니다: {dbError.message} (SQL 파일을 실행했는지 확인하세요)
          </Notice>
        )}
        {!user && (
          <Notice>
            <Link href="/login" className="font-semibold underline">로그인</Link>하면
            행사 신청과 내 티켓을 볼 수 있습니다.
          </Notice>
        )}

        <Card title="공개된 행사">
          {events && events.length > 0 ? (
            <ul className="divide-y divide-border">
              {events.map((event) => (
                <li key={event.id} className="py-3">
                  {/* A 모듈이 공개 행사 페이지(/events/[id])를 만들면 이 링크가 동작한다. */}
                  <Link href={`/events/${event.id}`} className="font-semibold hover:underline">
                    {event.title}
                  </Link>
                  <p className="text-sm text-muted">
                    {[event.event_date, event.venue].filter(Boolean).join(" · ")}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="공개된 행사가 아직 없습니다"
              description="주최자가 행사 관리에서 행사를 만들고 공개하면 여기에 보입니다."
            />
          )}
        </Card>
      </div>
    </>
  );
}
