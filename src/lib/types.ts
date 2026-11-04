// 데이터 구조(supabase/migrations)와 같은 모양의 타입.
// 표나 칸을 바꾸면 이 파일도 함께 고친다. 변경 창구는 B(신청·티켓) 담당이다.

export type Role = "organizer" | "participant";

export type Profile = {
  id: string;
  display_name: string;
  role: Role;
  created_at: string;
};

export type Event = {
  id: string;
  organizer_id: string;
  title: string;
  description: string | null;
  venue: string | null;
  event_date: string | null; // "2026-12-09"
  start_time: string | null; // "14:00:00"
  end_time: string | null;
  capacity: number | null;
  is_published: boolean;
  open_join: boolean; // 0003: 켜면 누구나 이름만 넣고 신청(invitee_join)
  created_at: string;
  updated_at: string;
};

// 순서표의 한 줄 (접수, 개회, 강의 ...)
export type Session = {
  id: string;
  event_id: string;
  position: number;
  title: string;
  speaker: string | null;
  starts_at: string | null;
  ends_at: string | null;
  description: string | null;
};

export type RegistrationStatus = "registered" | "waitlisted" | "cancelled";

export type Registration = {
  id: string;
  event_id: string;
  user_id: string;
  status: RegistrationStatus;
  qr_token: string; // QR 티켓에 담는 값. C의 입장 체크인이 이 값으로 신청을 찾는다.
  created_at: string;
};

export type Checkin = {
  id: string;
  registration_id: string;
  event_id: string;
  checked_in_by: string;
  checked_in_at: string;
};

export type Question = {
  id: string;
  event_id: string;
  user_id: string;
  body: string;
  is_answered: boolean;
  is_hidden: boolean;
  created_at: string;
};

export type QuestionVote = {
  question_id: string;
  user_id: string;
  created_at: string;
};

export type SurveyResponse = {
  id: string;
  event_id: string;
  user_id: string;
  rating: number; // 1~5
  comment: string | null;
  answers: Record<string, unknown>;
  created_at: string;
};

// 참가자 명단(0003_invitees.sql). 참가자는 로그인하지 않고 개인 토큰(?t=)으로 들어온다.
export type Rsvp = "pending" | "yes" | "no";
export type Invitee = {
  id: string;
  event_id: string;
  name: string;
  kind: string; // 예: 학생, 간사, 청년, 손님
  seat: string | null;
  token: string; // 개인 링크 토큰. 화면에 그대로 찍지 않는다(초대 링크에만 쓴다)
  rsvp: Rsvp;
  responded_at: string | null;
  created_at: string;
};
// public.invitee_by_token()이 돌려주는 참가자 본인 정보(토큰은 빠져 있다)
export type InviteeSelf = Pick<Invitee, "id" | "event_id" | "name" | "kind" | "seat" | "rsvp">;
