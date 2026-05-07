"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MessageBubble, type DisplayMessage } from "@/components/chat/MessageBubble";
import { ChatInput } from "@/components/chat/ChatInput";

type ChatApiMessage = {
  language: "wo" | "fr" | "mixed";
  mode: "voice_short" | "explanation" | "technical";
  tts_text: string;
  display_text: string;
  sensitive_data_warning: boolean;
};

type Props = {
  initialConversationId?: string;
  initialMessages?: DisplayMessage[];
};

export function ChatWindow({
  initialConversationId,
  initialMessages,
}: Props) {
  const [messages, setMessages] = useState<DisplayMessage[]>(
    initialMessages ?? [],
  );
  const [conversationId, setConversationId] = useState<string | undefined>(
    initialConversationId,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, loading]);

  const send = useCallback(
    async (text: string) => {
      setError(null);
      const userMsg: DisplayMessage = {
        id: `local-${Date.now()}`,
        role: "user",
        text,
      };
      setMessages((prev) => [...prev, userMsg]);
      setLoading(true);
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ conversationId, message: text }),
        });
        const data = (await res.json()) as
          | { conversationId: string; message: ChatApiMessage }
          | { error: string };
        if (!res.ok || "error" in data) {
          setError(
            "error" in data && data.error === "rate_limited"
              ? "Tu envoies trop vite, attends un instant."
              : "Mariama n'a pas pu répondre. Réessaie.",
          );
          return;
        }
        setConversationId(data.conversationId);
        const assistantMsg: DisplayMessage = {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          text: data.message.display_text,
          ttsText: data.message.tts_text,
          language: data.message.language,
          warning: data.message.sensitive_data_warning,
        };
        setMessages((prev) => [...prev, assistantMsg]);
      } catch {
        setError("Erreur réseau, réessaie.");
      } finally {
        setLoading(false);
      }
    },
    [conversationId],
  );

  return (
    <div className="flex h-[70vh] flex-1 flex-col overflow-hidden rounded-2xl border border-brand-100 bg-brand-50/40 shadow-sm">
      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.length === 0 && !loading && (
          <div className="rounded-xl bg-white p-4 text-sm text-neutral-700 shadow-sm">
            <p className="font-medium text-brand-700">
              Salaam, man maa di Mariama.
            </p>
            <p className="mt-1">
              Pose-moi ta question, en wolof ou en français. Je peux aussi te
              lire la réponse à voix haute.
            </p>
          </div>
        )}

        {messages.map((m) => (
          <MessageBubble key={m.id} message={m} />
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="max-w-[60%] rounded-2xl rounded-bl-sm border border-brand-100 bg-white px-4 py-2 text-sm text-neutral-500 shadow-sm">
              Mariama réfléchit…
            </div>
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {error}
          </p>
        )}
      </div>

      <ChatInput onSubmit={send} disabled={loading} />
    </div>
  );
}
