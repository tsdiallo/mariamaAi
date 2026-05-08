"use client";

import { cn } from "@/lib/utils";
import { AudioPlayer } from "@/components/chat/AudioPlayer";

export type DisplayMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  ttsText?: string;
  language?: "wo" | "fr" | "mixed";
  warning?: boolean;
};

const LANG_LABEL: Record<NonNullable<DisplayMessage["language"]>, string> = {
  wo: "Wolof",
  fr: "Français",
  mixed: "Wolof / Français",
};

export function MessageBubble({ message }: { message: DisplayMessage }) {
  const isUser = message.role === "user";
  return (
    <div
      className={cn(
        "flex w-full",
        isUser ? "justify-end" : "justify-start",
      )}
    >
      <div
        className={cn(
          "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm shadow-sm",
          isUser
            ? "rounded-br-sm bg-brand-500 text-white"
            : "rounded-bl-sm border border-brand-100 bg-white text-neutral-900",
        )}
      >
        {!isUser && message.language && (
          <span className="mb-1 inline-block rounded-full bg-brand-100 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-brand-700">
            {LANG_LABEL[message.language]}
          </span>
        )}
        <p className="whitespace-pre-wrap leading-relaxed">{message.text}</p>

        {!isUser && message.warning && (
          <p className="mt-2 rounded-md bg-amber-50 px-2 py-1 text-xs text-amber-800">
            ⚠ Ne partage jamais mot de passe, code secret, carte bancaire ou
            seed phrase.
          </p>
        )}

        {!isUser && message.ttsText && (
          <AudioPlayer
            text={message.ttsText}
            messageId={message.id}
            language={message.language}
          />
        )}
      </div>
    </div>
  );
}
