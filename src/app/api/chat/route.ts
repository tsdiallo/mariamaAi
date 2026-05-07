import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { chatMessageSchema } from "@/lib/validators";
import { rateLimit } from "@/lib/rate-limit";
import {
  appendMessage,
  ensureTitle,
  getOrCreateConversation,
  listMessages,
} from "@/server/services/conversation.service";
import { getOrCreateProfile } from "@/server/services/user.service";
import { generateMariamaReply } from "@/server/services/chat.service";
import { languageEnumFromMariama } from "@/lib/mariama-prompt";
import type { MessageLanguage } from "@prisma/client";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const userId = session.user.id;

  const limit = rateLimit(`chat:${userId}`, 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = chatMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "validation_error",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const { message, conversationId } = parsed.data;
  const profile = await getOrCreateProfile(userId);
  const conversation = await getOrCreateConversation(userId, conversationId);

  const previousMessages = await listMessages(userId, conversation.id);
  const history = previousMessages
    .filter((m) => m.role !== "SYSTEM")
    .map((m) => ({
      role: m.role === "USER" ? ("user" as const) : ("assistant" as const),
      content: m.content,
    }));

  if (profile.saveHistory) {
    await appendMessage({
      conversationId: conversation.id,
      role: "USER",
      content: message,
      language: "MIXED",
    });
    await ensureTitle(conversation.id, message);
  }

  const reply = await generateMariamaReply({
    userMessage: message,
    history,
    preferredLanguage: profile.preferredLanguage,
    responseMode: profile.responseMode,
  });

  if (profile.saveHistory) {
    const lang: MessageLanguage = languageEnumFromMariama(reply.language);
    await appendMessage({
      conversationId: conversation.id,
      role: "ASSISTANT",
      content: reply.display_text,
      language: lang,
    });
  }

  return NextResponse.json({
    conversationId: conversation.id,
    message: reply,
  });
}
