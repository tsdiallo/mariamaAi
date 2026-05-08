import { NextResponse } from "next/server";
import { z } from "zod";
import { rateLimit } from "@/lib/rate-limit";
import { synthesizeWolof } from "@/server/services/voice.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  text: z.string().trim().min(1).max(1000),
});

export async function POST(req: Request) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const limit = rateLimit(`tts-public:${ip}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation_error", issues: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const result = await synthesizeWolof(parsed.data.text);
  if (!result) {
    return NextResponse.json(
      { error: "synthesis_failed", message: "TTS Space indisponible." },
      { status: 502 },
    );
  }
  return NextResponse.json({
    ok: true,
    audioBase64: result.audioBase64,
    mimeType: result.mimeType,
  });
}
