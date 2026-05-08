type Direction = "wo->fr" | "fr->wo";

const SPACE_URL =
  process.env.MARIAMA_TRANSLATOR_URL ??
  "https://sadoudo-mariama-translator.hf.space";

const TIMEOUT_MS = 45_000;

async function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("translation_timeout")), ms);
  });
  try {
    return await Promise.race([p, timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function translate(
  text: string,
  direction: Direction,
): Promise<string | null> {
  const trimmed = text.trim();
  if (!trimmed) return text;
  if (!SPACE_URL) return null;

  const [src, tgt] =
    direction === "wo->fr" ? ["wolof", "french"] : ["french", "wolof"];

  try {
    const startRes = await withTimeout(
      fetch(`${SPACE_URL}/gradio_api/call/translate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: process.env.HF_API_TOKEN
            ? `Bearer ${process.env.HF_API_TOKEN}`
            : "",
        },
        body: JSON.stringify({ data: [trimmed, src, tgt] }),
      }),
      TIMEOUT_MS,
    );
    if (!startRes.ok) {
      // eslint-disable-next-line no-console
      console.warn(
        "[mariama] translator start failed:",
        startRes.status,
        (await startRes.text()).slice(0, 200),
      );
      return null;
    }
    const startJson = (await startRes.json()) as { event_id?: string };
    const eventId = startJson.event_id;
    if (!eventId) return null;

    const streamRes = await withTimeout(
      fetch(`${SPACE_URL}/gradio_api/call/translate/${eventId}`, {
        headers: { Accept: "text/event-stream" },
      }),
      TIMEOUT_MS,
    );
    if (!streamRes.ok) return null;
    const sse = await streamRes.text();
    return parseGradioSse(sse);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn("[mariama] translation failed:", String(err));
    return null;
  }
}

function parseGradioSse(sse: string): string | null {
  const events = sse.split(/\n\n+/);
  for (let i = events.length - 1; i >= 0; i--) {
    const event = events[i];
    if (!event.includes("event: complete")) continue;
    const dataLine = event
      .split("\n")
      .find((l) => l.startsWith("data: "));
    if (!dataLine) continue;
    try {
      const payload = JSON.parse(dataLine.slice(6));
      if (typeof payload === "string") return payload;
      if (Array.isArray(payload) && typeof payload[0] === "string")
        return payload[0];
      if (
        payload &&
        typeof payload === "object" &&
        Array.isArray((payload as { data?: unknown[] }).data)
      ) {
        const first = (payload as { data: unknown[] }).data[0];
        if (typeof first === "string") return first;
      }
    } catch {
      // try next
    }
  }
  for (const line of sse.split("\n")) {
    if (!line.startsWith("data: ")) continue;
    try {
      const payload = JSON.parse(line.slice(6));
      if (Array.isArray(payload) && typeof payload[0] === "string")
        return payload[0];
      if (typeof payload === "string") return payload;
    } catch {
      // try next
    }
  }
  return null;
}

export function detectWolof(text: string): "wo" | "fr" | "mixed" {
  const t = text.toLowerCase();
  const woMarkers = [
    "salaam",
    "salam",
    "salam aleikum",
    "naka",
    "nga",
    "maa ngi",
    "maa di",
    " naka ",
    " nga ",
    " noo ",
    " nu ",
    "bul ",
    "yaay",
    "baay",
    "ndakk",
    "alxamdulilaay",
    "rekk",
    "bañ",
    "bëgg",
  ];
  const frMarkers = [
    "bonjour",
    "bonsoir",
    "merci",
    "salut",
    " le ",
    " la ",
    " les ",
    " je ",
    " tu ",
    " nous ",
    "comment",
    "pourquoi",
    "parle moi",
    "raconte",
    "explique",
  ];
  const woHits = woMarkers.filter((m) => t.includes(m)).length;
  const frHits = frMarkers.filter((m) => t.includes(m)).length;
  if (woHits >= 2 && frHits >= 2) return "mixed";
  if (woHits > frHits) return "wo";
  if (frHits > woHits) return "fr";
  return woHits > 0 ? "wo" : "mixed";
}

export function isTranslationEnabled(): boolean {
  return (
    process.env.USE_TRANSLATION_PIPELINE === "true" &&
    Boolean(process.env.MARIAMA_TRANSLATOR_URL)
  );
}
