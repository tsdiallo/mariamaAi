const SPACE_URL =
  process.env.MARIAMA_VOICE_URL ?? "https://sadoudo-mariama-voice.hf.space";

const TIMEOUT_MS = 90_000;

async function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("voice_timeout")), ms);
  });
  try {
    return await Promise.race([p, timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

type GradioFile = {
  path: string;
  url?: string;
  size?: number | null;
  orig_name?: string;
  mime_type?: string;
  meta: { _type: "gradio.FileData" };
};

async function uploadAudio(
  audio: Buffer,
  mime: string,
): Promise<GradioFile | null> {
  const filename = mime.includes("webm")
    ? "audio.webm"
    : mime.includes("ogg")
      ? "audio.ogg"
      : mime.includes("mp4") || mime.includes("m4a")
        ? "audio.m4a"
        : "audio.wav";

  const blob = new Blob([new Uint8Array(audio)], { type: mime });
  const form = new FormData();
  form.append("files", blob, filename);

  const res = await withTimeout(
    fetch(`${SPACE_URL}/gradio_api/upload`, {
      method: "POST",
      body: form,
    }),
    TIMEOUT_MS,
  );
  if (!res.ok) return null;
  const paths = (await res.json()) as string[];
  const path = paths?.[0];
  if (!path) return null;
  return {
    path,
    url: `${SPACE_URL}/gradio_api/file=${path}`,
    orig_name: filename,
    mime_type: mime,
    meta: { _type: "gradio.FileData" },
  };
}

async function callGradio<T = unknown>(
  fnName: string,
  data: unknown[],
): Promise<T | null> {
  const startRes = await withTimeout(
    fetch(`${SPACE_URL}/gradio_api/call/${fnName}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data }),
    }),
    TIMEOUT_MS,
  );
  if (!startRes.ok) return null;
  const startJson = (await startRes.json()) as { event_id?: string };
  if (!startJson.event_id) return null;

  const streamRes = await withTimeout(
    fetch(
      `${SPACE_URL}/gradio_api/call/${fnName}/${startJson.event_id}`,
      { headers: { Accept: "text/event-stream" } },
    ),
    TIMEOUT_MS,
  );
  if (!streamRes.ok) return null;
  const sse = await streamRes.text();
  return parseGradioSse<T>(sse);
}

function parseGradioSse<T>(sse: string): T | null {
  const events = sse.split(/\n\n+/);
  for (let i = events.length - 1; i >= 0; i--) {
    const event = events[i];
    if (!event.includes("event: complete")) continue;
    const dataLine = event.split("\n").find((l) => l.startsWith("data: "));
    if (!dataLine) continue;
    try {
      const payload = JSON.parse(dataLine.slice(6));
      if (Array.isArray(payload) && payload.length > 0) {
        return payload[0] as T;
      }
      return payload as T;
    } catch {
      // fallthrough
    }
  }
  return null;
}

export async function transcribeAudio(
  audio: Buffer,
  mimeType: string,
  language: "wolof" | "french" = "wolof",
): Promise<string | null> {
  try {
    const file = await uploadAudio(audio, mimeType);
    if (!file) return null;
    const text = await callGradio<string>("transcribe", [file, language]);
    return typeof text === "string" ? text.trim() : null;
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn("[mariama] transcribe failed:", String(err));
    return null;
  }
}

export type SynthesizedAudio = {
  audioBase64: string;
  mimeType: string;
};

type GradioAudioOutput = {
  path?: string;
  url?: string;
  orig_name?: string;
  mime_type?: string;
  is_stream?: boolean;
  meta?: unknown;
};

export async function synthesizeWolof(
  text: string,
): Promise<SynthesizedAudio | null> {
  try {
    const result = await callGradio<GradioAudioOutput>("synthesize", [text]);
    if (!result) return null;
    const url =
      result.url ??
      (result.path ? `${SPACE_URL}/gradio_api/file=${result.path}` : null);
    if (!url) return null;
    const audioRes = await withTimeout(fetch(url), TIMEOUT_MS);
    if (!audioRes.ok) return null;
    const buffer = Buffer.from(await audioRes.arrayBuffer());
    return {
      audioBase64: buffer.toString("base64"),
      mimeType: result.mime_type ?? "audio/wav",
    };
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn("[mariama] synthesize failed:", String(err));
    return null;
  }
}

export function isVoiceSpaceConfigured(): boolean {
  return Boolean(process.env.MARIAMA_VOICE_URL);
}
