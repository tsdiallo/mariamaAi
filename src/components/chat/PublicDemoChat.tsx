"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import {
  isBrowserTtsAvailable,
  speakInBrowser,
  stopBrowserTts,
} from "@/lib/browser-tts";

type ChatApiMessage = {
  language: "wo" | "fr" | "mixed";
  mode: "voice_short" | "explanation" | "technical";
  tts_text: string;
  display_text: string;
  sensitive_data_warning: boolean;
};

type DisplayMsg = {
  id: string;
  role: "user" | "assistant";
  text: string;
  ttsText?: string;
  language?: "wo" | "fr" | "mixed";
  warning?: boolean;
};

const LANG_LABEL: Record<NonNullable<DisplayMsg["language"]>, string> = {
  wo: "Wolof",
  fr: "Français",
  mixed: "Wolof / Français",
};

export function PublicDemoChat() {
  const [messages, setMessages] = useState<DisplayMsg[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [value, setValue] = useState("");
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const taRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, loading]);

  useEffect(() => {
    if (!taRef.current) return;
    taRef.current.style.height = "auto";
    taRef.current.style.height = `${Math.min(taRef.current.scrollHeight, 160)}px`;
  }, [value]);

  async function send() {
    const text = value.trim();
    if (!text || loading) return;
    setValue("");
    setError(null);

    const userMsg: DisplayMsg = {
      id: `u-${Date.now()}`,
      role: "user",
      text,
    };
    const history = messages.map((m) => ({
      role: m.role,
      content: m.text,
    }));
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);
    try {
      const res = await fetch("/api/chat-public", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history }),
      });
      const data = (await res.json()) as
        | { message: ChatApiMessage }
        | { error: string };
      if (!res.ok || "error" in data) {
        setError(
          "error" in data && data.error === "rate_limited"
            ? "Trop de messages, attends une minute."
            : "Mariama n'a pas pu répondre. Réessaie.",
        );
        return;
      }
      const a: DisplayMsg = {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: data.message.display_text,
        ttsText: data.message.tts_text,
        language: data.message.language,
        warning: data.message.sensitive_data_warning,
      };
      setMessages((prev) => [...prev, a]);
    } catch {
      setError("Erreur réseau.");
    } finally {
      setLoading(false);
    }
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void send();
    }
  }

  return (
    <div className="flex h-[70vh] flex-1 flex-col overflow-hidden rounded-2xl border border-brand-100 bg-brand-50/40 shadow-sm">
      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.length === 0 && !loading && (
          <div className="rounded-xl bg-white p-4 text-sm text-neutral-700 shadow-sm">
            <p className="font-medium text-brand-700">Mode démo public</p>
            <p className="mt-1">
              Pas de login, pas d'historique. Pose ta question en wolof ou en
              français, Mariama (Qwen2.5-7B-Instruct) répond.
            </p>
          </div>
        )}
        {messages.map((m) => (
          <Bubble key={m.id} m={m} />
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

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
        className="flex items-end gap-2 border-t border-brand-100 bg-white p-3"
      >
        <textarea
          ref={taRef}
          rows={1}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Écris à Mariama (wolof ou français)…"
          disabled={loading}
          maxLength={2000}
          className="max-h-40 flex-1 resize-none rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm shadow-sm placeholder:text-neutral-400 disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={loading || !value.trim()}
          className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Envoyer
        </button>
      </form>
    </div>
  );
}

function Bubble({ m }: { m: DisplayMsg }) {
  const isUser = m.role === "user";
  return (
    <div className={`flex w-full ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
          isUser
            ? "rounded-br-sm bg-brand-500 text-white"
            : "rounded-bl-sm border border-brand-100 bg-white text-neutral-900"
        }`}
      >
        {!isUser && m.language && (
          <span className="mb-1 inline-block rounded-full bg-brand-100 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-brand-700">
            {LANG_LABEL[m.language]}
          </span>
        )}
        <p className="whitespace-pre-wrap leading-relaxed">{m.text}</p>
        {!isUser && m.warning && (
          <p className="mt-2 rounded-md bg-amber-50 px-2 py-1 text-xs text-amber-800">
            ⚠ Ne partage jamais mot de passe, code secret ou seed phrase.
          </p>
        )}
        {!isUser && m.ttsText && (
          <PublicAudio text={m.ttsText} language={m.language} />
        )}
      </div>
    </div>
  );
}

function PublicAudio({
  text,
  language = "mixed",
}: {
  text: string;
  language?: "wo" | "fr" | "mixed";
}) {
  const [status, setStatus] = useState<
    "idle" | "loading" | "ready" | "browser_speaking" | "error"
  >("idle");
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [usedBrowserFallback, setUsedBrowserFallback] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      stopBrowserTts();
    };
  }, [audioUrl]);

  async function fetchAudio() {
    setStatus("loading");
    setErr(null);
    setUsedBrowserFallback(false);
    try {
      const res = await fetch("/api/tts-public", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) {
        await fallbackToBrowser();
        return;
      }
      const data = await res.json();
      const buffer = base64ToArrayBuffer(data.audioBase64 as string);
      const blob = new Blob([buffer], {
        type: (data.mimeType as string) ?? "audio/wav",
      });
      const url = URL.createObjectURL(blob);
      setAudioUrl(url);
      setStatus("ready");
      setTimeout(() => audioRef.current?.play().catch(() => {}), 50);
    } catch {
      await fallbackToBrowser();
    }
  }

  async function fallbackToBrowser() {
    if (!isBrowserTtsAvailable()) {
      setStatus("error");
      setErr("Synthèse vocale indisponible.");
      return;
    }
    setUsedBrowserFallback(true);
    setStatus("browser_speaking");
    const result = await speakInBrowser(text, language);
    if (result.ok) {
      setStatus("idle");
    } else {
      setStatus("error");
      setErr("Synthèse vocale indisponible sur ce navigateur.");
    }
  }

  return (
    <div className="mt-2 flex flex-col gap-1">
      {status !== "ready" && (
        <button
          type="button"
          onClick={fetchAudio}
          disabled={status === "loading" || status === "browser_speaking"}
          className="inline-flex w-fit items-center gap-1 rounded-full border border-brand-200 bg-white px-3 py-1 text-xs font-medium text-brand-700 hover:bg-brand-100 disabled:opacity-60"
        >
          {status === "loading" && "Génération…"}
          {status === "browser_speaking" && "🗣 Lecture navigateur…"}
          {(status === "idle" || status === "error") && "🔊 Écouter"}
        </button>
      )}
      {audioUrl && (
        <audio
          ref={audioRef}
          src={audioUrl}
          controls
          className="mt-1 w-full max-w-xs"
        />
      )}
      {usedBrowserFallback && status !== "error" && (
        <p className="text-[10px] text-neutral-500">
          Voix navigateur (fallback français) — TTS wolof natif désactivé.
        </p>
      )}
      {err && (
        <p className="text-xs text-red-600" role="alert">
          {err}
        </p>
      )}
    </div>
  );
}

function base64ToArrayBuffer(b64: string): ArrayBuffer {
  const binary = atob(b64);
  const len = binary.length;
  const buffer = new ArrayBuffer(len);
  const view = new Uint8Array(buffer);
  for (let i = 0; i < len; i++) view[i] = binary.charCodeAt(i);
  return buffer;
}
