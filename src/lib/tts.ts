export type TtsResult = {
  audioBase64: string;
  mimeType: string;
  provider: string;
  model: string;
};

const DEFAULT_MODEL =
  process.env.HF_TTS_MODEL ?? "galsenai/xTTS-v2-wolof";

export async function synthesizeWolofTts(text: string): Promise<TtsResult> {
  const token = process.env.HF_API_TOKEN;
  if (!token) {
    throw new Error("hf_token_missing");
  }

  const url = `https://api-inference.huggingface.co/models/${encodeURIComponent(
    DEFAULT_MODEL,
  )}`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "audio/wav,audio/mpeg,audio/ogg,audio/*;q=0.9,*/*;q=0.5",
    },
    body: JSON.stringify({
      inputs: text,
      options: { wait_for_model: true },
    }),
  });

  if (!res.ok) {
    let errPayload = "";
    try {
      errPayload = await res.text();
    } catch {
      errPayload = `HTTP ${res.status}`;
    }
    throw new Error(`hf_error:${res.status}:${errPayload.slice(0, 200)}`);
  }

  const contentType = res.headers.get("content-type") ?? "";
  if (!contentType.startsWith("audio/")) {
    const fallbackText = await res.text().catch(() => "");
    throw new Error(
      `hf_unexpected_content_type:${contentType || "none"}:${fallbackText.slice(0, 200)}`,
    );
  }

  const buffer = Buffer.from(await res.arrayBuffer());
  const audioBase64 = buffer.toString("base64");

  return {
    audioBase64,
    mimeType: contentType,
    provider: "huggingface",
    model: DEFAULT_MODEL,
  };
}

export function getTtsModelName(): string {
  return DEFAULT_MODEL;
}
