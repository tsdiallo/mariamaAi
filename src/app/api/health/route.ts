import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  let db = "ok" as "ok" | "error";
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    db = "error";
  }
  return NextResponse.json({
    status: "ok",
    db,
    aiProvider: process.env.AI_PROVIDER ?? "mock",
    ttsConfigured: Boolean(process.env.HF_API_TOKEN),
    googleAuth: Boolean(
      process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
    ),
    timestamp: new Date().toISOString(),
  });
}
