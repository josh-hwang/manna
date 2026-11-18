"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { sendMessage } from "./actions";

export function MessageForm({
  eventId,
  token,
  senderName,
}: {
  eventId: string;
  token: string;
  senderName: string;
}) {
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setSending(true);
    setError("");
    const result = await sendMessage(eventId, token, body);
    setSending(false);
    if (result.error) {
      setError(result.error);
    } else {
      setBody("");
      setSent(true);
      setTimeout(() => setSent(false), 2000);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="text-sm font-semibold">{senderName}님의 메시지</div>
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="응원이나 감사의 마음을 적어 주세요"
        maxLength={200}
        rows={3}
        className="w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-base outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
      />
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted">{body.length}/200</span>
        <Button type="submit" disabled={sending || !body.trim()}>
          {sending ? "보내는 중..." : "보내기"}
        </Button>
      </div>
      {error && <p className="text-sm text-danger">{error}</p>}
      {sent && <p className="text-sm text-success">메시지를 보냈습니다!</p>}
    </form>
  );
}
