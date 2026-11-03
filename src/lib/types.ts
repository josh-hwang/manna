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
