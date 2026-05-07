import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { ttsSchema } from "@/lib/validators";
import { rateLimit } from "@/lib/rate-limit";
import { generateAndStoreTts } from "@/server/services/tts.service";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const userId = session.user.id;

  const limit = rateLimit(`tts:${userId}`, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = ttsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "validation_error",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const result = await generateAndStoreTts({
    userId,
    text: parsed.data.text,
    messageId: parsed.data.messageId,
  });

  if (!result.ok) {
    const status = result.code === "missing_token" ? 503 : 502;
    return NextResponse.json(
      { error: result.code, message: result.message },
      { status },
    );
  }

  return NextResponse.json({
    ok: true,
    audioBase64: result.audioBase64,
    mimeType: result.mimeType,
    generationId: result.generationId,
  });
}
