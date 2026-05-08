"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

type Phase =
  | "idle"
  | "permission"
  | "recording"
  | "transcribing"
  | "thinking"
  | "speaking"
  | "error";

type Turn = {
  id: string;
  role: "user" | "assistant";
  text: string;
  language?: "wo" | "fr" | "mixed";
};

const LANG_LABEL: Record<"wo" | "fr", string> = {
  wo: "Wolof",
  fr: "Français",
};

export function VoiceConversation() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [recordingMs, setRecordingMs] = useState(0);
  const [language, setLanguage] = useState<"wolof" | "french">("wolof");

  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordTickRef = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const conversationIdRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      stopRecording();
      stopPlayback();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function stopPlayback() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.removeAttribute("src");
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
  }

  function stopRecording() {
    if (recordTickRef.current) {
      window.clearInterval(recordTickRef.current);
      recordTickRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      try {
        recorderRef.current.stop();
      } catch {
        /* ignore */
      }
    }
    if (mediaStreamRef.current) {
      for (const t of mediaStreamRef.current.getTracks()) t.stop();
      mediaStreamRef.current = null;
    }
  }

  async function startRecording() {
    setErrorMsg(null);
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setErrorMsg("Ton navigateur ne supporte pas le micro.");
      setPhase("error");
      return;
    }

    setPhase("permission");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      mediaStreamRef.current = stream;

      const mime = pickMimeType();
      const recorder = new MediaRecorder(
        stream,
        mime ? { mimeType: mime } : undefined,
      );
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: mime || "audio/webm",
        });
        void handleAudioBlob(blob);
      };

      recorder.start();
      recorderRef.current = recorder;

      const startedAt = Date.now();
      setRecordingMs(0);
      recordTickRef.current = window.setInterval(() => {
        setRecordingMs(Date.now() - startedAt);
      }, 100);
      setPhase("recording");
    } catch (err) {
      stopRecording();
      setErrorMsg("Permission micro refusée ou indisponible.");
      setPhase("error");
    }
  }

  async function finishRecording() {
    if (phase !== "recording") return;
    if (recordTickRef.current) {
      window.clearInterval(recordTickRef.current);
      recordTickRef.current = null;
    }
    setPhase("transcribing");
    try {
      recorderRef.current?.stop();
    } catch {
      /* noop */
    }
    if (mediaStreamRef.current) {
      for (const t of mediaStreamRef.current.getTracks()) t.stop();
      mediaStreamRef.current = null;
    }
  }

  async function handleAudioBlob(blob: Blob) {
    if (blob.size < 1024) {
      setPhase("idle");
      setErrorMsg("Enregistrement trop court, réessaie.");
      return;
    }
    try {
      const transcript = await transcribe(blob, language);
      if (!transcript) {
        setPhase("error");
        setErrorMsg("Transcription impossible. Réessaie.");
        return;
      }
      const userTurn: Turn = {
        id: `u-${Date.now()}`,
        role: "user",
        text: transcript,
        language: language === "wolof" ? "wo" : "fr",
      };
      setTurns((prev) => [...prev, userTurn]);

      setPhase("thinking");
      const reply = await chat(transcript, conversationIdRef.current);
      if (!reply) {
        setPhase("error");
        setErrorMsg("Mariama n'a pas pu répondre.");
        return;
      }
      conversationIdRef.current = reply.conversationId;
      const assistantTurn: Turn = {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: reply.message.display_text,
        language: reply.message.language,
      };
      setTurns((prev) => [...prev, assistantTurn]);

      setPhase("speaking");
      await speak(reply.message.tts_text, reply.message.language);
      setPhase("idle");
    } catch (err) {
      setPhase("error");
      setErrorMsg("Erreur réseau. Réessaie dans un instant.");
    }
  }

  async function speak(
    text: string,
    lang: "wo" | "fr" | "mixed" = "wo",
  ) {
    stopPlayback();
    if (lang === "fr") {
      await speakViaBrowser(text, lang);
      return;
    }
    try {
      const res = await fetch("/api/tts-public", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) {
        await speakViaBrowser(text, lang);
        return;
      }
      const data = await res.json();
      const buffer = base64ToArrayBuffer(data.audioBase64 as string);
      const blob = new Blob([buffer], {
        type: (data.mimeType as string) ?? "audio/wav",
      });
      const url = URL.createObjectURL(blob);
      audioUrlRef.current = url;
      const audio = audioRef.current ?? new Audio();
      audioRef.current = audio;
      audio.src = url;
      await audio.play().catch(() => {});
      await new Promise<void>((resolve) => {
        audio.onended = () => resolve();
        audio.onerror = () => resolve();
      });
    } catch {
      await speakViaBrowser(text, lang);
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-6">
      <LanguageToggle value={language} onChange={setLanguage} />

      <div className="flex flex-1 flex-col items-center justify-center gap-6 py-6">
        <MicButton
          phase={phase}
          recordingMs={recordingMs}
          onPress={startRecording}
          onRelease={finishRecording}
        />
        <PhaseLabel phase={phase} />
      </div>

      {errorMsg && (
        <p
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {errorMsg}
        </p>
      )}

      <Transcript turns={turns} />
    </div>
  );
}

function MicButton({
  phase,
  recordingMs,
  onPress,
  onRelease,
}: {
  phase: Phase;
  recordingMs: number;
  onPress: () => void;
  onRelease: () => void;
}) {
  const recording = phase === "recording";
  const busy =
    phase === "transcribing" ||
    phase === "thinking" ||
    phase === "speaking" ||
    phase === "permission";

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (busy) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    onPress();
  };
  const handlePointerUp = () => {
    if (recording) onRelease();
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <button
        type="button"
        disabled={busy}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className={cn(
          "relative flex h-32 w-32 select-none items-center justify-center rounded-full text-white shadow-lg transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-70",
          recording
            ? "bg-red-500"
            : busy
              ? "bg-brand-300"
              : "bg-brand-500 hover:bg-brand-600",
        )}
        aria-label={recording ? "Relâcher pour envoyer" : "Maintenir pour parler"}
      >
        {recording && (
          <span className="absolute inset-0 animate-ping rounded-full bg-red-400/40" />
        )}
        <MicIcon className="h-14 w-14" />
      </button>
      <span className="text-sm font-medium text-neutral-600">
        {recording
          ? `${(recordingMs / 1000).toFixed(1)}s`
          : busy
            ? ""
            : "Maintiens pour parler"}
      </span>
    </div>
  );
}

function PhaseLabel({ phase }: { phase: Phase }) {
  const map: Record<Phase, string> = {
    idle: "Prête à t'écouter.",
    permission: "Autorise le micro…",
    recording: "Je t'écoute…",
    transcribing: "Je comprends ce que tu dis…",
    thinking: "Mariama réfléchit…",
    speaking: "Mariama parle…",
    error: "",
  };
  if (!map[phase]) return null;
  return (
    <p className="text-sm uppercase tracking-wide text-brand-700">
      {map[phase]}
    </p>
  );
}

function LanguageToggle({
  value,
  onChange,
}: {
  value: "wolof" | "french";
  onChange: (v: "wolof" | "french") => void;
}) {
  return (
    <div className="mx-auto inline-flex rounded-full border border-brand-200 bg-white p-1 text-xs font-medium">
      {(["wolof", "french"] as const).map((lang) => (
        <button
          key={lang}
          type="button"
          onClick={() => onChange(lang)}
          className={cn(
            "rounded-full px-4 py-1.5 transition",
            value === lang
              ? "bg-brand-500 text-white"
              : "text-brand-700 hover:bg-brand-100",
          )}
        >
          {lang === "wolof" ? "Je parle wolof" : "Je parle français"}
        </button>
      ))}
    </div>
  );
}

function Transcript({ turns }: { turns: Turn[] }) {
  if (turns.length === 0) return null;
  return (
    <div className="space-y-2 rounded-2xl border border-brand-100 bg-white p-4 shadow-sm">
      <p className="mb-1 text-[10px] uppercase tracking-wide text-neutral-500">
        Transcript
      </p>
      <ul className="space-y-2">
        {turns.slice(-6).map((t) => (
          <li
            key={t.id}
            className={cn(
              "flex flex-col gap-0.5 rounded-md px-2 py-1.5",
              t.role === "user"
                ? "bg-brand-50 text-neutral-900"
                : "bg-neutral-50 text-neutral-800",
            )}
          >
            <span className="text-[10px] uppercase tracking-wide text-neutral-500">
              {t.role === "user" ? "Toi" : "Mariama"}
              {t.language && t.language !== "mixed" && (
                <> · {LANG_LABEL[t.language]}</>
              )}
            </span>
            <span className="text-sm leading-snug">{t.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function MicIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <path d="M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
      <path d="M19 11a7 7 0 0 1-14 0" />
      <path d="M12 18v3" />
      <path d="M8 21h8" />
    </svg>
  );
}

function pickMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/ogg;codecs=opus",
    "audio/mp4",
  ];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c)) return c;
  }
  return "";
}

async function transcribe(
  blob: Blob,
  language: "wolof" | "french",
): Promise<string | null> {
  const form = new FormData();
  form.append("audio", blob, "recording.webm");
  form.append("language", language);
  const res = await fetch("/api/stt-public", {
    method: "POST",
    body: form,
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { text?: string };
  return data.text ?? null;
}

type ChatReply = {
  conversationId: string;
  message: {
    language: "wo" | "fr" | "mixed";
    mode: "voice_short" | "explanation" | "technical";
    tts_text: string;
    display_text: string;
    sensitive_data_warning: boolean;
  };
};

async function chat(
  message: string,
  conversationId: string | null,
): Promise<ChatReply | null> {
  const res = await fetch("/api/chat-public", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, conversationId }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as ChatReply | { error: string };
  if ("error" in data) return null;
  return data;
}

async function speakViaBrowser(text: string, lang: "wo" | "fr" | "mixed") {
  if (
    typeof window === "undefined" ||
    !("speechSynthesis" in window) ||
    !("SpeechSynthesisUtterance" in window)
  )
    return;
  const synth = window.speechSynthesis;
  const voices = await new Promise<SpeechSynthesisVoice[]>((resolve) => {
    const v = synth.getVoices();
    if (v.length) return resolve(v);
    const handler = () => {
      synth.removeEventListener("voiceschanged", handler);
      resolve(synth.getVoices());
    };
    synth.addEventListener("voiceschanged", handler);
    setTimeout(() => resolve(synth.getVoices()), 1000);
  });
  const langOrder = lang === "fr" ? ["fr-FR", "fr-CA", "fr"] : ["fr-SN", "fr-FR", "fr"];
  let voice: SpeechSynthesisVoice | undefined;
  for (const code of langOrder) {
    voice = voices.find((v) => v.lang.toLowerCase().startsWith(code.toLowerCase()));
    if (voice) break;
  }
  await new Promise<void>((resolve) => {
    synth.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    if (voice) {
      utt.voice = voice;
      utt.lang = voice.lang;
    }
    utt.rate = 0.95;
    utt.onend = () => resolve();
    utt.onerror = () => resolve();
    synth.speak(utt);
  });
}

function base64ToArrayBuffer(b64: string): ArrayBuffer {
  const binary = atob(b64);
  const len = binary.length;
  const buffer = new ArrayBuffer(len);
  const view = new Uint8Array(buffer);
  for (let i = 0; i < len; i++) view[i] = binary.charCodeAt(i);
  return buffer;
}
