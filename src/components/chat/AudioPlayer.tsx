"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  text: string;
  messageId?: string;
};

type Status = "idle" | "loading" | "ready" | "error";

export function AudioPlayer({ text, messageId }: Props) {
  const [status, setStatus] = useState<Status>("idle");
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  async function fetchAudio() {
    setStatus("loading");
    setErrorMsg(null);
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, messageId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setErrorMsg(
          data?.message ?? "Synthèse vocale indisponible pour le moment.",
        );
        return;
      }
      const buffer = base64ToArrayBuffer(data.audioBase64 as string);
      const blob = new Blob([buffer], {
        type: (data.mimeType as string) ?? "audio/wav",
      });
      const url = URL.createObjectURL(blob);
      setAudioUrl(url);
      setStatus("ready");
      setTimeout(() => audioRef.current?.play().catch(() => {}), 50);
    } catch {
      setStatus("error");
      setErrorMsg("Erreur réseau pendant la synthèse.");
    }
  }

  return (
    <div className="mt-2 flex flex-col gap-1">
      {status !== "ready" && (
        <button
          type="button"
          onClick={fetchAudio}
          disabled={status === "loading"}
          className="inline-flex w-fit items-center gap-1 rounded-full border border-brand-200 bg-white px-3 py-1 text-xs font-medium text-brand-700 hover:bg-brand-100 disabled:opacity-60"
        >
          {status === "loading" ? "Génération…" : "🔊 Écouter"}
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
