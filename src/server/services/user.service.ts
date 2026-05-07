import { prisma } from "@/lib/prisma";
import type {
  PreferredLanguage,
  ResponseMode,
  UserProfile,
} from "@prisma/client";
import { hashPassword } from "@/lib/password";

export async function createUserWithCredentials(input: {
  name: string;
  email: string;
  password: string;
}) {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
  });
  if (existing) {
    return { ok: false as const, code: "email_exists" as const };
  }

  const passwordHash = await hashPassword(input.password);
  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
      profile: { create: {} },
    },
    select: { id: true, email: true, name: true },
  });

  return { ok: true as const, user };
}

export async function getOrCreateProfile(userId: string): Promise<UserProfile> {
  const profile = await prisma.userProfile.upsert({
    where: { userId },
    update: {},
    create: { userId },
  });
  return profile;
}

export async function updateProfile(
  userId: string,
  data: {
    preferredLanguage: PreferredLanguage;
    responseMode: ResponseMode;
    saveHistory: boolean;
  },
): Promise<UserProfile> {
  return prisma.userProfile.upsert({
    where: { userId },
    update: data,
    create: { userId, ...data },
  });
}

export async function deleteUserHistory(userId: string): Promise<number> {
  const result = await prisma.conversation.deleteMany({ where: { userId } });
  return result.count;
}
