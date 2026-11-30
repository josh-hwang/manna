export type CheerMessage = {
  id: string;
  event_id: string;
  invitee_id: string;
  body: string;
  is_hidden: boolean;
  created_at: string;
  invitee_name?: string;
};
