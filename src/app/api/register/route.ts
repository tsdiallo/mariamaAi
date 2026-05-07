import { NextResponse } from "next/server";
import { registerSchema } from "@/lib/validators";
import { createUserWithCredentials } from "@/server/services/user.service";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const limit = rateLimit(`register:${ip}`, 5, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "rate_limited" },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "validation_error",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const result = await createUserWithCredentials(parsed.data);
  if (!result.ok) {
    return NextResponse.json(
      { error: "registration_failed" },
      { status: 400 },
    );
  }
  return NextResponse.json(
    { ok: true, user: { id: result.user.id, email: result.user.email } },
    { status: 201 },
  );
}
