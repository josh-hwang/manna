"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type WallMessage = {
  id: string;
  body: string;
  created_at: string;
  name: string;
};

export function StageWall({
  eventId,
  initialMessages,
}: {
  eventId: string;
  initialMessages: WallMessage[];
}) {
  const [messages, setMessages] = useState<WallMessage[]>(initialMessages);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`cheer_messages:${eventId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "cheer_messages",
          filter: `event_id=eq.${eventId}`,
        },
        async (payload) => {
          const row = payload.new as {
            id: string;
            body: string;
            created_at: string;
            invitee_id: string;
            is_hidden: boolean;
          };
          if (row.is_hidden) return;
          const { data } = await supabase
            .from("invitees")
            .select("name")
            .eq("id", row.invitee_id)
            .single();
          setMessages((prev) => [
            { id: row.id, body: row.body, created_at: row.created_at, name: data?.name ?? "익명" },
            ...prev.slice(0, 29),
          ]);
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "cheer_messages",
          filter: `event_id=eq.${eventId}`,
        },
        (payload) => {
          const row = payload.new as { id: string; is_hidden: boolean };
          if (row.is_hidden) {
            setMessages((prev) => prev.filter((m) => m.id !== row.id));
          }
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [eventId]);

  return (
    <div className="columns-1 gap-4 sm:columns-2 lg:columns-3">
      {messages.map((msg) => (
        <div
          key={msg.id}
          className="mb-4 break-inside-avoid rounded-xl border border-white/10 bg-white/5 px-5 py-4"
        >
          <p className="text-lg leading-relaxed">{msg.body}</p>
          <p className="mt-2 text-sm text-white/50">{msg.name}</p>
        </div>
      ))}
      {messages.length === 0 && (
        <p className="col-span-full py-20 text-center text-xl text-white/30">
          메시지를 기다리고 있습니다...
        </p>
      )}
    </div>
  );
}
