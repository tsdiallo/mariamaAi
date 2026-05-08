"use client";

import { useEffect, useRef, useState } from "react";
import {
  isBrowserTtsAvailable,
  speakInBrowser,
  stopBrowserTts,
} from "@/lib/browser-tts";

type Props = {
  text: string;
  messageId?: string;
  language?: "wo" | "fr" | "mixed";
};

type Status = "idle" | "loading" | "ready" | "browser_speaking" | "error";

export function AudioPlayer({ text, messageId, language = "mixed" }: Props) {
  const [status, setStatus] = useState<Status>("idle");
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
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
    setErrorMsg(null);
    setUsedBrowserFallback(false);
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, messageId }),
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
      setErrorMsg("Synthèse vocale indisponible.");
      return;
    }
    setUsedBrowserFallback(true);
    setStatus("browser_speaking");
    const result = await speakInBrowser(text, language);
    if (result.ok) {
      setStatus("idle");
    } else {
      setStatus("error");
      setErrorMsg("Synthèse vocale indisponible sur ce navigateur.");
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
      {errorMsg && (
        <p className="text-xs text-red-600" role="alert">
          {errorMsg}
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
