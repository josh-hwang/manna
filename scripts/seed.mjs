// 가짜 데이터 넣기: 주최자 1명, 참가자 30명, 순서 5개짜리 공개 행사 1개, 신청 30건, 로그인 없는 참가자 명단 30명(좌석·응답 포함).
// 실행: npm run seed   (.env.local 에 SUPABASE_SERVICE_ROLE_KEY 가 있어야 한다)
// 모든 이름과 이메일은 가짜다. example.com 은 실제로 메일이 가지 않는 주소다.
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !secret) {
  console.error("❌ .env.local 에 NEXT_PUBLIC_SUPABASE_URL 과 SUPABASE_SERVICE_ROLE_KEY 를 넣으세요.");
  process.exit(1);
}

// 관리자 키는 보안 규칙을 건너뛴다. 이 스크립트에서만 쓰고 화면 코드에는 절대 쓰지 않는다.
const admin = createClient(url, secret, { auth: { persistSession: false } });
const PASSWORD = "test1234!";

const lastNames = ["김", "이", "박", "최", "정", "강", "조", "윤", "장", "임"];
const firstNames = ["민준", "서연", "도윤", "하은", "시우", "지유", "주원", "서윤", "예준", "수아",
  "하준", "지아", "건우", "채원", "우진", "다은", "선우", "예린", "유찬", "소율",
  "연우", "윤서", "정우", "가은", "승민", "하린", "지호", "수빈", "은우", "나은"];

async function ensureUser(email, displayName, role) {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { display_name: displayName, role },
  });
  if (!error) return data.user.id;
  // 이미 있으면 찾아서 쓴다.
  const { data: list } = await admin.auth.admin.listUsers({ perPage: 1000 });
  const found = list?.users.find((u) => u.email === email);
  if (!found) throw error;
  return found.id;
}

async function main() {
  console.log("주최자 만드는 중...");
  const organizerId = await ensureUser("organizer@example.com", "데모 주최자", "organizer");

  console.log("참가자 30명 만드는 중...");
  const participantIds = [];
  for (let i = 0; i < 30; i++) {
    const n = String(i + 1).padStart(2, "0");
    const name = lastNames[i % lastNames.length] + firstNames[i];
    participantIds.push(await ensureUser(`participant${n}@example.com`, name, "participant"));
  }

  console.log("행사와 순서표 만드는 중...");
  const { data: event, error: eventError } = await admin
    .from("events")
    .insert({
      organizer_id: organizerId,
      title: "[예시] 가을 감사 세미나",
      description: "가짜 데이터로 만든 예시 행사입니다.",
      venue: "본관 3층 세미나실",
      event_date: "2026-12-09",
      start_time: "14:00",
      end_time: "17:00",
      capacity: 50,
      is_published: true,
    })
    .select()
    .single();
  if (eventError) throw eventError;

  const program = [
    ["접수", "13:30", "14:00", null],
    ["개회와 인사", "14:00", "14:10", "데모 주최자"],
    ["특강: AI와 함께 일하기", "14:10", "15:10", "초청 강사"],
    ["질의응답", "15:10", "15:40", "초청 강사"],
    ["폐회와 설문", "15:40", "16:00", "데모 주최자"],
  ];
  const { error: sessionError } = await admin.from("sessions").insert(
    program.map(([title, starts_at, ends_at, speaker], position) => ({
      event_id: event.id, position, title, starts_at, ends_at, speaker,
    })),
  );
  if (sessionError) throw sessionError;

  console.log("신청 30건 만드는 중...");
  const { error: regError } = await admin.from("registrations").insert(
    participantIds.map((user_id) => ({ event_id: event.id, user_id })),
  );
  if (regError) throw regError;

  // 로그인 없는 참가자 명단(0003): 30명, 좌석(테이블 1~5 × 6석), 참석 응답(대부분 참석, 불참 2·미응답 2)
  console.log("참가자 명단 30명 만드는 중...");
  const invitees = Array.from({ length: 30 }, (_, i) => ({
    event_id: event.id,
    name: lastNames[(i + 3) % lastNames.length] + firstNames[(i * 7) % firstNames.length],
    kind: i % 3 === 0 ? "손님" : "청년",
    seat: `${Math.floor(i / 6) + 1}-${(i % 6) + 1}`,
    rsvp: i === 4 || i === 17 ? "no" : i === 9 || i === 22 ? "pending" : "yes",
  }));
  const { error: invError } = await admin.from("invitees").insert(invitees);
  if (invError) throw invError;
  const { data: sample } = await admin.from("invitees").select("name, token").eq("event_id", event.id).limit(1).single();

  console.log("\n✅ 완료");
  console.log(`   주최자 로그인: organizer@example.com / ${PASSWORD}`);
  console.log(`   참가자 로그인: participant01@example.com ~ participant30@example.com / ${PASSWORD}`);
  console.log(`   행사 ID: ${event.id}`);
  console.log(`   참가자 초대 링크 예시(${sample?.name}): /events/${event.id}?t=${sample?.token}`);
}

main().catch((error) => {
  console.error("❌ 실패:", error.message ?? error);
  process.exit(1);
});
