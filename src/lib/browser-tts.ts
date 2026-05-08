"use client";

export type BrowserTtsResult =
  | { ok: true }
  | { ok: false; reason: "unsupported" | "no_voice" | "error" };

const LANG_HINT: Record<"wo" | "fr" | "mixed", string[]> = {
  wo: ["fr-SN", "fr-FR", "fr-CA", "fr"],
  fr: ["fr-FR", "fr-CA", "fr-SN", "fr"],
  mixed: ["fr-SN", "fr-FR", "fr"],
};

export function isBrowserTtsAvailable(): boolean {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    "SpeechSynthesisUtterance" in window
  );
}

function pickVoice(
  voices: SpeechSynthesisVoice[],
  langCandidates: string[],
): SpeechSynthesisVoice | null {
  for (const lang of langCandidates) {
    const exact = voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase());
    if (exact) return exact;
    const prefix = voices.find((v) =>
      v.lang.toLowerCase().startsWith(lang.split("-")[0].toLowerCase() + "-"),
    );
    if (prefix) return prefix;
  }
  return null;
}

async function ensureVoices(): Promise<SpeechSynthesisVoice[]> {
  const synth = window.speechSynthesis;
  const initial = synth.getVoices();
  if (initial.length > 0) return initial;
  return new Promise((resolve) => {
    const onChange = () => {
      synth.removeEventListener("voiceschanged", onChange);
      resolve(synth.getVoices());
    };
    synth.addEventListener("voiceschanged", onChange);
    setTimeout(() => {
      synth.removeEventListener("voiceschanged", onChange);
      resolve(synth.getVoices());
    }, 1500);
  });
}

export async function speakInBrowser(
  text: string,
  language: "wo" | "fr" | "mixed" = "mixed",
): Promise<BrowserTtsResult> {
  if (!isBrowserTtsAvailable()) {
    return { ok: false, reason: "unsupported" };
  }
  const synth = window.speechSynthesis;
  const voices = await ensureVoices();
  const candidates = LANG_HINT[language] ?? LANG_HINT.mixed;
  const voice = pickVoice(voices, candidates);

  return new Promise((resolve) => {
    try {
      synth.cancel();
      const utt = new SpeechSynthesisUtterance(text);
      if (voice) {
        utt.voice = voice;
        utt.lang = voice.lang;
      } else {
        utt.lang = candidates[0];
      }
      utt.rate = 0.95;
      utt.pitch = 1;
      utt.onend = () => resolve({ ok: true });
      utt.onerror = () => resolve({ ok: false, reason: "error" });
      synth.speak(utt);
    } catch {
      resolve({ ok: false, reason: "error" });
    }
  });
}

export function stopBrowserTts(): void {
  if (isBrowserTtsAvailable()) {
    window.speechSynthesis.cancel();
  }
}
