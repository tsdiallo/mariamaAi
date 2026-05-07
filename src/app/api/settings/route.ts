import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { settingsSchema } from "@/lib/validators";
import {
  deleteUserHistory,
  getOrCreateProfile,
  updateProfile,
} from "@/server/services/user.service";

export const runtime = "nodejs";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const profile = await getOrCreateProfile(session.user.id);
  return NextResponse.json({
    preferredLanguage: profile.preferredLanguage,
    responseMode: profile.responseMode,
    saveHistory: profile.saveHistory,
  });
}

export async function PUT(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "validation_error",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const profile = await updateProfile(session.user.id, parsed.data);
  return NextResponse.json({
    preferredLanguage: profile.preferredLanguage,
    responseMode: profile.responseMode,
    saveHistory: profile.saveHistory,
  });
}

export async function DELETE() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const count = await deleteUserHistory(session.user.id);
  return NextResponse.json({ ok: true, deletedConversations: count });
}
