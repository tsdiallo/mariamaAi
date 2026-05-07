import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { listMessages } from "@/server/services/conversation.service";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const url = new URL(req.url);
  const conversationId = url.searchParams.get("conversationId");
  if (!conversationId) {
    return NextResponse.json(
      { error: "missing_conversation_id" },
      { status: 400 },
    );
  }
  const messages = await listMessages(session.user.id, conversationId);
  return NextResponse.json({ messages });
}
