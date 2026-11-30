"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { hideMessage, unhideMessage } from "../actions";

type ManagedMessage = {
  id: string;
  body: string;
  is_hidden: boolean;
  created_at: string;
  name: string;
};

export function ManageList({
  messages,
  eventId,
}: {
  messages: ManagedMessage[];
  eventId: string;
}) {
  const [pending, setPending] = useState<string | null>(null);

  async function toggle(msg: ManagedMessage) {
    setPending(msg.id);
    if (msg.is_hidden) {
      await unhideMessage(msg.id, eventId);
    } else {
      await hideMessage(msg.id, eventId);
    }
    setPending(null);
  }

  return (
    <div className="space-y-2">
      {messages.length === 0 && (
        <p className="py-8 text-center text-sm text-muted">메시지가 없습니다.</p>
      )}
      {messages.map((msg) => (
        <div
          key={msg.id}
          className={`flex items-start gap-3 rounded-lg border px-4 py-3 ${
            msg.is_hidden ? "border-danger/20 bg-danger/5 opacity-60" : "border-border bg-surface"
          }`}
        >
          <div className="min-w-0 flex-1">
            <p className="text-sm">{msg.body}</p>
            <p className="mt-1 text-xs text-muted">
              {msg.name} ·{" "}
              {new Date(msg.created_at).toLocaleTimeString("ko-KR", {
                hour: "2-digit",
                minute: "2-digit",
              })}
              {msg.is_hidden && " · 숨김"}
            </p>
          </div>
          <Button
            variant={msg.is_hidden ? "secondary" : "danger"}
            className="shrink-0 text-xs"
            disabled={pending === msg.id}
            onClick={() => toggle(msg)}
          >
            {msg.is_hidden ? "복원" : "숨기기"}
          </Button>
        </div>
      ))}
    </div>
  );
}
