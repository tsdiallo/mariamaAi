import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/rate-limit";
import { transcribeAudio } from "@/server/services/voice.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 10 * 1024 * 1024;

export async function POST(req: Request) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const limit = rateLimit(`stt-public:${ip}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  const contentType = req.headers.get("content-type") ?? "";
  if (!contentType.startsWith("multipart/")) {
    return NextResponse.json(
      { error: "expected_multipart" },
      { status: 400 },
    );
  }

  const form = await req.formData();
  const file = form.get("audio");
  const langRaw = (form.get("language") as string | null) ?? "wolof";
  const language: "wolof" | "french" = langRaw === "french" ? "french" : "wolof";

  if (!(file instanceof Blob)) {
    return NextResponse.json({ error: "missing_audio" }, { status: 400 });
  }
  if (file.size === 0) {
    return NextResponse.json({ error: "empty_audio" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "audio_too_large" }, { status: 413 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const mime = file.type || "audio/webm";

  const text = await transcribeAudio(buffer, mime, language);
  if (text === null) {
    return NextResponse.json(
      { error: "transcription_failed" },
      { status: 502 },
    );
  }
  return NextResponse.json({ text, language });
}
