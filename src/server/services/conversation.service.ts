import { prisma } from "@/lib/prisma";
import type {
  Conversation,
  Message,
  MessageLanguage,
  MessageRole,
} from "@prisma/client";

export async function getOrCreateConversation(
  userId: string,
  conversationId?: string,
): Promise<Conversation> {
  if (conversationId) {
    const existing = await prisma.conversation.findFirst({
      where: { id: conversationId, userId },
    });
    if (existing) return existing;
  }
  return prisma.conversation.create({
    data: { userId },
  });
}

export async function listUserConversations(userId: string) {
  return prisma.conversation.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      createdAt: true,
      updatedAt: true,
      _count: { select: { messages: true } },
    },
  });
}

export async function listMessages(
  userId: string,
  conversationId: string,
): Promise<Message[]> {
  const conv = await prisma.conversation.findFirst({
    where: { id: conversationId, userId },
    select: { id: true },
  });
  if (!conv) return [];
  return prisma.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: "asc" },
  });
}

export async function appendMessage(input: {
  conversationId: string;
  role: MessageRole;
  content: string;
  language: MessageLanguage;
  audioUrl?: string | null;
}): Promise<Message> {
  const message = await prisma.message.create({
    data: {
      conversationId: input.conversationId,
      role: input.role,
      content: input.content,
      language: input.language,
      audioUrl: input.audioUrl ?? null,
    },
  });
  await prisma.conversation.update({
    where: { id: input.conversationId },
    data: { updatedAt: new Date() },
  });
  return message;
}

export async function ensureTitle(
  conversationId: string,
  fallback: string,
): Promise<void> {
  const c = await prisma.conversation.findUnique({
    where: { id: conversationId },
    select: { title: true },
  });
  if (!c) return;
  if (c.title === "Nouvelle conversation") {
    const truncated = fallback.slice(0, 60).trim();
    if (truncated) {
      await prisma.conversation.update({
        where: { id: conversationId },
        data: { title: truncated },
      });
    }
  }
}
